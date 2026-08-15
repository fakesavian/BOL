"use client";

import { useEffect, useState } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const OVERRIDE_KEY = "bol:motion";

/**
 * Whether animation may run. Respects `prefers-reduced-motion` by default.
 *
 * `?motion=full` overrides it and is remembered, so a reviewer whose machine
 * has reduced motion enabled system-wide can evaluate the animated build
 * without toggling an OS accessibility setting on every visit. `?motion=system`
 * clears the override again.
 */
export function readMotionOverride(): boolean | null {
  if (typeof window === "undefined") return null;
  const requested = new URLSearchParams(window.location.search).get("motion");
  try {
    if (requested === "full") {
      window.localStorage.setItem(OVERRIDE_KEY, "full");
      return true;
    }
    if (requested === "system") {
      window.localStorage.removeItem(OVERRIDE_KEY);
      return null;
    }
    return window.localStorage.getItem(OVERRIDE_KEY) === "full" ? true : null;
  } catch {
    // Private browsing can refuse storage; the URL parameter still works.
    return requested === "full" ? true : null;
  }
}

/**
 * Starts false so server and first client paint agree, then settles after
 * mount. Callers must render usable, visible content in the false state —
 * animation is an enhancement layered on top, never the thing that reveals it.
 */
export function useMotionAllowed() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const override = readMotionOverride();
    if (override) document.documentElement.dataset.motion = "full";

    const query = window.matchMedia(REDUCED_MOTION);
    const sync = () => setAllowed(override === true || !query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  return allowed;
}
