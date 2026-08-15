"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl, { type Map as MapLibreMap } from "maplibre-gl";
import type { Feature, FeatureCollection, Point } from "geojson";
import { pipelineSegments, pressureZones, radarWeeks, swdFacilities, type Coordinate } from "../lib/radar-data";
import { mapStyle } from "./map-style";

const STORY_WEEK = 2;

const cities: Array<{ name: string; coordinates: Coordinate }> = [
  { name: "Williston", coordinates: [-103.6179, 48.147] },
  { name: "Watford City", coordinates: [-103.2833, 47.8022] },
  { name: "Stanley", coordinates: [-102.9374, 48.3172] },
];

function fc(features: Feature[]): FeatureCollection {
  return { type: "FeatureCollection", features };
}

function point(coordinates: Coordinate, properties: Record<string, unknown>): Feature<Point> {
  return { type: "Feature", geometry: { type: "Point", coordinates }, properties };
}

/**
 * A non-interactive preview of the Radar instrument for the hero. Same basemap,
 * same coordinates, same pressure model — a real map rather than decorative
 * lines, but with no controls, handlers or popups to compete with the hero copy.
 *
 * Creation is deferred until the browser is idle so a second WebGL context
 * never delays the hero's own paint.
 */
export default function HeroMap() {
  const nodeRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node || mapRef.current) return;

    let cancelled = false;
    let handle = 0;

    function create() {
      if (cancelled || !node || mapRef.current) return;
      const map = new maplibregl.Map({
        container: node,
        style: mapStyle,
        center: [-103.36, 47.94],
        zoom: 8.1,
        minZoom: 8.1,
        maxZoom: 8.1,
        interactive: false,
        attributionControl: false,
        dragRotate: false,
      });
      mapRef.current = map;

      map.on("load", () => {
        if (cancelled) return;

        map.addSource("hero-pipelines", {
          type: "geojson",
          data: fc(pipelineSegments.filter((segment) => segment.status === "active").map((segment) => ({
            type: "Feature" as const,
            geometry: { type: "LineString" as const, coordinates: segment.path },
            properties: {},
          }))),
        });
        map.addLayer({ id: "hero-pipe-glow", type: "line", source: "hero-pipelines", paint: { "line-color": "#35aaff", "line-width": 6, "line-opacity": 0.2, "line-blur": 4 } });
        map.addLayer({ id: "hero-pipe", type: "line", source: "hero-pipelines", layout: { "line-cap": "round" }, paint: { "line-color": "#4fb8ff", "line-width": 1.8, "line-opacity": 0.9 } });

        map.addSource("hero-swd", { type: "geojson", data: fc(swdFacilities.map((facility) => point(facility.location, {}))) });
        map.addLayer({ id: "hero-swd", type: "circle", source: "hero-swd", paint: { "circle-radius": 3, "circle-color": "#cfe0e6", "circle-opacity": 0.7 } });

        map.addSource("hero-pressure", {
          type: "geojson",
          data: fc(pressureZones.map((zone) => point(zone.location, { score: zone.metricsByWeek[STORY_WEEK].pressureScore }))),
        });
        map.addLayer({
          id: "hero-pressure-heat",
          type: "heatmap",
          source: "hero-pressure",
          paint: {
            "heatmap-weight": ["interpolate", ["linear"], ["get", "score"], 40, 0.2, 100, 1],
            "heatmap-radius": 92,
            "heatmap-opacity": 0.7,
            "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(255,71,34,0)", 0.3, "rgba(255,112,31,0.22)", 0.65, "rgba(255,77,30,0.5)", 1, "rgba(214,38,16,0.72)"],
          },
        });
        map.addLayer({ id: "hero-pressure-dot", type: "circle", source: "hero-pressure", paint: { "circle-radius": ["interpolate", ["linear"], ["get", "score"], 40, 4, 100, 8], "circle-color": "rgba(255,90,44,.75)", "circle-stroke-color": "#ff7a4a", "circle-stroke-width": 1.5 } });

        map.addSource("hero-cities", { type: "geojson", data: fc(cities.map((city) => point(city.coordinates, { name: city.name }))) });
        map.addLayer({ id: "hero-city-dot", type: "circle", source: "hero-cities", paint: { "circle-radius": 3, "circle-color": "#ffffff", "circle-stroke-color": "rgba(4,16,24,.9)", "circle-stroke-width": 1.5 } });
        map.addLayer({
          id: "hero-city-label",
          type: "symbol",
          source: "hero-cities",
          layout: { "text-field": ["get", "name"], "text-size": 13, "text-offset": [0, 1.1], "text-anchor": "top", "text-font": ["Noto Sans Bold"], "text-allow-overlap": true },
          paint: { "text-color": "#eef5f7", "text-halo-color": "rgba(4,16,24,.95)", "text-halo-width": 1.6 },
        });

        setReady(true);
      });
    }

    // requestIdleCallback is missing from older Safari; fall back to a timer.
    type IdleWindow = Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const idleWindow = window as IdleWindow;
    const usedIdle = typeof idleWindow.requestIdleCallback === "function";
    handle = usedIdle ? idleWindow.requestIdleCallback!(create, { timeout: 1800 }) : window.setTimeout(create, 600);

    return () => {
      cancelled = true;
      if (usedIdle) idleWindow.cancelIdleCallback?.(handle);
      else window.clearTimeout(handle);
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  const watford = pressureZones.find((zone) => zone.id === "watford");
  const metrics = watford?.metricsByWeek[STORY_WEEK];

  return (
    <div className={`hero-map ${ready ? "is-ready" : ""}`}>
      <div ref={nodeRef} className="hero-map-canvas" aria-label="Preview of the Bakken Radar pressure map" />
      <div className="hero-map-frame" aria-hidden="true" />

      <div className="hero-map-head">
        <span className="hero-map-badge"><i />Bakken Radar</span>
        <span className="hero-map-week">{radarWeeks[STORY_WEEK].dateRange}</span>
      </div>

      {metrics && watford && (
        <div className="hero-map-callout">
          <span className="hero-callout-label">Highest truck pressure</span>
          <b>{watford.name}</b>
          <div className="hero-callout-scores">
            <span><small>Pressure</small><strong>{metrics.pressureScore}</strong></span>
            <span><small>Confidence</small><strong>{metrics.confidenceScore}</strong></span>
          </div>
        </div>
      )}

      <div className="hero-map-legend" aria-hidden="true">
        <span><i className="dot-pressure" />Truck pressure</span>
        <span><i className="dot-pipe" />Gathering pipeline</span>
        <span><i className="dot-swd" />Disposal</span>
      </div>
    </div>
  );
}
