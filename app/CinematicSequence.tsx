"use client";

import { useEffect, useRef, useState } from "react";
import { sceneAt, type Scene, type Sequence } from "../lib/story";

/**
 * When the scenes are stacked rather than pinned. Must stay in step with the
 * matching `@media` block in globals.css: below 820px the two-column stage
 * cannot fit a 100vh frame, and reduced motion opts out by request.
 */
const STATIC_SEQUENCE = "(prefers-reduced-motion: reduce), (max-width: 820px)";

/** Narrow screens stack regardless of motion preference — the stage cannot fit. */
const TOO_NARROW = "(max-width: 820px)";

/**
 * `?motion=full` previews the pinned sequence on a machine that has reduced
 * motion enabled system-wide, so the cinematic layer can be reviewed without
 * changing an OS accessibility setting. It never overrides the width fallback,
 * and it is opt-in per URL — the default still respects the preference.
 */
function prefersForcedMotion() {
  return new URLSearchParams(window.location.search).get("motion") === "full";
}

/**
 * Scroll-controlled scene progression.
 *
 * The markup is identical in both modes: a tall container with a
 * `position: sticky` stage inside it. CSS un-pins the stage and stacks the
 * scenes whenever STATIC_SEQUENCE matches, and this hook simply does not run,
 * so there is no hydration flash and no second code path to keep correct.
 *
 * Progress is measured from the container's rect every frame rather than
 * accumulated from scroll deltas, which is what makes the sequence reversible:
 * scrolling back up replays it exactly.
 */
function useSceneProgress(
  containerRef: React.RefObject<HTMLElement | null>,
  stageRef: React.RefObject<HTMLElement | null>,
  sceneCount: number,
) {
  const [active, setActive] = useState(0);
  const [stacked, setStacked] = useState(false);

  useEffect(() => {
    const forced = prefersForcedMotion();
    if (forced) document.documentElement.dataset.motion = "full";
    const query = window.matchMedia(forced ? TOO_NARROW : STATIC_SEQUENCE);
    const sync = () => setStacked(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const stage = stageRef.current;
    if (!container || !stage || stacked) return;

    let frame = 0;
    let lastScene = -1;

    function measure() {
      frame = 0;
      if (!container || !stage) return;
      const rect = container.getBoundingClientRect();
      // Measure the pinned stage rather than window.innerHeight: on mobile the
      // two disagree as the browser chrome hides, which would drift the scene
      // boundaries away from where the CSS actually put them.
      const { progress, index, sceneProgress } = sceneAt(rect.top, rect.height, stage.offsetHeight, sceneCount);

      container.style.setProperty("--progress", progress.toFixed(4));
      container.style.setProperty("--scene-progress", sceneProgress.toFixed(4));

      if (index !== lastScene) {
        lastScene = index;
        setActive(index);
      }
    }

    function schedule() {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    }

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [containerRef, stageRef, sceneCount, stacked]);

  return { active, stacked };
}

function SceneReadout({ scene }: { scene: Scene }) {
  if (!scene.figure && !scene.rows && !scene.status) return null;

  return (
    <div className="cine-readout">
      {scene.figure && (
        <div className="cine-figure">
          <strong>{scene.figure.value}</strong>
          <span>{scene.figure.unit}</span>
          <small>{scene.figure.caption}</small>
        </div>
      )}

      {scene.rows && (
        <dl className="cine-ledger">
          {scene.rows.map((row) => (
            <div className={`cine-row${row.tone ? ` cine-row-${row.tone}` : ""}`} key={row.label}>
              <i aria-hidden="true">{row.op ?? ""}</i>
              <dt>
                {row.label}
                {row.note && <small>{row.note}</small>}
              </dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {scene.status && (
        <dl className="cine-status">
          {scene.status.map((item) => (
            <div className={item.alert ? "alert" : ""} key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export default function CinematicSequence({ sequence }: { sequence: Sequence }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { active, stacked } = useSceneProgress(containerRef, stageRef, sequence.scenes.length);

  return (
    <div
      className="cinematic"
      id={`sequence-${sequence.id}`}
      ref={containerRef}
      data-sequence={sequence.id}
      data-scene={active}
      style={{ "--scenes": sequence.scenes.length } as React.CSSProperties}
    >
      <div className="cinematic-stage" ref={stageRef}>
        {sequence.scenes.map((scene, index) => (
          <article
            className={`cine-scene tone-${scene.tone}${index === active ? " is-active" : ""}`}
            data-index={index}
            key={scene.id}
            aria-hidden={stacked ? undefined : index !== active}
          >
            <div className="cine-plate">
              {/* Plates are pre-sized and compressed for this fixed full-bleed layer. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={scene.plate}
                alt={scene.plateAlt}
                width="1760"
                height="983"
                loading={sequence.id === "field" && index === 0 ? "eager" : "lazy"}
                decoding="async"
              />
            </div>

            <div className="cine-body">
              <div className="cine-copy">
                <span className="cine-index">
                  <b>{scene.index}</b>
                  <i aria-hidden="true" />
                  {scene.label}
                </span>
                <h2>{scene.headline}</h2>
                {scene.copy && <p>{scene.copy}</p>}
              </div>
              <SceneReadout scene={scene} />
            </div>

            {scene.word && (
              <span className="cine-word" aria-hidden="true">
                {scene.word}
              </span>
            )}
            {scene.stamp && <span className="cine-stamp">{scene.stamp}</span>}
          </article>
        ))}

        <div className="cine-rail" aria-hidden="true">
          {sequence.scenes.map((scene, index) => (
            <span key={scene.id} className={index === active ? "active" : index < active ? "done" : ""}>
              <b>{scene.index}</b>
              <i />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
