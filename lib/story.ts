import { featuredTruck, homeCarrier, strandedEconomics } from "./bol-data.ts";
import { pressureZones, radarWeeks } from "./radar-data.ts";

/**
 * The cinematic sequence and the Radar product read the same numbers. Every
 * quantity a visitor sees in a scene is derived here from the Watford City
 * corridor at the selected week, so the story can never drift away from the
 * model the product demo defends.
 */
const STORY_WEEK = 2;

const watford = pressureZones.find((zone) => zone.id === "watford");
if (!watford) throw new Error("story: the Watford City corridor is required by the cinematic sequence");

export const storyZone = watford;
export const storyWeek = radarWeeks[STORY_WEEK];
export const storyMetrics = watford.metricsByWeek[STORY_WEEK];

/** Pinned locale keeps server and client markup identical. */
function bbl(value: number) {
  return value.toLocaleString("en-US");
}

/** A 130-bbl vacuum tanker; the load-equivalent used across Radar and Exchange. */
export const BARRELS_PER_LOAD = 128;

export const truckableLoads = Math.round(storyMetrics.estimatedTruckableWater / BARRELS_PER_LOAD);

/** Trucks that are mechanically ready but have no qualified driver assigned. */
export const CONSTRAINED_UNITS = 3;
export const STAFFED_UNITS = homeCarrier.fleetSize - CONSTRAINED_UNITS;

export type SceneTone = "field" | "pipe" | "pressure" | "verified";

export type SceneRow = {
  op?: string;
  label: string;
  value: string;
  note?: string;
  tone?: "subtract" | "result" | "capacity" | "gap";
};

export type Scene = {
  id: string;
  index: string;
  label: string;
  /** Environmental typography. Used sparingly — not every scene carries one. */
  word?: string;
  headline: string;
  copy?: string;
  plate: string;
  plateAlt: string;
  tone: SceneTone;
  figure?: { value: string; unit: string; caption: string };
  rows?: SceneRow[];
  status?: Array<{ label: string; value: string; alert?: boolean }>;
  /** Rendered as a small engineering-style stamp on the scene. */
  stamp?: string;
};

export type Sequence = {
  id: string;
  /**
   * Index into the Workforce / Radar / Exchange rail. An interstitial belongs
   * to the phase it sets up, so the rail stays lit across it rather than
   * blinking out for the several screens a sequence occupies.
   */
  phase: 0 | 1 | 2;
  scenes: Scene[];
};

const MODELED = `Modeled · ${storyZone.name} · ${storyWeek.label}`;

