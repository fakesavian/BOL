"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  canAdvanceCandidate,
  calculateMatch,
  defaultRequisition,
  driverMarketSignals,
  driverQualificationGraph,
  driverJobs,
  capacityUnits,
  historicalMetrics,
  isDeploymentCleared,
  jordanCandidate,
  pipelineStages,
  publicDriverDiscovery,
  radarSnapshots,
  seedCandidates,
  type Candidate,
  type Requisition,
} from "../lib/bol-data";
import BakkenRadar from "./BakkenRadar";


type Role = "carrier" | "driver" | "ops";
type CarrierView = "command" | "pipeline" | "openings" | "intelligence";

type DemoState = {
  candidates: Candidate[];
  requisitions: Requisition[];
  fleetStaffed: number;
  publishedUnits: number;
  appliedJobs: string[];
  allocations: Record<string, number>;
  auditEvents: Array<{ id: string; candidateId: string; message: string; createdAt: string }>;
  placements: Array<{ candidateId: string; requisitionId: string }>;
};

const initialDemoState: DemoState = {
  candidates: seedCandidates,
  requisitions: [defaultRequisition],
  fleetStaffed: 9,
  publishedUnits: 0,
  appliedJobs: [],
  allocations: { northline: 0, prairie: 0, frontier: 0 },
  auditEvents: [],
  placements: [],
};

const clearanceKeys = ["medical", "mvr", "drugScreen", "clearinghouse", "workAuthorization", "siteOrientation"] as const;

function isPersistedDemoState(value: unknown): value is DemoState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<DemoState>;
  return (
    Array.isArray(state.candidates) &&
    state.candidates.every((candidate) => candidate && typeof candidate.id === "string" && Array.isArray(candidate.endorsements) && candidate.clearance && clearanceKeys.every((key) => ["cleared", "pending", "failed"].includes(candidate.clearance[key]))) &&
    Array.isArray(state.requisitions) &&
    state.requisitions.every((requisition) => requisition && typeof requisition.id === "string" && typeof requisition.openings === "number") &&
    typeof state.fleetStaffed === "number" &&
    typeof state.publishedUnits === "number" &&
    Array.isArray(state.appliedJobs) &&
    Boolean(state.allocations && typeof state.allocations === "object") &&
    Array.isArray(state.auditEvents) &&
    Array.isArray(state.placements)
  );
}

const navItems = [
  ["Platform", "#platform"],
  ["Workforce", "#workforce"],
  ["Radar", "#radar"],
  ["Exchange", "#exchange"],
  ["Partnership", "#partnership"],
];

function Tag({ children, tone = "neutral" }: { children: React.ReactNode; tone?: string }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}

function DataClassLegend({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`data-class-legend ${dark ? "data-class-legend-dark" : ""}`} aria-label="Data confidence classes">
      <span><b>A</b><em>Verified operational</em><small>Can drive marketplace decisions</small></span>
      <span><b>B</b><em>Authoritative public</em><small>Context, not availability</small></span>
      <span><b>C</b><em>Inferred signal</em><small>Discovery only</small></span>
    </div>
  );
}

function MiniBar({ value, tone = "orange" }: { value: number; tone?: string }) {
  return (
    <span className="mini-bar" aria-label={`${value}%`}>
      <span className={`mini-bar-fill fill-${tone}`} style={{ width: `${value}%` }} />
    </span>
  );
}

function useDialogFocus(ref: React.RefObject<HTMLElement | null>, onClose: () => void) {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = ref.current;
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusableSelector = "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex='-1'])";
    const focusFirst = window.requestAnimationFrame(() => {
      dialog?.querySelector<HTMLElement>(focusableSelector)?.focus();
    });

    function handleKeydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeydown);
    return () => {
      window.cancelAnimationFrame(focusFirst);
      document.removeEventListener("keydown", handleKeydown);
      document.body.style.overflow = previousOverflow;
      returnFocus?.focus();
    };
  }, [ref]);
}

function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      window.requestAnimationFrame(() => menuButtonRef.current?.focus());
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  return (
    <header className="site-header">
      <a className="brand-lockup" href="#top" aria-label="BOL home">
        <span className="brand-mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>
          <b>BOL</b>
          <small>Bakken Oil Logistics</small>
        </span>
      </a>

      <nav className="desktop-nav" aria-label="Primary navigation">
        {navItems.map(([label, href]) => (
          <a href={href} key={href}>
            {label}
          </a>
        ))}
      </nav>

      <a className="header-cta" href="#workforce">
        Launch demo <span aria-hidden="true">↗</span>
      </a>
      <button
        ref={menuButtonRef}
        className="menu-button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span>{open ? "Close" : "Menu"}</span>
      </button>
      {open && (
        <nav id="mobile-menu" className="mobile-nav" aria-label="Mobile navigation">
          {navItems.map(([label, href]) => (
            <a href={href} key={href} onClick={() => setOpen(false)}>
              {label}<span>↗</span>
            </a>
          ))}
          <a className="mobile-launch" href="#workforce" onClick={() => setOpen(false)}>
            Launch product demo
          </a>
        </nav>
      )}
    </header>
  );
}

