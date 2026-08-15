"use client";

import { useEffect, useMemo, useState } from "react";
import { useMotionAllowed } from "./motion";

/**
 * Marks an element once it has scrolled into view.
 *
 * The armed state is applied by JavaScript, never by the stylesheet, so an
 * element is visible by default: if this never runs — no JS, an error, a
 * browser without IntersectionObserver — the content is simply already there.
 * Nothing is hidden by a rule that only an observer can undo.
 */
function useInView(enabled: boolean) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!node || !enabled || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, enabled]);

  return { setNode, seen };
}

/**
 * Slides a card into position as it enters the viewport. `index` staggers
 * siblings so a row arrives in sequence rather than all at once.
 */
export function Reveal({
  children,
  index = 0,
  as: Tag = "div",
  className = "",
}: {
  children: React.ReactNode;
  index?: number;
  as?: "div" | "article" | "section" | "li";
  className?: string;
}) {
  const motion = useMotionAllowed();
  const { setNode, seen } = useInView(motion);
  const armed = motion && !seen;

  return (
    <Tag
      ref={setNode}
      className={`${className} reveal${armed ? " reveal-armed" : ""}`.trim()}
      style={armed ? ({ "--reveal-delay": `${Math.min(index, 6) * 70}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}

/** Splits "416.7M" / "$2.5k" / "17,146" into prefix, number and suffix. */
function parseValue(value: string) {
  const match = /^([^\d]*)([\d][\d,]*(?:\.\d+)?)(.*)$/.exec(value.trim());
  if (!match) return null;
  const [, prefix, digits, suffix] = match;
  const numeric = Number(digits.replace(/,/g, ""));
  if (!Number.isFinite(numeric)) return null;
  return {
    prefix,
    suffix,
    numeric,
    decimals: digits.includes(".") ? digits.split(".")[1].length : 0,
    grouped: digits.includes(","),
  };
}

function format(value: number, decimals: number, grouped: boolean) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: grouped,
  });
}

/**
 * Counts a figure up into its value when it scrolls into view. Renders the
 * final string on the server and whenever motion is off, so the number is
 * correct before, during and after any animation.
 */
export function Ticker({ value, className }: { value: string; className?: string }) {
  const motion = useMotionAllowed();
  const { setNode, seen } = useInView(motion);
  const parsed = useMemo(() => parseValue(value), [value]);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!parsed || !seen || !motion) return;

    const duration = 1100;
    let frame = 0;
    let start: number | null = null;

    function step(now: number) {
      if (!parsed) return;
      if (start === null) start = now;
      const progress = Math.min(1, (now - start) / duration);
      // Ease-out cubic: quick arrival, settled landing.
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(`${parsed.prefix}${format(parsed.numeric * eased, parsed.decimals, parsed.grouped)}${parsed.suffix}`);
      if (progress < 1) frame = requestAnimationFrame(step);
    }

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [seen, motion, parsed]);

  // Ranges and other unparseable values are shown exactly as written.
  if (!parsed) return <span className={className}>{value}</span>;

  return (
    <span ref={setNode} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {motion && !seen ? `${parsed.prefix}${format(0, parsed.decimals, parsed.grouped)}${parsed.suffix}` : display}
    </span>
  );
}