/** Field → infrastructure filter → truckable water → the constrained truck. */
export const fieldSequence: Sequence = {
  id: "field",
  phase: 0,
  scenes: [
    {
      id: "produce",
      index: "01",
      label: "The field",
      word: "PRODUCE",
      headline: "Every barrel creates a logistics decision.",
      copy: "Oil production also produces water. It has to be gathered, piped, or moved by truck — and something has to decide which.",
      plate: "/media/scene-field.webp",
      plateAlt: "A producing Bakken well pad with tank batteries at blue hour in winter",
      tone: "field",
      stamp: MODELED,
      figure: {
        value: bbl(storyMetrics.totalProducedWater),
        unit: "bbl / day produced water",
        caption: "Total volume reaching the surface across the corridor",
      },
    },
    {
      id: "filter",
      index: "02",
      label: "Infrastructure filter",
      word: "FILTER",
      headline: "Production is not trucking demand.",
      copy: "Gathering pipelines and non-truck disposal take the volume they can reach. Infrastructure decides what is left to move by truck.",
      plate: "/media/scene-infrastructure.webp",
      plateAlt: "A water gathering pipeline and pump station cutting across snow-covered prairie",
      tone: "pipe",
      stamp: MODELED,
      rows: [
        { label: "Produced water", value: bbl(storyMetrics.totalProducedWater), note: "B · public + model" },
        { op: "−", label: "Pipeline / gathering capture", value: bbl(storyMetrics.estimatedPipelineCapture), note: "B · infrastructure records", tone: "subtract" },
        { op: "−", label: "Other non-truck disposal", value: bbl(storyMetrics.estimatedNonTruckDisposal), note: "C · inferred movement", tone: "subtract" },
      ],
    },
    {
      id: "stranded",
      index: "03",
      label: "Truck-constrained water",
      word: "STRANDED",
      headline: "This is what infrastructure could not absorb.",
      copy: "What remains is the only volume that has to move on a truck — and verified capacity does not currently cover it.",
      plate: "/media/scene-field.webp",
      plateAlt: "The same Bakken well pad, now marked as truck-constrained",
      tone: "pressure",
      stamp: MODELED,
      figure: {
        value: bbl(storyMetrics.estimatedTruckableWater),
        unit: "bbl / day estimated truckable water",
        caption: `About ${truckableLoads} load-equivalents at ${BARRELS_PER_LOAD} bbl per tanker`,
      },
      rows: [
        { op: "=", label: "Estimated truckable water", value: bbl(storyMetrics.estimatedTruckableWater), note: "Modeled remainder", tone: "result" },
        { label: "Verified available capacity", value: bbl(storyMetrics.verifiedTruckCapacity), note: `A · carrier dispatch · ${storyMetrics.verifiedLoadsPerDay} loads/day`, tone: "capacity" },
        { op: "→", label: "Uncovered demand", value: `${bbl(storyMetrics.capacityGap)}`, note: `+${storyMetrics.capacityGapPercent}% above verified capacity`, tone: "gap" },
      ],
    },
    {
      id: "constrained",
      index: "04",
      label: "The truck",
      headline: "Revenue-ready equipment. No qualified driver.",
      copy: "The asset exists. It is inspected, insured and mechanically ready. It cannot bill a dollar until someone qualified is in the seat.",
      plate: "/media/scene-truck-idle.webp",
      plateAlt: "A parked produced-water vacuum tanker with its lights off at dusk",
      tone: "pressure",
      stamp: `${homeCarrier.name} · demo carrier`,
      status: [
        { label: "Trucks mechanically ready", value: String(CONSTRAINED_UNITS) },
        { label: "Qualified drivers assigned", value: "0", alert: true },
        { label: "Operating status", value: "Workforce constrained", alert: true },
      ],
    },
  ],
};

/** The activation moment: a driver turns equipment into operating capacity. */
export const activateSequence: Sequence = {
  id: "activate",
  phase: 1,
  scenes: [
    {
      id: "activate",
      index: "05",
      label: "Truck activation",
      word: "ACTIVATE",
      headline: "A qualified driver turns equipment into operating capacity.",
      copy: "Qualification, employer verification and an assignment to a specific unit are what convert a parked asset into something the network can count.",
      plate: "/media/scene-truck-active.webp",
      plateAlt: "A produced-water vacuum tanker pulling onto a lease road with headlights lit",
      tone: "verified",
      stamp: `${featuredTruck.id} · ${featuredTruck.equipment}`,
      status: [
        { label: "Capacity Unit", value: featuredTruck.id },
        { label: "Qualified driver", value: "Assigned" },
        { label: "Employer verification", value: "Complete" },
      ],
    },
    {
      id: "intelligence",
      index: "06",
      label: "Network intelligence",
      word: "SEE",
      headline: "Operating capacity becomes network intelligence.",
      copy: "Every verified unit sharpens the denominator. Radar can only measure pressure against capacity somebody has actually confirmed.",
      plate: "/media/scene-network.webp",
      plateAlt: "A high aerial view of Bakken roads, pads and pipelines at blue hour",
      tone: "verified",
      stamp: "Staffed is not the same as available",
    },
  ],
};