function HeroFilm() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
    );

    if (reduceMotion || saveData) {
      video.pause();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="hero-film" aria-hidden="true">
      {/* The source is already resized and compressed specifically for this fixed decorative layer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="hero-film-poster"
        src="/media/bol-bakken-hero-poster.webp"
        alt=""
        width="1800"
        height="1005"
      />
      <video
        ref={videoRef}
        className="hero-film-video"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="/media/bol-bakken-hero-poster.webp"
      >
        <source src="/media/bol-bakken-hero-loop.mp4" type="video/mp4" />
      </video>
    </div>
  );
}

function HeroNetwork() {
  return (
    <div className="hero-network" aria-label="Simulated Bakken operating network">
      <HeroFilm />
      <div className="network-sky" />
      <div className="network-grid" />
      <div className="terrain terrain-one" />
      <div className="terrain terrain-two" />
      <div className="route route-one"><i /></div>
      <div className="route route-two"><i /></div>
      <div className="route route-three"><i /></div>

      <div className="map-node node-williston">
        <i />
        <span><b>Williston</b><small>18 active units</small></span>
      </div>
      <div className="map-node node-watford">
        <i />
        <span><b>Watford City</b><small>Workforce pressure</small></span>
      </div>
      <div className="map-node node-stanley">
        <i />
        <span><b>Stanley</b><small>7 available units</small></span>
      </div>

      <div className="hero-status-card hero-status-main">
        <div className="status-card-top">
          <span className="signal-dot" />
          <span>Fleet deployment</span>
          <Tag tone="simulated">Simulated</Tag>
        </div>
        <strong>75%</strong>
        <MiniBar value={75} />
        <div className="status-split">
          <span><b>12</b> trucks</span>
          <span><b>9</b> staffed</span>
          <span className="warning-copy"><b>3</b> constrained</span>
        </div>
      </div>

      <div className="hero-status-card hero-status-alert">
        <span className="status-icon">!</span>
        <span>
          <small>Capacity signal</small>
          <b>Vacuum demand +23%</b>
          <em>Modeled · McKenzie County</em>
        </span>
      </div>

      <div className="hero-caption">
        <span>47.78° N</span>
        <span>103.28° W</span>
        <span>Operating view · 06:40 CST</span>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="hero" id="top">
      <SiteHeader />
      <div className="hero-copy">
        <div className="eyebrow"><span /> Bakken operating network</div>
        <h1>The Bakken moves when capacity is visible.</h1>
        <p>
          BOL identifies demand that infrastructure cannot absorb, then connects it
          to time-bounded carrier capacity and verified, consent-driven workforce supply.
        </p>
        <div className="hero-actions">
          <a className="button button-primary" href="#workforce">
            Launch product demo <span>↗</span>
          </a>
          <a className="button button-ghost" href="#platform">
            See the operating model <span>↓</span>
          </a>
        </div>
      </div>
      <HeroNetwork />
      <div className="hero-footnote">
        <span>01 / OPERATING MODEL</span>
        <p>See the labor constraint. Activate the truck. Reveal the network.</p>
        <span className="scroll-cue">Scroll to explore <i /></span>
      </div>
    </section>
  );
}

function PlatformOverview() {
  const [active, setActive] = useState(0);
  const phases = [
    {
      number: "01",
      short: "Workforce",
      title: "Build verified supply.",
      copy: "Connect consent-driven drivers to specific equipment, employer verification and time-bounded carrier availability.",
      signal: "Drivers + Capacity Units",
    },
    {
      number: "02",
      short: "Radar",
      title: "Identify verified pressure.",
      copy: "Subtract pipeline and other non-truck movement before comparing truckable loads with verified available capacity.",
      signal: "Production − infrastructure",
    },
    {
      number: "03",
      short: "Exchange",
      title: "Clear the bottleneck.",
      copy: "Match verified truckable demand to explicitly available truck-hours, qualified drivers and accessible SWDs.",
      signal: "Verified loads ↔ capacity",
    },
  ];

  return (
    <section className="platform-section light-section" id="platform">
      <div className="section-kicker">One network · three compounding products</div>
      <div className="platform-heading">
        <h2>Infrastructure defines demand. Verification defines capacity.</h2>
        <p>
          Public records discover the network. First-party operations determine what
          can actually move, where, and within which verified time window.
        </p>
      </div>

      <div className="phase-selector" aria-label="Platform phases">
        {phases.map((phase, index) => (
          <button
            key={phase.number}
            aria-pressed={active === index}
            className={active === index ? "active" : ""}
            onClick={() => setActive(index)}
          >
            <span>{phase.number}</span>{phase.short}
          </button>
        ))}
      </div>

      <div className="phase-story-grid">
        <div className={`phase-main phase-main-${active + 1}`}>
          <span className="big-phase-number">0{active + 1}</span>
          <div className="phase-main-copy">
            <Tag tone={active === 0 ? "orange" : active === 1 ? "cyan" : "lime"}>
              Phase {active + 1} · {phases[active].short}
            </Tag>
            <h3>{phases[active].title}</h3>
            <p>{phases[active].copy}</p>
          </div>
          <div className="phase-visual" aria-hidden="true">
            <div className="phase-orbit orbit-one" />
            <div className="phase-orbit orbit-two" />
            <div className="phase-core"><span>{active === 0 ? "DR" : active === 1 ? "SIG" : "8/8"}</span></div>
            <div className="phase-node pnode-one" />
            <div className="phase-node pnode-two" />
            <div className="phase-node pnode-three" />
          </div>
        </div>
        <div className="phase-side-stack">
          <div className="phase-data-card">
            <small>Network input</small>
            <b>{phases[active].signal}</b>
            <span className="data-line"><i /><i /><i /><i /><i /></span>
          </div>
          <div className="phase-data-card outcome-card">
            <small>Compounding output</small>
            <b>{active === 0 ? "Verified truck-hours" : active === 1 ? "Truckable-water pressure" : "Executed-load history"}</b>
            <span>{active === 0 ? "Staffed ≠ available" : active === 1 ? "Infrastructure subtracted" : "MIN(demand, capacity)"}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function MarketEvidence() {
  return (
    <section className="evidence-section light-section" id="market">
      <div className="evidence-map-card">
        <div className="evidence-map-head">
          <div>
            <Tag tone="historical">Historical</Tag>
            <h2>A resilient physical base.</h2>
          </div>
          <p>
            Production remained broadly persistent from 2023–2025 while well count
            increased. The opportunity does not depend on recreating a boom year.
          </p>
        </div>
        <div className="basin-map" aria-label="Abstract Bakken basin geography">
          <div className="county-grid" />
          <div className="coverage coverage-one"><span>68</span></div>
          <div className="coverage coverage-two"><span>23</span></div>
          <div className="coverage coverage-three"><span>11</span></div>
          <span className="place place-williston">Williston</span>
          <span className="place place-watford">Watford City</span>
          <span className="place place-tioga">Tioga</span>
          <span className="map-label">BAKKEN FORMATION · WESTERN NORTH DAKOTA</span>
        </div>
      </div>

      <div className="evidence-metrics">
        {historicalMetrics.map((metric, index) => (
          <article className={`evidence-metric evidence-metric-${index + 1}`} key={metric.label}>
            <div className="metric-icon"><span>{index + 1}</span></div>
            <Tag tone={metric.status === "Historical" ? "historical" : "modeled"}>{metric.status}</Tag>
            <p>{metric.label}</p>
            <strong>{metric.value}</strong>
            <small>{metric.unit}</small>
          </article>
        ))}
      </div>
      <p className="source-note">
        Historical production and well counts: North Dakota DMR. Driver concentration:
        2023 BLS. Activity index is a model proxy with 2024 = 1.000×.
      </p>
    </section>
  );
}

function RoleSwitcher({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  return (
    <div className="role-switcher" aria-label="Demo role">
      {([
        ["carrier", "Carrier"],
        ["driver", "Driver"],
        ["ops", "BOL Ops"],
      ] as const).map(([value, label]) => (
        <button
          key={value}
          aria-pressed={role === value}
          className={role === value ? "active" : ""}
          onClick={() => onChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function CandidateCard({ candidate, requisition, onSelect }: { candidate: Candidate; requisition: Requisition; onSelect: () => void }) {
  const match = calculateMatch(candidate, requisition);
  return (
    <button className="candidate-card" onClick={onSelect}>
      <div className="candidate-card-top">
        <span className="avatar">{candidate.initials}</span>
        <span className={`match-ring verdict-${match.verdict}`}>{match.score}%</span>
      </div>
      <b>{candidate.name}</b>
      <small>{candidate.location}</small>
      <div className="candidate-tags">
        <Tag tone={match.verdict === "ineligible" ? "danger" : isDeploymentCleared(candidate) ? "lime" : "review"}>
          {match.verdict === "ineligible" ? "Blocked" : isDeploymentCleared(candidate) ? "Verified for onboarding" : "Preliminary match"}
        </Tag>
        <span>{match.confidence}% verified</span>
      </div>
      <div className="candidate-meta"><span>{candidate.cdlYears}y CDL</span><span>{candidate.tankerYears}y tanker</span></div>
    </button>
  );
}

function CandidateDrawer({
  candidate,
  requisition,
  onClose,
  onAdvance,
}: {
  candidate: Candidate;
  requisition: Requisition;
  onClose: () => void;
  onAdvance: (candidate: Candidate) => void;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  useDialogFocus(dialogRef, onClose);
  const match = calculateMatch(candidate, requisition);
  const stageIndex = pipelineStages.indexOf(candidate.stage);
  const nextStage = pipelineStages[Math.min(stageIndex + 1, pipelineStages.length - 1)];
  const clearanceBlocked = candidate.stage === "Conditional Hire" && !isDeploymentCleared(candidate);
  const hardBlocked = match.blockers.length > 0;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside
        ref={dialogRef}
        className="candidate-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="candidate-title"
      >
        <div className="drawer-head">
          <div className="drawer-person">
            <span className="avatar avatar-large">{candidate.initials}</span>
            <div>
              <Tag tone="neutral">Synthetic demo profile</Tag>
              <h3 id="candidate-title">{candidate.name}</h3>
              <p>{candidate.location} · {candidate.relocation ? "Open to relocation" : "Local only"}</p>
            </div>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close candidate profile">×</button>
        </div>

        <div className="match-hero">
          <div>
            <small>Preliminary role fit</small>
            <strong>{match.score}%</strong>
          </div>
          <div>
            <small>Evidence verified</small>
            <strong>{match.confidence}%</strong>
          </div>
          <Tag tone={match.verdict === "ineligible" ? "danger" : isDeploymentCleared(candidate) ? "lime" : "review"}>
            {match.verdict === "ineligible" ? "Not eligible" : isDeploymentCleared(candidate) ? "Verified for onboarding" : "Verification pending"}
          </Tag>
        </div>

        {match.blockers.length === 0 && !isDeploymentCleared(candidate) && (
          <div className="verification-callout">
            <b>{match.score}% preliminary match</b>
            <p>Commercial eligibility verification is pending. Clearinghouse, MVR, medical qualification and work authorization remain employer/provider workflows.</p>
          </div>
        )}

        {match.blockers.length > 0 && (
          <div className="blocker-callout">
            <b>Hard requirement not met</b>
            <p>{match.blockers.join(" · ")}</p>
          </div>
        )}

        <div className="match-explanation">
          <div className="subsection-title">
            <h4>Why this match</h4>
            <span>No black-box score</span>
          </div>
          {match.criteria.map((item) => (
            <div className="criterion-row" key={item.key}>
              <span className={`criterion-status criterion-${item.status}`}>
                {item.status === "pass" ? "✓" : item.status === "partial" ? "△" : "×"}
              </span>
              <span className="criterion-copy">
                <b>{item.label}</b>
                <small>{item.detail}</small>
              </span>
              <span className="criterion-evidence">{item.evidence}</span>
              <span className="criterion-points">{item.maxPoints ? `${item.points}/${item.maxPoints}` : "GATE"}</span>
            </div>
          ))}
        </div>

        <div className="profile-facts">
          <div><small>Compensation</small><b>{candidate.desiredPay}</b></div>
          <div><small>Availability</small><b>{candidate.availabilityDays} days</b></div>
          <div><small>Rotation</small><b>{candidate.rotation}</b></div>
          <div><small>Equipment</small><b>{candidate.equipment.join(", ")}</b></div>
        </div>

        <div className="note-panel"><small>Recruiter note</small><p>{candidate.note}</p></div>

        <div className="drawer-actions">
          <span>Current stage <b>{candidate.stage}</b></span>
          <button className="button button-dark" onClick={() => onAdvance(candidate)} disabled={candidate.stage === "Assigned" || clearanceBlocked || hardBlocked}>
            {hardBlocked ? "Resolve hard eligibility blocker" : clearanceBlocked ? "Clear screening in Ops" : candidate.stage === "Offer" ? "Accept offer conditionally" : candidate.stage === "Cleared" ? "Assign to unit NB-012" : candidate.stage === "Assigned" ? "Active assignment" : `Advance to ${nextStage}`}
          </button>
        </div>
      </aside>
    </div>
  );
}

function RequisitionModal({ onClose, onCreate }: { onClose: () => void; onCreate: (req: Requisition) => void }) {
  const dialogRef = useRef<HTMLFormElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [endorsements, setEndorsements] = useState(["Tanker", "Hazmat", "X"]);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    const location = String(form.get("location") || "").trim();
    if (!title || !location || endorsements.length === 0) {
      setError("Add a role title, location and at least one required endorsement.");
      return;
    }
    onCreate({
      ...defaultRequisition,
      id: `req-${Date.now()}`,
      title,
      location,
      openings: Number(form.get("openings")) || 1,
      minCdlYears: Number(form.get("cdlYears")) || 1,
      minTankerYears: Number(form.get("tankerYears")) || 0,
      minOilfieldYears: Number(form.get("oilfieldYears")) || 0,
      equipment: String(form.get("equipment")),
      shift: String(form.get("shift")),
      rotation: String(form.get("rotation")),
      pay: String(form.get("pay")),
      endorsements,
      housing: Boolean(form.get("housing")),
    });
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form
        ref={dialogRef}
        className="requisition-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-opening-title"
        onSubmit={submit}
      >
        <div className="drawer-head">
          <div>
            <Tag tone="orange">Oilfield-specific requirement</Tag>
            <h3 id="new-opening-title">Create a driver requirement</h3>
            <p>Define qualification gates before candidates enter the pipeline.</p>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close form">×</button>
        </div>
        <div className="form-grid">
          <label className="field field-wide"><span>Role title</span><input name="title" defaultValue="Vacuum Truck Driver — Nights" /></label>
          <label className="field"><span>Location</span><input name="location" defaultValue="Watford City, ND" /></label>
          <label className="field"><span>Drivers needed</span><input name="openings" type="number" min="1" max="50" defaultValue="3" /></label>
          <label className="field"><span>Equipment</span><select name="equipment" defaultValue="Vacuum tanker"><option>Vacuum tanker</option><option>Water tanker</option><option>Crude tanker</option><option>Winch truck</option></select></label>
          <label className="field"><span>Shift</span><select name="shift" defaultValue="Nights"><option>Days</option><option>Nights</option><option>Flexible</option></select></label>
          <label className="field"><span>Rotation</span><select name="rotation" defaultValue="14/7"><option>14/7</option><option>20/10</option><option>Local daily</option></select></label>
          <label className="field"><span>Pay</span><input name="pay" defaultValue="$31–$36/hr + housing" /></label>
          <label className="field"><span>Min. CDL years</span><input name="cdlYears" type="number" min="0" defaultValue="3" /></label>
          <label className="field"><span>Min. tanker years</span><input name="tankerYears" type="number" min="0" defaultValue="2" /></label>
          <label className="field"><span>Min. oilfield years</span><input name="oilfieldYears" type="number" min="0" defaultValue="1" /></label>
        </div>
        <fieldset className="endorsement-fieldset">
          <legend>Required endorsements</legend>
          {["Tanker", "Hazmat", "X"].map((item) => (
            <label key={item}>
              <input
                type="checkbox"
                checked={endorsements.includes(item)}
                onChange={(event) => setEndorsements((current) => event.target.checked ? [...current, item] : current.filter((value) => value !== item))}
              />
              <span>{item}</span>
            </label>
          ))}
          <label><input name="housing" type="checkbox" defaultChecked /><span>Housing available</span></label>
        </fieldset>
        <div className="truth-panel">
          <b>Verification policy</b>
          <p>CDL, MVR, medical and screening statuses remain “carrier verification required” until reviewed. This demo does not connect to government systems.</p>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-footer">
          <button type="button" className="button button-ghost-light" onClick={onClose}>Cancel</button>
          <button className="button button-primary">Create requirement</button>
        </div>
      </form>
    </div>
  );
}

function DriverIntelligenceView() {
  const [signalFilter, setSignalFilter] = useState("all");
  const visibleSignals = signalFilter === "all" ? driverMarketSignals : driverMarketSignals.filter((signal) => signal.id === signalFilter);

  return (
    <div className="driver-intelligence-view">
      <div className="driver-intelligence-summary">
        <article><small>Dated hiring signals</small><strong>14</strong><span>Public observations · 2023–2026</span></article>
        <article><small>Discovery profiles</small><strong>3</strong><span>Pseudonymized · linkable public sources</span></article>
        <article><small>Assumed availability</small><strong>0</strong><span>Never inferred from a public profile</span></article>
        <article><small>Qualification dimensions</small><strong>{driverQualificationGraph.length}</strong><span>Oilfield-specific matching ontology</span></article>
      </div>

      <section className="driver-signal-panel">
        <div className="card-heading">
          <div><Tag tone="historical">Public hiring signals</Tag><h4>Observed compensation—not a basin-wide rate.</h4></div>
          <span className="intelligence-asof">Research snapshot · Aug 15, 2026</span>
        </div>
        <div className="driver-signal-filters" aria-label="Filter compensation signals">
          <button className={signalFilter === "all" ? "active" : ""} aria-pressed={signalFilter === "all"} onClick={() => setSignalFilter("all")}>All signals</button>
          {driverMarketSignals.map((signal) => <button className={signalFilter === signal.id ? "active" : ""} aria-pressed={signalFilter === signal.id} onClick={() => setSignalFilter(signal.id)} key={signal.id}>{signal.haulType}</button>)}
        </div>
        <div className="driver-pay-grid">
          {visibleSignals.map((signal) => (
            <article key={signal.id}>
              <div><Tag tone="modeled">Observed posting</Tag><span>{signal.evidence}</span></div>
              <h5>{signal.haulType}</h5>
              <strong>{signal.compensation}</strong>
              <p>{signal.detail}</p>
              <ul>{signal.requirements.map((requirement) => <li key={requirement}>{requirement}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <div className="driver-intelligence-grid">
        <section className="qualification-graph-card">
          <div className="card-heading"><div><small>Structured driver object</small><h4>Qualification is a chain, not a CDL checkbox.</h4></div><Tag tone="lime">Product schema</Tag></div>
          <div className="qualification-graph">
            {driverQualificationGraph.map((field, index) => <span key={field}><i>{String(index + 1).padStart(2, "0")}</i>{field}</span>)}
          </div>
          <p>Evidence moves through three explicit states: self-reported → recruiter-reviewed → employer verification required.</p>
        </section>

        <section className="discovery-records-card">
          <div className="card-heading"><div><small>Research queue only</small><h4>Pseudonymized public discovery</h4></div><Tag tone="review">Consent required</Tag></div>
          <div className="discovery-records">
            {publicDriverDiscovery.map((driver) => (
              <article key={driver.id}>
                <span className="driver-record-id">{driver.id}</span>
                <div><b>{driver.location}</b><small>{driver.qualification}</small><p>{driver.oilfield}</p></div>
                <Tag tone="neutral">Availability unknown</Tag>
              </article>
            ))}
          </div>
          <div className="privacy-boundary"><b>Activation boundary</b><p>Public sources may support discovery. A driver enters the active pipeline only after consent and a self-reported structured profile. BOL does not scrape, store or infer protected Clearinghouse status.</p></div>
        </section>
      </div>
    </div>
  );
}

function CarrierWorkspace({
  demo,
  stranded,
  onCandidateChange,
  onCreateRequisition,
  onPublish,
}: {
  demo: DemoState;
  stranded: number;
  onCandidateChange: (candidate: Candidate, requisitionId: string) => void;
  onCreateRequisition: (req: Requisition) => void;
  onPublish: () => void;
}) {
  const [view, setView] = useState<CarrierView>("command");
  const [query, setQuery] = useState("");
  const [verdictFilter, setVerdictFilter] = useState("all");
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedReqId, setSelectedReqId] = useState(demo.requisitions[0]?.id ?? defaultRequisition.id);
  const selectedRequisition = demo.requisitions.find((req) => req.id === selectedReqId) ?? demo.requisitions[0] ?? defaultRequisition;
  const gainedStaffed = Math.max(0, demo.fleetStaffed - 9);
  const readyToPublish = Math.max(0, gainedStaffed - demo.publishedUnits);
  const totalOpenSeats = demo.requisitions.reduce((sum, req) => sum + Math.max(0, req.openings - demo.placements.filter((placement) => placement.requisitionId === req.id).length), 0);

  const filtered = useMemo(
    () => demo.candidates.filter((candidate) => {
      const match = calculateMatch(candidate, selectedRequisition);
      const textMatch = `${candidate.name} ${candidate.location} ${candidate.endorsements.join(" ")}`.toLowerCase().includes(query.toLowerCase());
      return textMatch && (verdictFilter === "all" || match.verdict === verdictFilter);
    }),
    [demo.candidates, query, verdictFilter, selectedRequisition],
  );

  function advance(candidate: Candidate) {
    const match = calculateMatch(candidate, selectedRequisition);
    if (match.blockers.length > 0) return;
    const currentIndex = pipelineStages.indexOf(candidate.stage);
    const nextStage = pipelineStages[Math.min(currentIndex + 1, pipelineStages.length - 1)];
    if (!canAdvanceCandidate(candidate, selectedRequisition, nextStage)) return;
    onCandidateChange({ ...candidate, stage: nextStage }, selectedRequisition.id);
    setSelected({ ...candidate, stage: nextStage });
  }

  return (
    <div className="workspace-body">
      <div className="workspace-sidebar">
        <div className="account-card">
          <span className="company-avatar">NB</span>
          <div><b>Northern Basin Transport</b><small>Fictional demo carrier</small></div>
        </div>
        <nav aria-label="Carrier demo">
          {([
            ["command", "Command center", "01"],
            ["pipeline", "Candidate pipeline", "02"],
            ["openings", "Open requirements", "03"],
            ["intelligence", "Driver intelligence", "04"],
          ] as const).map(([value, label, number]) => (
            <button className={view === value ? "active" : ""} onClick={() => setView(value)} key={value}>
              <span>{number}</span>{label}
            </button>
          ))}
        </nav>
        <div className="sidebar-source">
          <Tag tone="simulated">Prototype</Tag>
          <p>Synthetic people and carrier records. Local-device persistence only.</p>
        </div>
      </div>

      <div className="workspace-main">
        <div className="workspace-titlebar">
          <div>
            <span>Workforce / {view === "command" ? "Command center" : view === "pipeline" ? "Candidate pipeline" : view === "openings" ? "Open requirements" : "Driver intelligence"}</span>
            <h3>{view === "command" ? "Where is the fleet constrained?" : view === "pipeline" ? "Move qualified people, not résumés." : view === "openings" ? "Oilfield requirements, structured first." : "Know the labor market without inventing availability."}</h3>
          </div>
          <button className="button button-dark" onClick={() => setShowForm(true)}><span aria-hidden="true">+</span><em>New requirement</em></button>
        </div>

        {view === "command" && (
          <>
            <div className="command-metrics">
              <article><small>Active openings</small><strong>{totalOpenSeats}</strong><span>Across {demo.requisitions.length} requirements</span></article>
              <article><small>Ready for review</small><strong>{demo.candidates.filter((item) => item.stage === "Carrier Review").length}</strong><span>1 high-fit candidate</span></article>
              <article className="metric-alert"><small>Workforce constrained</small><strong>{stranded}</strong><span>of 12 fleet units</span></article>
              <article><small>90-day retention</small><strong>86%</strong><span>Simulated · trailing cohort</span></article>
            </div>

            <div className="command-grid">
              <article className="bottleneck-card">
                <div className="card-heading"><div><Tag tone="orange">Priority bottleneck</Tag><h4>{stranded} vacuum trucks waiting on qualified drivers</h4></div><span className="dial">{Math.round((demo.fleetStaffed / 12) * 100)}%</span></div>
                <p>One candidate hire can staff one mechanically ready unit. Carrier verification and assignment are still required.</p>
                <div className="fleet-track" aria-label={`${demo.fleetStaffed} of 12 trucks staffed`}>
                  {Array.from({ length: 12 }).map((_, index) => <i key={index} className={index < demo.fleetStaffed ? "staffed" : "unstaffed"} />)}
                </div>
                <div className="fleet-legend"><span><i className="staffed" />{demo.fleetStaffed} staffed</span><span><i className="unstaffed" />{stranded} workforce constrained</span></div>
                {readyToPublish > 0 && (
                  <div className="publish-callout">
                    <div><b>{readyToPublish} newly staffed unit is market-ready</b><span>Staffed is not the same as available. Publish only with carrier approval.</span></div>
                    <button onClick={onPublish}>Publish +1 capacity</button>
                  </div>
                )}
              </article>

              <article className="review-list-card">
                <div className="card-heading"><div><small>Recommended next action</small><h4>Candidate review</h4></div><button onClick={() => setView("pipeline")}>View pipeline ↗</button></div>
                {demo.candidates.slice().sort((a, b) => calculateMatch(b).score - calculateMatch(a).score).slice(0, 3).map((candidate) => {
                  const match = calculateMatch(candidate);
                  return (
                    <button className="review-row" key={candidate.id} onClick={() => setSelected(candidate)}>
                      <span className="avatar">{candidate.initials}</span>
                      <span><b>{candidate.name}</b><small>{candidate.stage} · {match.confidence}% verified</small></span>
                      <strong>{match.score}%</strong>
                      <span>↗</span>
                    </button>
                  );
                })}
              </article>

              <article className="activity-card">
                <div className="card-heading"><div><small>Last 30 days · simulated</small><h4>Recruiting throughput</h4></div><Tag tone="lime">+12%</Tag></div>
                <div className="funnel-bars">
                  {[96, 72, 58, 42, 24, 14].map((value, index) => <span key={value} style={{ width: `${value}%` }}><i />{["Applied", "Prequalified", "Matched", "Interview", "Offer", "Hired"][index]}<b>{[24, 18, 14, 9, 5, 3][index]}</b></span>)}
                </div>
              </article>

              <article className="timeline-card">
                <div className="card-heading"><div><small>Human-assisted operations</small><h4>Retention & verification</h4></div></div>
                <ul>
                  <li><i className="complete" /><span><b>A. Henderson</b><small>Offer · final screening review</small></span><time>Today</time></li>
                  <li><i /><span><b>D. Cole</b><small>Interview confirmed</small></span><time>14:30</time></li>
                  <li><i /><span><b>M. Brooks</b><small>MVR reviewed · relocation open</small></span><time>Yesterday</time></li>
                </ul>
              </article>
            </div>
          </>
        )}

        {view === "pipeline" && (
          <div className="pipeline-view">
            <div className="pipeline-tools">
              <select aria-label="Active requirement" value={selectedRequisition.id} onChange={(event) => setSelectedReqId(event.target.value)}>
                {demo.requisitions.map((req) => <option value={req.id} key={req.id}>{req.title} · {req.location}</option>)}
              </select>
              <label><span className="sr-only">Search candidates</span><input placeholder="Search name, location, endorsement…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
              <select aria-label="Filter by eligibility" value={verdictFilter} onChange={(event) => setVerdictFilter(event.target.value)}>
                <option value="all">All eligibility states</option><option value="eligible">Eligible</option><option value="conditional">Conditional</option><option value="ineligible">Blocked</option>
              </select>
              <span>{filtered.length} candidates</span>
            </div>
            <div className="pipeline-board">
              {pipelineStages.map((stage) => {
                const stageCandidates = filtered.filter((candidate) => candidate.stage === stage);
                return (
                  <section className="pipeline-column" key={stage}>
                    <header><span>{stage}</span><b>{stageCandidates.length}</b></header>
                    <div className="pipeline-column-body">
                      {stageCandidates.map((candidate) => <CandidateCard key={candidate.id} candidate={candidate} requisition={selectedRequisition} onSelect={() => setSelected(candidate)} />)}
                      {stageCandidates.length === 0 && <div className="empty-stage">No candidates in this stage</div>}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {view === "openings" && (
          <div className="openings-view">
            {demo.requisitions.map((req) => (
              <article className="opening-card" key={req.id}>
                <div className="opening-top"><div><Tag tone="lime">Active</Tag><h4>{req.title}</h4><p>{req.location} · {Math.max(0, req.openings - demo.placements.filter((placement) => placement.requisitionId === req.id).length)} seats remaining</p></div><span className="opening-match">{demo.candidates.filter((candidate) => calculateMatch(candidate, req).verdict !== "ineligible").length}<small>viable matches</small></span></div>
                <div className="requirement-chips"><span>Class {req.cdlClass}</span>{req.endorsements.map((item) => <span key={item}>{item}</span>)}<span>{req.minTankerYears}+y tanker</span><span>{req.shift}</span><span>{req.rotation}</span></div>
                <div className="opening-footer"><span>{req.equipment} · {req.pay}</span><button onClick={() => { setSelectedReqId(req.id); setView("pipeline"); }}>Review matches ↗</button></div>
              </article>
            ))}
            <button className="new-opening-card" onClick={() => setShowForm(true)}><span>+</span><b>Create another requirement</b><small>Start with real qualification gates</small></button>
          </div>
        )}

        {view === "intelligence" && <DriverIntelligenceView />}
      </div>

      {selected && <CandidateDrawer candidate={demo.candidates.find((item) => item.id === selected.id) ?? selected} requisition={selectedRequisition} onClose={() => setSelected(null)} onAdvance={advance} />}
      {showForm && <RequisitionModal onClose={() => setShowForm(false)} onCreate={(req) => { onCreateRequisition(req); setShowForm(false); setView("openings"); }} />}
    </div>
  );
}

function DriverWorkspace({ demo, onApply }: { demo: DemoState; onApply: (id: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [profileComplete, setProfileComplete] = useState(82);

  return (
    <div className="driver-workspace">
      <aside className="driver-profile-card">
        <div className="driver-avatar">JS</div>
        <Tag tone="simulated">Synthetic driver</Tag>
        <h3>Jordan Shaw</h3>
        <p>Class A · Tanker + X · Odessa, TX</p>
        <div className="profile-complete"><span><b>{profileComplete}%</b> complete</span><MiniBar value={profileComplete} tone="cyan" /></div>
        <ul>
          <li><span>✓</span> CDL profile <Tag tone="historical">Reviewed</Tag></li>
          <li><span>✓</span> Experience <Tag tone="neutral">Self-reported</Tag></li>
          <li><span>!</span> Medical card <Tag tone="review">Review</Tag></li>
          <li><span>!</span> MVR consent <Tag tone="review">Required</Tag></li>
        </ul>
        <button className="button button-dark" onClick={() => setEditing((value) => !value)}>{editing ? "Close profile editor" : "Complete profile"}</button>
      </aside>

      <div className="driver-main">
        <div className="workspace-titlebar">
          <div><span>Driver / Matched opportunities</span><h3>Jobs you actually qualify for.</h3></div>
          <Tag tone="lime">3 recommended</Tag>
        </div>

        {editing && (
          <form className="driver-editor" onSubmit={(event) => { event.preventDefault(); setProfileComplete(100); setEditing(false); }}>
            <label className="field"><span>Oilfield experience</span><select defaultValue="4"><option value="0">None</option><option value="2">2 years</option><option value="4">4+ years</option></select></label>
            <label className="field"><span>Equipment</span><select defaultValue="Vacuum tanker"><option>Vacuum tanker</option><option>Crude tanker</option><option>Winch truck</option></select></label>
            <label className="field"><span>Rotation</span><select defaultValue="14/7"><option>14/7</option><option>20/10</option><option>Local daily</option></select></label>
            <label className="field"><span>Available date</span><input type="date" defaultValue="2026-08-24" /></label>
            <label className="check-field"><input type="checkbox" defaultChecked /><span>Open to Bakken relocation</span></label>
            <button className="button button-primary">Save profile</button>
          </form>
        )}

        <div className="driver-summary-row">
          <article><small>Qualification status</small><b>Preliminary match</b><span>Commercial eligibility verification pending</span></article>
          <article><small>Applications</small><b>{demo.appliedJobs.length}</b><span>{demo.appliedJobs.length ? "Recruiter review pending" : "No applications yet"}</span></article>
          <article><small>Relocation support</small><b>Available</b><span>For 2 matched roles</span></article>
        </div>

        <div className="job-list">
          {driverJobs.map((job) => {
            const applied = demo.appliedJobs.includes(job.id);
            return (
              <article className="job-card" key={job.id}>
                <div className="job-score"><strong>{job.score}%</strong><small>prelim</small></div>
                <div className="job-copy"><Tag tone="neutral">Demo company</Tag><h4>{job.title}</h4><p>{job.carrier} · {job.location}</p><div><span>{job.pay}</span><span>{job.rotation}</span><span>Housing available</span></div></div>
                <div className="job-reason"><small>Why it matches</small><p>{job.reason}</p></div>
                <button className={`button ${applied ? "button-applied" : "button-dark"}`} disabled={applied} onClick={() => onApply(job.id)}>{applied ? "Application sent ✓" : "Apply with profile"}</button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function OpsReviewModal({ candidate, onClose, onResolve }: { candidate: Candidate; onClose: () => void; onResolve: (candidate: Candidate, reason: string) => void }) {
  const dialogRef = useRef<HTMLFormElement>(null);
  const [reason, setReason] = useState("Employer/C-TPA verification recorded for the synthetic demo candidate.");
  useDialogFocus(dialogRef, onClose);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form ref={dialogRef} className="requisition-modal ops-review-modal" role="dialog" aria-modal="true" aria-labelledby="ops-review-title" onSubmit={(event) => { event.preventDefault(); if (reason.trim()) onResolve(candidate, reason.trim()); }}>
        <div className="drawer-head">
          <div><Tag tone="review">Employer/provider workflow</Tag><h3 id="ops-review-title">Resolve {candidate.name}&apos;s deployment gates</h3><p>Record only the verification outcome needed for onboarding—not private federal violation history.</p></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close operations review">×</button>
        </div>
        <div className="clearance-list">
          {clearanceKeys.map((key) => <div key={key}><span>{key === "drugScreen" ? "Drug screening" : key === "siteOrientation" ? "Site orientation" : key === "workAuthorization" ? "Work authorization" : key === "clearinghouse" ? "Clearinghouse employer/C-TPA query" : key.toUpperCase()}</span><Tag tone={candidate.clearance[key] === "cleared" ? "lime" : "review"}>{candidate.clearance[key]}</Tag></div>)}
        </div>
        <label className="field"><span>Audit reason</span><textarea value={reason} onChange={(event) => setReason(event.target.value)} required rows={4} /></label>
        <div className="truth-panel"><b>Regulated-data boundary</b><p>This demo stores only a simulated pass/pending outcome. No Clearinghouse history, government record, lab result, MVR or identity document is stored or connected.</p></div>
        <div className="modal-footer"><button type="button" className="button button-ghost-light" onClick={onClose}>Cancel</button><button className="button button-primary">Record verified outcome</button></div>
      </form>
    </div>
  );
}

function OpsWorkspace({ demo, stranded, onResolve }: { demo: DemoState; stranded: number; onResolve: (candidate: Candidate, reason: string) => void }) {
  const [selected, setSelected] = useState<Candidate | null>(null);
  const reviewQueue = demo.candidates.filter((candidate) => {
    const match = calculateMatch(candidate);
    return match.confidence < 80 || match.blockers.length > 0 || !isDeploymentCleared(candidate);
  });

  return (
    <div className="ops-workspace">
      <div className="workspace-titlebar">
        <div><span>BOL Ops / Human-assisted network</span><h3>Automation finds the work. People resolve the exceptions.</h3></div>
        <Tag tone="simulated">Prototype operations</Tag>
      </div>
      <div className="ops-metrics">
        <article><small>Open requisitions</small><b>{demo.requisitions.length}</b><span>{demo.requisitions.reduce((total, req) => total + req.openings, 0)} seats</span></article>
        <article><small>Qualification queue</small><b>{reviewQueue.length}</b><span>Evidence or blocker review</span></article>
        <article><small>Carrier capacity</small><b>{stranded}</b><span>Units workforce constrained</span></article>
        <article><small>Modeled placement revenue</small><b>$2.75k</b><span>Per retained driver example</span></article>
      </div>
      <div className="ops-grid">
        <section className="ops-queue">
          <div className="card-heading"><div><small>Priority queue</small><h4>Records needing human action</h4></div><span>{reviewQueue.length} open</span></div>
          {reviewQueue.map((candidate) => {
            const match = calculateMatch(candidate);
            return (
              <div className="ops-row" key={candidate.id}>
                <span className="avatar">{candidate.initials}</span>
                <span><b>{candidate.name}</b><small>{match.blockers[0] ?? `${match.confidence}% evidence verified`}</small></span>
                <Tag tone={match.blockers.length ? "danger" : "review"}>{match.blockers.length ? "Eligibility" : "Evidence"}</Tag>
                <button onClick={() => setSelected(candidate)}>Review ↗</button>
              </div>
            );
          })}
        </section>
        <section className="ops-tasks">
          <div className="card-heading"><div><small>Today</small><h4>Operations tasks</h4></div></div>
          <label><input type="checkbox" /><span><b>Confirm D. Cole interview</b><small>Carrier: Northern Basin Transport</small></span><time>14:30</time></label>
          <label><input type="checkbox" checked={isDeploymentCleared(demo.candidates.find((candidate) => candidate.id === "cand-ava") ?? seedCandidates[4])} readOnly /><span><b>Review A. Henderson screen</b><small>{isDeploymentCleared(demo.candidates.find((candidate) => candidate.id === "cand-ava") ?? seedCandidates[4]) ? "Clearance complete · ready for assignment" : "Conditional hire · assignment blocked"}</small></span><time>16:00</time></label>
          <label><input type="checkbox" /><span><b>30-day retention call</b><small>Placement: ref-208</small></span><time>Tomorrow</time></label>
        </section>
      </div>
      <div className="economics-strip">
        <Tag tone="modeled">Evidence-adjusted model</Tag>
        <span><b>~30</b><small>retained placements / year to modeled P1 break-even</small></span>
        <span><b>$2,750</b><small>illustrative placement fee</small></span>
        <span><b>10%</b><small>replacement / refund reserve</small></span>
        <p>Scenario, not forecast. Model assumptions remain editable and require carrier validation.</p>
      </div>
      {demo.auditEvents.length > 0 && <p className="ops-audit"><Tag tone="lime">Audit event</Tag>{demo.auditEvents[0].message} · {demo.auditEvents[0].createdAt}</p>}
      {selected && <OpsReviewModal candidate={demo.candidates.find((candidate) => candidate.id === selected.id) ?? selected} onClose={() => setSelected(null)} onResolve={(candidate, reason) => { onResolve(candidate, reason); setSelected(null); }} />}
    </div>
  );
}

function WorkforceDemo({
  demo,
  setDemo,
  notify,
}: {
  demo: DemoState;
  setDemo: React.Dispatch<React.SetStateAction<DemoState>>;
  notify: (message: string) => void;
}) {
  const [role, setRole] = useState<Role>("carrier");
  const stranded = 12 - demo.fleetStaffed;

  function updateCandidate(next: Candidate, requisitionId: string) {
    const previous = demo.candidates.find((candidate) => candidate.id === next.id);
    const requisition = demo.requisitions.find((req) => req.id === requisitionId) ?? defaultRequisition;
    const hasHardBlocker = calculateMatch(next, requisition).blockers.length > 0;
    const becameAssigned = previous?.stage !== "Assigned" && next.stage === "Assigned" && isDeploymentCleared(next) && !hasHardBlocker;
    if (!canAdvanceCandidate(next, requisition, next.stage)) {
      notify(`${next.name} cannot advance: resolve hard eligibility blockers first.`);
      return;
    }
    setDemo((current) => ({
      ...current,
      candidates: current.candidates.map((candidate) => candidate.id === next.id ? next : candidate),
      fleetStaffed: becameAssigned ? Math.min(12, current.fleetStaffed + 1) : current.fleetStaffed,
      placements: becameAssigned && !current.placements.some((placement) => placement.candidateId === next.id) ? [...current.placements, { candidateId: next.id, requisitionId }] : current.placements,
    }));
    notify(becameAssigned ? `${next.name} cleared and assigned. Fleet staffing increased by one unit.` : `${next.name} advanced to ${next.stage}.`);
  }

  function resolveClearance(candidate: Candidate, reason: string) {
    const cleared: Candidate = {
      ...candidate,
      clearance: { medical: "cleared", mvr: "cleared", drugScreen: "cleared", clearinghouse: "cleared", workAuthorization: "cleared", siteOrientation: "cleared" },
      verifiedKeys: Array.from(new Set([...candidate.verifiedKeys, "medical", "mvr", "screening", "clearinghouse", "workAuthorization", "siteOrientation"])),
      note: "Employer/C-TPA verification outcome recorded. Ready for carrier onboarding and assignment.",
    };
    setDemo((current) => ({
      ...current,
      candidates: current.candidates.map((item) => item.id === candidate.id ? cleared : item),
      auditEvents: [{ id: `audit-${Date.now()}`, candidateId: candidate.id, message: `${candidate.name}: ${reason}`, createdAt: "Just now" }, ...current.auditEvents],
    }));
    notify(`${candidate.name}'s deployment gates cleared. Assignment remains a carrier action.`);
  }

  return (
    <section className="workforce-section" id="workforce">
      <div className="section-intro dark-intro">
        <div><div className="section-kicker">01 · Bakken Workforce</div><h2>Turn a labor bottleneck into deployed fleet.</h2></div>
        <div><p>Oilfield-specific qualification, preliminary matching and employer-recorded eligibility outcomes—built around the equipment that cannot move without the right person.</p><div className="truth-row"><Tag tone="simulated">Guided prototype</Tag><span>No government or live screening integrations · no protected histories stored</span></div></div>
      </div>

      <div className="product-workspace">
        <div className="workspace-topbar">
          <div className="workspace-brand"><span className="mini-brand-mark">B</span><span><b>BOL Workforce</b><small>Driver + fleet capacity</small></span></div>
          <RoleSwitcher role={role} onChange={setRole} />
          <div className="workspace-status"><span className="live-dot" /> Demo data · saved locally</div>
        </div>
        {role === "carrier" && (
          <CarrierWorkspace
            demo={demo}
            stranded={stranded}
            onCandidateChange={updateCandidate}
            onCreateRequisition={(req) => { setDemo((current) => ({ ...current, requisitions: [...current.requisitions, req] })); notify("New driver requirement created."); }}
            onPublish={() => { setDemo((current) => ({ ...current, publishedUnits: Math.min(current.fleetStaffed - 9, current.publishedUnits + 1) })); notify("One staffed unit published as a Capacity Unit for tomorrow 06:00–18:00; availability expires in 12 hours."); }}
          />
        )}
        {role === "driver" && <DriverWorkspace demo={demo} onApply={(id) => { setDemo((current) => ({ ...current, appliedJobs: current.appliedJobs.includes(id) ? current.appliedJobs : [...current.appliedJobs, id], candidates: current.candidates.some((candidate) => candidate.id === jordanCandidate.id) ? current.candidates : [...current.candidates, jordanCandidate] })); notify("Application submitted. Jordan is now visible to Carrier and BOL Ops."); }} />}
        {role === "ops" && <OpsWorkspace demo={demo} stranded={stranded} onResolve={resolveClearance} />}
      </div>
    </section>
  );
}

function RadarSection({ demo }: { demo: DemoState }) {
  const stranded = 12 - demo.fleetStaffed;
  const remainingOpenings = demo.requisitions.reduce((sum, req) => sum + Math.max(0, req.openings - demo.placements.filter((placement) => placement.requisitionId === req.id).length), 0);
  return <section className="radar-section" id="radar"><div className="section-intro radar-intro"><div><div className="section-kicker">02 · Bakken Radar</div><h2>See where water becomes a trucking constraint.</h2></div><div><p>Radar removes pipeline capture and other non-truck disposal before comparing the remaining water with verified, time-bounded carrier capacity.</p><div className="truth-row"><Tag tone="modeled">Modeled / demo</Tag><span>Illustrative POC values · not live basin telemetry</span></div></div></div><BakkenRadar publishedUnits={demo.publishedUnits} remainingOpenings={remainingOpenings} strandedUnits={stranded} /></section>;
}

export function LegacyRadarSection({ demo }: { demo: DemoState }) {
  const [snapshot, setSnapshot] = useState(2);
  const [activeSignal, setActiveSignal] = useState("watford");
  const [layers, setLayers] = useState({ production: true, pipelines: true, swd: true, capacity: true });
  const stranded = 12 - demo.fleetStaffed;
  const data = radarSnapshots[snapshot];
  const verifiedCapacityLoads = data.verifiedCapacityLoads + demo.publishedUnits * 4;
  const pressure = Math.min(100, Math.round((data.truckableLoads / Math.max(1, verifiedCapacityLoads)) * 60));
  const confidenceScore = Math.min(99, data.confidenceScore + demo.publishedUnits * 2);
  const remainingOpenings = demo.requisitions.reduce((sum, req) => sum + Math.max(0, req.openings - demo.placements.filter((placement) => placement.requisitionId === req.id).length), 0);

  return (
    <section className="radar-section" id="radar">
      <div className="section-intro radar-intro">
        <div><div className="section-kicker">02 · Bakken Radar</div><h2>Find the water infrastructure cannot economically absorb.</h2></div>
        <div><p>Radar subtracts pipeline-addressed and other non-truck movement before comparing expected truckable loads with verified, time-bounded carrier capacity.</p><div className="truth-row"><Tag tone="modeled">Historical + modeled</Tag><span>Illustrative method · not live basin telemetry</span></div></div>
      </div>

      <div className="water-model" aria-label="Truckable water decomposition">
        <article><Tag tone="historical">B · public</Tag><small>Total produced water</small><strong>{data.totalWaterKbbd.toFixed(1)}k</strong><span>bbl/day · modeled location</span></article>
        <i>−</i>
        <article><Tag tone="historical">B · infrastructure</Tag><small>Pipeline-addressed</small><strong>{data.pipelineAddressedKbbd.toFixed(1)}k</strong><span>coverage + gathering estimate</span></article>
        <i>−</i>
        <article><Tag tone="modeled">C · inferred</Tag><small>Other non-truck</small><strong>{data.otherNonTruckKbbd.toFixed(1)}k</strong><span>modeled movement</span></article>
        <i>=</i>
        <article className="water-model-result"><Tag tone="orange">Commercial signal</Tag><small>Truck-constrained water</small><strong>{data.truckConstrainedKbbd.toFixed(1)}k</strong><span>{data.truckableLoads} expected load-equivalents</span></article>
      </div>

      <div className="radar-console">
        <aside className="radar-controls">
          <div className="console-title"><span className="mini-brand-mark">R</span><div><b>Constraint layers</b><small>Infrastructure-first view</small></div></div>
          <div className="layer-list">
            {(Object.keys(layers) as Array<keyof typeof layers>).map((layer) => (
              <button className={layers[layer] ? "active" : ""} key={layer} onClick={() => setLayers((current) => ({ ...current, [layer]: !current[layer] }))} aria-pressed={layers[layer]}>
                <span className={`layer-swatch swatch-${layer}`} />
                {layer === "swd" ? "SWD access" : layer === "pipelines" ? "Water pipelines" : layer === "capacity" ? "Verified capacity" : "Produced water"}
                <i>{layers[layer] ? "On" : "Off"}</i>
              </button>
            ))}
          </div>
          <div className="method-note"><Tag tone="simulated">Method v2</Tag><p>Expected Truckable Water = Produced Water × Truck-Dependence Probability. Pressure = expected truckable loads ÷ verified available capacity.</p></div>
        </aside>

        <div className="radar-map" aria-label="Interactive modeled Bakken map">
          <div className="radar-grid" />
          <div className="radar-terrain rt-one" /><div className="radar-terrain rt-two" /><div className="radar-terrain rt-three" />
          {layers.production && <div className={`heat-zone heat-main pressure-${snapshot}`}><span>{pressure}</span></div>}
          {layers.pipelines && <div className="pipeline-corridor"><span>{data.pipelineAddressedKbbd.toFixed(1)}k piped</span></div>}
          {layers.production && <div className="heat-zone heat-secondary"><span>{data.truckConstrainedKbbd.toFixed(1)}k</span></div>}
          {layers.capacity && <><button className={`radar-node rn-williston ${activeSignal === "williston" ? "active" : ""}`} onClick={() => setActiveSignal("williston")}><i /><span>Williston</span></button><button className={`radar-node rn-watford ${activeSignal === "watford" ? "active" : ""}`} onClick={() => setActiveSignal("watford")}><i /><span>Watford City</span></button><button className={`radar-node rn-stanley ${activeSignal === "stanley" ? "active" : ""}`} onClick={() => setActiveSignal("stanley")}><i /><span>Stanley</span></button></>}
          {layers.swd && <><span className="swd-node swd-one">S</span><span className="swd-node swd-two">S</span><span className="swd-node swd-three">S</span></>}
          <div className="map-coordinate"><span>WILLIAMS</span><span>MCKENZIE</span><span>MOUNTRAIL</span></div>
          <div className="map-legend"><span><i className="lg-workforce" />Truck pressure</span><span><i className="lg-capacity" />Verified capacity</span><span><i className="lg-activity" />Truck-constrained water</span></div>
        </div>

        <aside className="signal-panel">
          <div className="signal-panel-head"><Tag tone="simulated">Modeled alert</Tag><span>RDR-WTR-023</span></div>
          <h3>{activeSignal === "watford" ? "Truckable water exceeds verified capacity" : activeSignal === "williston" ? "Verified capacity improving" : "Infrastructure gap detected"}</h3>
          <p>{activeSignal === "watford" ? `Watford City · ${data.truckableLoads} expected truckable loads against ${verifiedCapacityLoads} verified load-equivalents.` : activeSignal === "williston" ? `${1 + demo.publishedUnits} vacuum Capacity Units explicitly published with an expiry window.` : `${data.truckConstrainedKbbd.toFixed(1)}k bbl/day remains modeled as truck-constrained after infrastructure.`}</p>
          <div className="signal-metric"><span><small>Truck pressure</small><b>{pressure}/100</b></span><span><small>Confidence</small><b>{data.confidence} · {confidenceScore}</b></span></div>
          <MiniBar value={pressure} tone="cyan" />
          <div className="signal-lineage">
            <small>Signal lineage · provenance</small>
            <span><b className="grade grade-b">B</b>DMR / infrastructure records <strong>{data.totalWaterKbbd.toFixed(1)}k bbl/d</strong></span>
            <span><b className="grade grade-a">A</b>Carrier-dispatch capacity <strong>{verifiedCapacityLoads} loads</strong></span>
            <span><b className="grade grade-c">C</b>Hiring / inferred signals <strong>{remainingOpenings} openings</strong></span>
            <span><b className="grade grade-c">C</b>Workforce constraint context <strong>{stranded} units</strong></span>
          </div>
          <p className="signal-message">{data.message}</p>
        </aside>

        <div className="radar-timeline">
          <span>{radarSnapshots[0].label}</span>
          <input type="range" min="0" max="2" value={snapshot} onChange={(event) => setSnapshot(Number(event.target.value))} aria-label="Radar modeled timeline" />
          <span>{radarSnapshots[2].label}</span>
          <b>{data.label} selected</b>
        </div>
      </div>
      <div className="radar-provenance">
        <DataClassLegend dark />
        <p>Discovery data never drives marketplace inventory. North Dakota DMR distinguishes piped from trucked SWD movement in operator reporting; Hess Midstream publicly describes 300 miles of water gathering pipeline and about 170,000 bbl/day of 2023 disposal capacity.</p>
        <span><a href="https://www.dmr.nd.gov/dmr/oilgas/programs/ClassII" target="_blank" rel="noreferrer">ND DMR ↗</a><a href="https://www.hessmidstream.com/operations/gathering/" target="_blank" rel="noreferrer">Hess Midstream ↗</a></span>
      </div>
    </section>
  );
}

function DispatchModal({ allocations, total, onClose }: { allocations: Record<string, number>; total: number; onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialogRef} className="dispatch-modal" role="dialog" aria-modal="true" aria-labelledby="dispatch-title">
        <div className="drawer-head"><div><Tag tone="simulated">Preview only</Tag><h3 id="dispatch-title">Dispatch handoff plan</h3><p>No load has been tendered and no rate is binding.</p></div><button className="icon-button" onClick={onClose} aria-label="Close dispatch preview">×</button></div>
        <div className="dispatch-route"><span>Watford City area<small>Pickup · tomorrow 06:00</small></span><i>→</i><span>Prairie Bend SWD<small>Fictional demo destination</small></span></div>
        <div className="dispatch-table"><div><b>Capacity Unit</b><b>Units</b><b>Readiness</b></div>{capacityUnits.filter((unit) => allocations[unit.id] > 0).map((unit) => <div key={unit.id}><span>{unit.name}</span><strong>{allocations[unit.id]}</strong><Tag tone="lime">A · verified window</Tag></div>)}</div>
        <div className="dispatch-total"><span><b>{total}/8</b> trucks assembled</span><span>40 loads · produced water · 12-hour shift</span></div>
        <div className="execution-equation"><small>Execution rule</small><b>Executed loads = MIN(verified demand, verified capacity)</b><span>MIN(40 requested, 40 available load-equivalents) = 40 demo loads</span></div>
        <div className="truth-panel"><b>Next production controls</b><p>Carrier acceptance, operating authority, insurance, site qualification, legal review and dispatcher confirmation would be required before tender.</p></div>
        <button className="button button-dark" onClick={onClose}>Return to exchange</button>
      </div>
    </div>
  );
}

function ExchangeSection({ demo, setDemo, notify }: { demo: DemoState; setDemo: React.Dispatch<React.SetStateAction<DemoState>>; notify: (message: string) => void }) {
  const [showDispatch, setShowDispatch] = useState(false);
  const capacities = Object.fromEntries(capacityUnits.map((unit) => [unit.id, unit.id === "northline" ? unit.baseAvailable + demo.publishedUnits : unit.baseAvailable]));
  const total = Object.values(demo.allocations).reduce((sum, value) => sum + value, 0);
  const needed = 8;

  function changeAllocation(id: string, delta: number) {
    const current = demo.allocations[id] || 0;
    const max = capacities[id];
    const next = delta > 0 ? Math.min(current + 1, max, current + Math.max(0, needed - total)) : Math.max(0, current - 1);
    setDemo((state) => ({ ...state, allocations: { ...state.allocations, [id]: next } }));
  }

  return (
    <section className="exchange-section light-section" id="exchange">
      <div className="section-intro exchange-intro">
        <div><div className="section-kicker">03 · Capacity Exchange</div><h2>Clear verified demand against verified truck-hours.</h2></div>
        <div><p>Capacity Units combine equipment, assigned drivers, employer verification, SWD access and expiring first-party availability. Public fleet footprints remain discovery context only.</p><div className="truth-row"><Tag tone="simulated">Simulated marketplace</Tag><span>No binding tender · fictional rates and facilities</span></div></div>
      </div>

      <div className="exchange-console">
        <div className="load-brief">
          <div className="load-brief-head"><div><Tag tone="orange">Verified demand</Tag><span>LD-0048 · Demo</span></div></div>
          <h3>40 truckable water loads</h3>
          <p>Actual hauling request after infrastructure and route constraints.</p>
          <div className="load-route"><span><small>Pickup</small><b>Watford City area</b></span><i><em /></i><span><small>Destination</small><b>Prairie Bend SWD</b></span></div>
          <dl><div><dt>Start</dt><dd>Tomorrow · 06:00</dd></div><div><dt>Shift</dt><dd>12 hours</dd></div><div><dt>Equipment</dt><dd>130-bbl vacuum tanker</dd></div><div><dt>Qualifications</dt><dd>Class A · X · employer verified</dd></div><div><dt>Demand source</dt><dd>Operator request · simulated</dd></div><div><dt>SWD access</dt><dd>Route + site compatible</dd></div></dl>
          <div className="load-demand-proof"><span><small>Total water</small><b>20.0k bbl/d</b></span><i>−</i><span><small>Non-truck movement</small><b>14.1k bbl/d</b></span><i>→</i><span><small>Verified request</small><b>40 loads</b></span></div>
          <div className="load-brief-note"><span>!</span><p>Prairie Bend SWD and all operating records shown are fictional demo data.</p></div>
        </div>

        <div className="capacity-results">
          <div className="results-head"><div><small>Compatible capacity</small><h3>3 carriers matched</h3></div><button onClick={() => setDemo((state) => ({ ...state, allocations: { northline: 0, prairie: 0, frontier: 0 } }))}>Reset selection</button></div>
          <div className="carrier-results">
            {capacityUnits.map((unit) => {
              const available = capacities[unit.id];
              const selected = demo.allocations[unit.id] || 0;
              return (
                <article className={`carrier-result ${selected ? "selected" : ""}`} key={unit.id}>
                  <div className="carrier-score"><strong>{unit.score}</strong><small>fit</small></div>
                  <div className="carrier-result-copy"><Tag tone="lime">{unit.grade} · verified operational</Tag><h4>{unit.name}</h4><p>{unit.equipment} · {unit.location} · {unit.distance} mi</p><div><span>{unit.driverState}</span><span>{unit.rate} demo clearing rate</span></div><div className="capacity-unit-meta"><span>{unit.operatingRadius} mi radius</span><span>SWD: {unit.swdAccess.join(" / ")}</span><span>FMCSA footprint {unit.publicFleetFootprint} · discovery only</span></div></div>
                  <div className="availability"><small>Verified available</small><b>{available} trucks</b><span>{unit.availableWindow}</span><em>{unit.availabilitySource} · {unit.verifiedAt}<br />Expires {unit.expiresAt}</em>{unit.id === "northline" && demo.publishedUnits > 0 && <Tag tone="lime">+{demo.publishedUnits} from Workforce</Tag>}</div>
                  <div className="stepper" aria-label={`Select ${unit.name} trucks`}><button onClick={() => changeAllocation(unit.id, -1)} disabled={selected === 0}>−</button><strong>{selected}</strong><button onClick={() => changeAllocation(unit.id, 1)} disabled={selected >= available || total >= needed}>+</button></div>
                </article>
              );
            })}
          </div>
        </div>

        <div className={`assembly-bar ${total === needed ? "complete" : ""}`}>
          <div className="assembly-progress"><div><span>Capacity assembled</span><b>{total} / {needed} trucks</b></div><MiniBar value={(total / needed) * 100} tone="lime" /></div>
          <div className="assembly-breakdown">{capacityUnits.map((unit) => <span key={unit.id}>{unit.name.split(" ")[0]} <b>{demo.allocations[unit.id] || 0}</b></span>)}</div>
          <button className="button button-dark" disabled={total !== needed} onClick={() => { setShowDispatch(true); notify("Eight-truck capacity plan assembled."); }}>{total === needed ? "Preview dispatch handoff ↗" : `${needed - total} more trucks needed`}</button>
        </div>
      </div>
      <div className="exchange-provenance"><DataClassLegend /><p><b>Inventory rule:</b> only Grade A, carrier-submitted availability with a verification time and expiry can be assembled. FMCSA power units, permits, websites and job postings never become marketplace supply.</p></div>
      {showDispatch && <DispatchModal allocations={demo.allocations} total={total} onClose={() => setShowDispatch(false)} />}
    </section>
  );
}

function EconomicsSection() {
  return (
    <section className="economics-section light-section">
      <div className="section-kicker">Validation-gated business model</div>
      <div className="economics-heading"><h2>Revenue grows closer to the movement of transportation.</h2><p>The evidence-adjusted model keeps ambition honest: launch each phase only when the preceding network has proven its value.</p></div>
      <div className="economics-grid">
        <article><span>01</span><Tag tone="orange">Placement</Tag><h3>Qualified drivers</h3><strong>$2.5k–$3.5k</strong><small>Proposed retained-driver fee range</small><p>Milestone-aligned around hire, 30-day and 90-day retention.</p><div className="gate"><b>Model gate</b><span>~30 retained placements / year</span></div></article>
        <article><span>02</span><Tag tone="cyan">Subscription</Tag><h3>Radar intelligence</h3><strong>$199–$699+</strong><small>Proposed monthly pricing tiers</small><p>Use internally first; sell only after commercially useful signal quality is proven.</p><div className="gate"><b>Model gate</b><span>~36 paid subscribers</span></div></article>
        <article><span>03</span><Tag tone="lime">Transaction</Tag><h3>Capacity network</h3><strong>MIN(D,C)</strong><small>Executed loads = verified demand ∩ verified capacity</small><p>GMV follows actual executed loads and the clearing rate—not gross water volume or public fleet counts.</p><div className="gate"><b>Activation gate</b><span>Verified requests + expiring truck-hours</span></div></article>
      </div>
      <p className="model-disclaimer"><Tag tone="modeled">Modeled</Tag> Gates are evidence-adjusted break-even scenarios from the supplied backtest, not forecasts or market promises.</p>
    </section>
  );
}

function PartnershipSection() {
  return (
    <section className="partnership-section" id="partnership">
      <div className="partnership-copy">
        <div className="section-kicker">A 30–60 day truth-building pilot</div>
        <h2>We create the intelligence. Operators unlock the truth.</h2>
        <p>BOL can map the market and structure the evidence. A trusted operating partner turns that discovery layer into verified reality through twenty warm calls and a five-to-ten carrier pilot.</p>
        <a className="button button-primary" href="mailto:partnerships@bol-demo.com">Explore partnership <span>↗</span></a>
      </div>
      <div className="partnership-grid">
        <article className="partner-card partner-card-bol"><span className="partner-number">01</span><Tag tone="orange">BOL brings</Tag><h3>The intelligence layer</h3><ul><li>100-carrier discovery database</li><li>FMCSA, DEQ + job-signal enrichment</li><li>Pipeline and SWD constraint analysis</li><li>Prioritized 20–30 call list</li><li>Shared verification data design</li></ul></article>
        <article className="partner-card partner-card-ops"><span className="partner-number">02</span><Tag tone="lime">Partner brings</Tag><h3>The operating truth</h3><ul><li>Twenty warm industry calls</li><li>Five-to-ten carrier pilot</li><li>Dispatch and rate context</li><li>Interpretation of ambiguous answers</li><li>Exception and relationship judgment</li></ul></article>
        <div className="partnership-join"><span>BOL</span><i>+</i><span>OPS</span><b>Verified network</b></div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <div className="footer-cta"><div><Tag tone="orange">Bakken Oil Logistics</Tag><h2>Build the operating network for the Bakken.</h2></div><a className="button button-primary" href="#workforce">Launch product demo ↗</a></div>
      <div className="footer-bottom"><a className="brand-lockup" href="#top"><span className="brand-mark"><i /><i /><i /></span><span><b>BOL</b><small>Bakken Oil Logistics</small></span></a><p>Concept prototype · Synthetic operational data · Historical figures labeled by source · © 2026</p><nav>{navItems.map(([label, href]) => <a key={href} href={href}>{label}</a>)}</nav></div>
    </footer>
  );
}

export default function BolExperience() {
  const [demo, setDemo] = useState<DemoState>(initialDemoState);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let savedState: DemoState | null = null;
    try {
      const saved = localStorage.getItem("bol:poc:v3");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isPersistedDemoState(parsed)) savedState = parsed;
        else localStorage.removeItem("bol:poc:v3");
      }
    } catch {
      try { localStorage.removeItem("bol:poc:v3"); } catch { /* Storage may be unavailable. */ }
    }
    const timer = window.setTimeout(() => {
      if (savedState) setDemo(savedState);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("bol:poc:v3", JSON.stringify(demo));
    } catch {
      // The demo remains usable when storage is unavailable or full.
    }
  }, [demo, hydrated]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function notify(message: string) {
    setToast(message);
  }

  function resetDemo() {
    setDemo(initialDemoState);
    try { localStorage.removeItem("bol:poc:v3"); } catch { /* Storage may be unavailable. */ }
    notify("Demo returned to its original scenario.");
  }

  return (
    <main>
      <a className="skip-link" href="#workforce">Skip to product demo</a>
      <Hero />
      <PlatformOverview />
      <MarketEvidence />
      <WorkforceDemo demo={demo} setDemo={setDemo} notify={notify} />
      <RadarSection demo={demo} />
      <ExchangeSection demo={demo} setDemo={setDemo} notify={notify} />
      <EconomicsSection />
      <PartnershipSection />
      <Footer />
      <button className="reset-demo" onClick={resetDemo}>Reset demo</button>
      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </main>
  );
}