/** Radar locates the pressure, which becomes a verified request for Exchange. */
export const matchSequence: Sequence = {
  id: "match",
  phase: 2,
  scenes: [
    {
      id: "pressure",
      index: "07",
      label: "Radar finds pressure",
      headline: `${storyZone.name}`,
      copy: storyZone.insight,
      plate: "/media/scene-infrastructure.webp",
      plateAlt: "The Watford City corridor seen from the air",
      tone: "pressure",
      stamp: MODELED,
      status: [
        { label: "Truck pressure", value: `${storyMetrics.pressureScore} / 100`, alert: true },
        { label: "Confidence", value: `${storyMetrics.confidenceScore} / 100` },
        { label: "Uncovered demand", value: `${bbl(storyMetrics.capacityGap)} bbl/d`, alert: true },
      ],
    },
    {
      id: "request",
      index: "08",
      label: "Verified demand",
      word: "MATCH",
      headline: "A request the network can actually price.",
      copy: "Pipeline coverage removed, an SWD path identified, truck movement required. Only now does it become something a carrier can be matched against.",
      plate: "/media/scene-truck-active.webp",
      plateAlt: "A vacuum tanker on a Bakken lease road at blue hour",
      tone: "pressure",
      stamp: "LD-0048 · simulated operator request",
      figure: {
        value: "40",
        unit: "verified truckable loads",
        caption: "Produced water · SWD path identified · truck movement required",
      },
    },
  ],
};

/** Assembled capacity moves the water and closes the loop. */
export const deploySequence: Sequence = {
  id: "deploy",
  phase: 2,
  scenes: [
    {
      id: "transport",
      index: "09",
      label: "Transport",
      word: "DEPLOY",
      headline: "Capacity assembled across carriers moves as one plan.",
      copy: "No single carrier had eight trucks free tomorrow morning. Three of them together did.",
      plate: "/media/bol-bakken-hero-poster.webp",
      plateAlt: "Three produced-water tankers travelling a Bakken road at blue hour",
      tone: "verified",
      stamp: "Simulated dispatch plan · no binding tender",
    },
    {
      id: "disposal",
      index: "10",
      label: "Disposal",
      headline: "The water reaches the disposal well.",
      copy: "Field → infrastructure → truckable water → qualified capacity → transport → SWD. One completed movement.",
      plate: "/media/scene-disposal.webp",
      plateAlt: "A vacuum tanker connected to the offload manifold at a saltwater disposal facility",
      tone: "verified",
      stamp: "Prairie Bend SWD · fictional demo facility",
    },
    {
      id: "network",
      index: "11",
      label: "The network",
      word: "NETWORK",
      headline: "Every verified movement makes the network smarter.",
      copy: "Drivers, carriers, equipment, infrastructure, loads, rates, capacity, locations and availability — each executed load returns evidence the next match is built on.",
      plate: "/media/scene-network.webp",
      plateAlt: "A wide aerial view of the Bakken operating network at blue hour",
      tone: "verified",
      stamp: `${strandedEconomics.daysPerWeek}-day operating week · modeled example`,
    },
  ],
};

export const sequences = [fieldSequence, activateSequence, matchSequence, deploySequence];

/**
 * Maps the pinned container's position to a scene index and the progress
 * through that scene. Extracted from the component so the boundary and
 * clamping behaviour is checkable without a browser.
 *
 * `rectTop` is the container's viewport-relative top, so it is positive before
 * the sequence is reached and negative while it is pinned. Progress is derived
 * from position rather than accumulated from scroll deltas, which is what makes
 * the sequence reversible.
 */
export function sceneAt(rectTop: number, rectHeight: number, stageHeight: number, sceneCount: number) {
  const travel = rectHeight - stageHeight;
  const progress = travel <= 0 ? 0 : Math.min(1, Math.max(0, -rectTop / travel));
  const position = progress * sceneCount;
  const index = Math.min(sceneCount - 1, Math.floor(position));
  return { progress, index, sceneProgress: Math.min(1, position - index) };
}
