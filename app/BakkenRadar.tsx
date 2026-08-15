"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";
import type { Feature, FeatureCollection, Point } from "geojson";
import { homeCarrier } from "../lib/bol-data";
import {
  carrierCapacities,
  pipelineSegments,
  pressureZones,
  producedWaterSources,
  radarLocations,
  radarWeeks,
  swdFacilities,
  type Coordinate,
} from "../lib/radar-data";

type RadarLayer = "production" | "pipelines" | "swd" | "capacity" | "pressure";

const layerDefinitions: Array<{ id: RadarLayer; label: string; detail: string }> = [
  { id: "production", label: "Produced Water", detail: "Volumes by source" },
  { id: "pipelines", label: "Water Pipelines", detail: "Active / planned gathering" },
  { id: "swd", label: "SWD Access", detail: "Disposal infrastructure" },
  { id: "capacity", label: "Verified Capacity", detail: "First-party availability" },
  { id: "pressure", label: "Truck-Constrained Water", detail: "Demand exceeding capacity" },
];

const mapStyle: maplibregl.StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    "dark-basemap": {
      type: "raster",
      tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
      tileSize: 256,
      attribution: "Imagery © Esri and contributors",
    },
  },
  layers: [{ id: "dark-basemap", type: "raster", source: "dark-basemap", paint: { "raster-opacity": 0.72, "raster-saturation": -0.45, "raster-contrast": 0.16, "raster-brightness-max": 0.7 } }],
};

const cityFeatures = [
  { name: "Williston", coordinates: [-103.6179, 48.147] as Coordinate },
  { name: "Watford City", coordinates: [-103.2833, 47.8022] as Coordinate },
  { name: "Stanley", coordinates: [-102.9374, 48.3172] as Coordinate },
];

const countyFeatures = [
  { name: "WILLIAMS COUNTY", coordinates: [-103.64, 48.285] as Coordinate },
  { name: "MCKENZIE COUNTY", coordinates: [-103.73, 47.71] as Coordinate },
  { name: "MOUNTRAIL COUNTY", coordinates: [-102.78, 48.28] as Coordinate },
];

const majorRoads = [
  { route: "US 2", path: [[-104.02, 48.145], [-103.79, 48.143], [-103.6179, 48.147], [-103.35, 48.258], [-103.13, 48.29], [-102.9374, 48.3172], [-102.68, 48.315]] },
  { route: "US 85", path: [[-103.625, 48.39], [-103.6179, 48.147], [-103.63, 47.99], [-103.6427, 47.8431], [-103.51, 47.815], [-103.2833, 47.8022], [-103.27, 47.57]] },
  { route: "ND 23", path: [[-103.47, 47.805], [-103.2833, 47.8022], [-103.08, 47.806], [-102.83, 47.81], [-102.63, 47.81]] },
  { route: "ND 1804", path: [[-103.92, 48.12], [-103.74, 48.01], [-103.56, 47.91], [-103.39, 47.87], [-103.25, 47.92], [-103.07, 48.01]] },
];

function fc(features: Feature[]): FeatureCollection {
  return { type: "FeatureCollection", features };
}

function pointFeature(coordinates: Coordinate, properties: Record<string, unknown>): Feature<Point> {
  return { type: "Feature", geometry: { type: "Point", coordinates }, properties };
}

function formatBbl(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}K` : value.toLocaleString();
}

function distanceMiles(a: Coordinate, b: Coordinate) {
  const rad = Math.PI / 180;
  const lat1 = a[1] * rad;
  const lat2 = b[1] * rad;
  const deltaLat = (b[1] - a[1]) * rad;
  const deltaLon = (b[0] - a[0]) * rad;
  const h = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function getSource(map: MapLibreMap, id: string) {
  return map.getSource(id) as GeoJSONSource | undefined;
}

function buildProductionData(weekIndex: number) {
  const factor = radarWeeks[weekIndex].productionFactor;
  return fc(producedWaterSources.map((source) => pointFeature(source.location, {
    id: source.id,
    name: source.name,
    bblDay: Math.round(source.baseBblDay * factor),
    intensity: source.intensity * factor,
    coverage: source.infrastructureCoverage,
  })));
}

function buildPressureData(weekIndex: number) {
  return fc(pressureZones.map((zone) => {
    const values = zone.metricsByWeek[weekIndex];
    return pointFeature(zone.location, { id: zone.id, name: zone.name, ...values, truckableLabel: formatBbl(values.estimatedTruckableWater), gapLabel: `+${values.capacityGapPercent}%` });
  }));
}

function buildCapacityData(weekIndex: number, publishedUnits: number) {
  return fc(carrierCapacities.map((carrier) => {
    // Only the carrier the visitor operates in Workforce gains capacity, and
    // only from units whose availability was explicitly published.
    const gained = carrier.carrierId === homeCarrier.radarCarrierId ? publishedUnits : 0;
    return pointFeature(carrier.location, {
      id: carrier.carrierId,
      name: carrier.carrierName,
      equipment: carrier.equipmentType,
      trucks: carrier.availableTrucks + gained,
      loads: carrier.weeklyLoadsPerDay[weekIndex] + gained * 4,
      source: carrier.verificationSource,
      verifiedAt: carrier.verifiedAt,
      expiresAt: carrier.expiresAt,
    });
  }));
}

function popupCard(title: string, rows: Array<[string, string]>, accent = "") {
  return `<div class="radar-popup-card"><small>${accent}</small><h4>${title}</h4>${rows.map(([label, value]) => `<p><span>${label}</span><b>${value}</b></p>`).join("")}</div>`;
}

function addSwdIcon(map: MapLibreMap) {
  const canvas = document.createElement("canvas");
  canvas.width = 36;
  canvas.height = 44;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.beginPath();
  context.moveTo(18, 3);
  context.bezierCurveTo(15, 10, 6, 19, 6, 29);
  context.bezierCurveTo(6, 38, 11, 42, 18, 42);
  context.bezierCurveTo(25, 42, 30, 38, 30, 29);
  context.bezierCurveTo(30, 19, 21, 10, 18, 3);
  context.closePath();
  context.fillStyle = "#dce6eb";
  context.fill();
  context.lineWidth = 3;
  context.strokeStyle = "#536b76";
  context.stroke();
  context.beginPath();
  context.arc(18, 29, 4, 0, Math.PI * 2);
  context.fillStyle = "#506872";
  context.fill();
  map.addImage("swd-drop", context.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio: 2 });
}

function addRadarSourcesAndLayers(map: MapLibreMap, weekIndex: number, publishedUnits: number) {
  map.addSource("radar-roads", { type: "geojson", data: fc(majorRoads.map((road) => ({ type: "Feature" as const, geometry: { type: "LineString" as const, coordinates: road.path }, properties: { route: road.route } }))) });
  map.addLayer({ id: "road-casing", type: "line", source: "radar-roads", paint: { "line-color": "rgba(2,8,11,.9)", "line-width": ["interpolate", ["linear"], ["zoom"], 7, 3.5, 11, 7] } });
  map.addLayer({ id: "road-lines", type: "line", source: "radar-roads", paint: { "line-color": "rgba(192,188,167,.66)", "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.1, 11, 2.3] } });
  map.addLayer({ id: "road-labels", type: "symbol", source: "radar-roads", layout: { "symbol-placement": "line", "text-field": ["get", "route"], "text-font": ["Noto Sans Bold"], "text-size": 9, "symbol-spacing": 260 }, paint: { "text-color": "#17242a", "text-halo-color": "#d9d8cd", "text-halo-width": 3 } });

  map.addSource("radar-production", { type: "geojson", data: buildProductionData(weekIndex) });
  map.addLayer({
    id: "production-heat",
    type: "heatmap",
    source: "radar-production",
    maxzoom: 12,
    paint: {
      "heatmap-weight": ["interpolate", ["linear"], ["get", "intensity"], 0, 0, 1.2, 1],
      "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 7, 0.7, 11, 1.5],
      "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 7, 12, 11, 25],
      "heatmap-opacity": 0.42,
      "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(255,119,51,0)", 0.35, "rgba(255,119,51,0.18)", 0.7, "rgba(255,105,36,0.48)", 1, "rgba(255,112,44,0.8)"],
    },
  });
  map.addLayer({
    id: "production-points",
    type: "circle",
    source: "radar-production",
    paint: {
      "circle-radius": ["interpolate", ["linear"], ["get", "bblDay"], 350, 2.5, 1200, 6.5],
      "circle-color": "#ff7138",
      "circle-opacity": 0.72,
      "circle-stroke-width": 1,
      "circle-stroke-color": "rgba(255,178,132,0.55)",
    },
  });

  map.addSource("radar-pipelines", {
    type: "geojson",
    data: fc(pipelineSegments.map((segment) => ({
      type: "Feature" as const,
      geometry: { type: "LineString" as const, coordinates: segment.path },
      properties: { id: segment.id, name: segment.name, status: segment.status, operator: segment.operator },
    }))),
  });
  map.addLayer({ id: "pipeline-active-glow", type: "line", source: "radar-pipelines", filter: ["==", ["get", "status"], "active"], paint: { "line-color": "#1b8ee7", "line-width": 5, "line-opacity": 0.18, "line-blur": 3 } });
  map.addLayer({ id: "pipeline-active", type: "line", source: "radar-pipelines", filter: ["==", ["get", "status"], "active"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#35aaff", "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.4, 11, 3], "line-opacity": 0.95 } });
  map.addLayer({ id: "pipeline-planned", type: "line", source: "radar-pipelines", filter: ["==", ["get", "status"], "planned"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#35aaff", "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.85 } });

  map.addSource("radar-pressure", { type: "geojson", data: buildPressureData(weekIndex) });
  map.addLayer({
    id: "pressure-heat",
    type: "heatmap",
    source: "radar-pressure",
    filter: [">", ["get", "capacityGap"], 0],
    paint: {
      "heatmap-weight": ["interpolate", ["linear"], ["get", "pressureScore"], 50, 0, 100, 1],
      "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 7, 1.1, 11, 1.8],
      "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 7, 58, 11, 132],
      "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], 7, 0.82, 12, 0.44],
      "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(255,71,34,0)", 0.25, "rgba(255,112,31,0.18)", 0.55, "rgba(255,77,30,0.42)", 0.8, "rgba(225,43,20,0.62)", 1, "rgba(176,24,10,0.78)"],
    },
  });
  map.addLayer({ id: "pressure-extent", type: "circle", source: "radar-pressure", filter: [">", ["get", "capacityGap"], 0], paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, ["interpolate", ["linear"], ["get", "pressureScore"], 50, 24, 100, 42], 11, ["interpolate", ["linear"], ["get", "pressureScore"], 50, 58, 100, 96]], "circle-color": "#d93619", "circle-opacity": 0.16, "circle-blur": 0.38, "circle-stroke-color": "rgba(255,92,44,.42)", "circle-stroke-width": 1 } });
  map.addLayer({ id: "pressure-points", type: "circle", source: "radar-pressure", filter: [">", ["get", "capacityGap"], 0], paint: { "circle-radius": ["interpolate", ["linear"], ["get", "pressureScore"], 50, 7, 100, 14], "circle-color": "rgba(255,67,27,0.54)", "circle-stroke-color": "#ff6332", "circle-stroke-width": 2 } });
  map.addLayer({ id: "pressure-selected", type: "circle", source: "radar-pressure", filter: ["==", ["get", "id"], "watford"], paint: { "circle-radius": 19, "circle-color": "rgba(255,255,255,0.08)", "circle-stroke-color": "#ffffff", "circle-stroke-width": 2.5 } });
  map.addLayer({ id: "pressure-label", type: "symbol", source: "radar-pressure", filter: ["==", ["get", "id"], "watford"], layout: { "text-field": ["format", ["get", "name"], { "font-scale": 1.08 }, "\n", {}, ["get", "truckableLabel"], { "text-color": "#ffffff" }, " bbl/d truckable after infrastructure\n", {}, ["get", "gapLabel"], { "text-color": "#ff7247" }, " vs verified capacity", {}], "text-size": 10, "text-font": ["Noto Sans Bold"], "text-anchor": "left", "text-offset": [2.2, -2.5], "text-allow-overlap": true }, paint: { "text-color": "#dce8ec", "text-halo-color": "rgba(5,17,24,.96)", "text-halo-width": 2 } });

  addSwdIcon(map);
  map.addSource("radar-swd", { type: "geojson", data: fc(swdFacilities.map((facility) => pointFeature(facility.location, { id: facility.id, name: facility.name, capacityBblDay: facility.capacityBblDay, status: facility.status, publicSource: facility.publicSource }))) });
  map.addLayer({ id: "swd-markers", type: "symbol", source: "radar-swd", layout: { "icon-image": "swd-drop", "icon-size": 0.9, "icon-allow-overlap": true } });

  map.addSource("radar-capacity", { type: "geojson", data: buildCapacityData(weekIndex, publishedUnits) });
  map.addLayer({ id: "capacity-markers", type: "circle", source: "radar-capacity", paint: { "circle-radius": 12, "circle-color": "#13271d", "circle-stroke-color": "#96d950", "circle-stroke-width": 2 } });
  map.addLayer({ id: "capacity-labels", type: "symbol", source: "radar-capacity", layout: { "text-field": ["to-string", ["get", "loads"]], "text-size": 10, "text-font": ["Noto Sans Bold"] }, paint: { "text-color": "#d7ffa6" } });

  map.addSource("radar-cities", { type: "geojson", data: fc(cityFeatures.map((city) => pointFeature(city.coordinates, { name: city.name }))) });
  map.addLayer({ id: "city-points", type: "circle", source: "radar-cities", paint: { "circle-radius": 3.5, "circle-color": "#f5f8f9", "circle-stroke-color": "#07141b", "circle-stroke-width": 1.5 } });
  map.addLayer({ id: "city-labels", type: "symbol", source: "radar-cities", layout: { "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 1.15], "text-anchor": "top", "text-font": ["Noto Sans Regular"], "text-allow-overlap": true }, paint: { "text-color": "#f1f5f6", "text-halo-color": "#07131a", "text-halo-width": 1.5 } });

  map.addSource("radar-counties", { type: "geojson", data: fc(countyFeatures.map((county) => pointFeature(county.coordinates, { name: county.name }))) });
  map.addLayer({ id: "county-labels", type: "symbol", source: "radar-counties", minzoom: 7, maxzoom: 10.4, layout: { "text-field": ["get", "name"], "text-size": 11, "text-letter-spacing": 0.28, "text-font": ["Noto Sans Regular"] }, paint: { "text-color": "rgba(198,215,220,0.72)", "text-halo-color": "rgba(4,15,20,0.85)", "text-halo-width": 1.3 } });
}

function confidenceLabel(score: number) {
  return score >= 85 ? "High" : score >= 70 ? "Medium" : "Developing";
}

function pressureLabel(score: number) {
  return score >= 90 ? "Critical" : score >= 80 ? "Very High" : score >= 65 ? "High" : "Moderate";
}

function MethodologyModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const handleKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", handleKey); };
  }, [onClose]);
  return (
    <div className="radar-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="radar-method-modal" ref={ref} role="dialog" aria-modal="true" aria-labelledby="radar-method-title">
        <button className="radar-close" onClick={onClose} aria-label="Close methodology">×</button>
        <span className="radar-eyebrow">Radar Method v2 · Demo model</span>
        <h3 id="radar-method-title">Water becomes a trucking signal only after infrastructure is removed.</h3>
        <div className="method-flow">
          <span><b>01</b><strong>Produced water</strong><small>Modeled geographic production volume</small></span>
          <i>−</i>
          <span><b>02</b><strong>Gathering capture</strong><small>Active pipeline coverage and throughput</small></span>
          <i>−</i>
          <span><b>03</b><strong>Other disposal</strong><small>Non-truck movement and accessible disposal</small></span>
          <i>=</i>
          <span className="method-flow-result"><b>04</b><strong>Truckable water</strong><small>Compared with verified available capacity</small></span>
        </div>
        <p>Pressure is a modeled ratio of expected truckable loads to time-bounded, first-party carrier availability. Hiring and workforce signals are context only; they never count as verified trucks.</p>
        <div className="method-classes"><span><b>A</b> Verified operational</span><span><b>B</b> Authoritative public</span><span><b>C</b> Inferred context</span></div>
      </div>
    </div>
  );
}

export default function BakkenRadar({ publishedUnits, remainingOpenings, strandedUnits }: { publishedUnits: number; remainingOpenings: number; strandedUnits: number }) {
  const mapNodeRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const weekRef = useRef(2);
  const selectedRef = useRef<string | null>("watford");
  const [mapReady, setMapReady] = useState(false);
  const [weekIndex, setWeekIndex] = useState(2);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>("watford");
  const [layers, setLayers] = useState<Record<RadarLayer, boolean>>({ production: true, pipelines: true, swd: true, capacity: true, pressure: true });
  const [methodOpen, setMethodOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchMessage, setSearchMessage] = useState("");

  const selectedZone = useMemo(() => pressureZones.find((zone) => zone.id === selectedZoneId) ?? null, [selectedZoneId]);
  const selectedMetrics = selectedZone?.metricsByWeek[weekIndex] ?? null;
  const effectiveVerifiedCapacity = selectedMetrics ? selectedMetrics.verifiedTruckCapacity + publishedUnits * 520 : 0;
  const effectiveCapacityGap = selectedMetrics ? Math.max(0, selectedMetrics.estimatedTruckableWater - effectiveVerifiedCapacity) : 0;
  const effectiveCapacityGapPercent = effectiveVerifiedCapacity ? Math.round((effectiveCapacityGap / effectiveVerifiedCapacity) * 100) : 0;

  useEffect(() => { weekRef.current = weekIndex; }, [weekIndex]);
  useEffect(() => { selectedRef.current = selectedZoneId; }, [selectedZoneId]);

  useEffect(() => {
    if (!mapNodeRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapNodeRef.current,
      style: mapStyle,
      center: [-103.34, 48.03],
      zoom: 8.35,
      minZoom: 6.8,
      maxZoom: 14,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    map.on("load", () => {
      addRadarSourcesAndLayers(map, weekRef.current, publishedUnits);
      setMapReady(true);
      const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14, maxWidth: "285px" });
      popupRef.current = popup;

      const interactiveLayers = ["production-points", "pressure-points", "swd-markers", "capacity-markers", "pipeline-active", "pipeline-planned"];
      for (const layerId of interactiveLayers) {
        map.on("mouseenter", layerId, (event) => {
          map.getCanvas().style.cursor = "pointer";
          const feature = event.features?.[0];
          if (!feature || !event.lngLat) return;
          const p = feature.properties ?? {};
          let html = "";
          if (layerId === "production-points") html = popupCard(String(p.name), [["Produced water", `${Number(p.bblDay).toLocaleString()} bbl/d`], ["Infrastructure", String(p.coverage)]], "B · MODELED PUBLIC");
          if (layerId === "pressure-points") html = popupCard(String(p.name), [["Truck pressure", `${p.pressureScore} / 100`], ["Truckable water", `${formatBbl(Number(p.estimatedTruckableWater))} bbl/d`], ["Verified capacity", `${p.verifiedLoadsPerDay} loads/day`], ["Capacity gap", `+${p.capacityGapPercent}%`], ["Confidence", confidenceLabel(Number(p.confidenceScore)).toUpperCase()]], "MODELED / DEMO · INSPECT CORRIDOR →");
          if (layerId === "swd-markers") {
            const selected = pressureZones.find((zone) => zone.id === selectedRef.current) ?? pressureZones[0];
            const coordinates = feature.geometry.type === "Point" ? feature.geometry.coordinates as Coordinate : [event.lngLat.lng, event.lngLat.lat] as Coordinate;
            html = popupCard(String(p.name), [["Capacity", `${Number(p.capacityBblDay).toLocaleString()} bbl/d`], ["Status", String(p.status)], ["From selected", `${distanceMiles(selected.location, coordinates).toFixed(1)} mi`]], "B · PUBLIC INFRASTRUCTURE");
          }
          if (layerId === "capacity-markers") html = popupCard(String(p.name), [["Available trucks", String(p.trucks)], ["Equipment", String(p.equipment)], ["Available capacity", `${p.loads} loads/day`], ["Last verified", String(p.verifiedAt)]], "A · FIRST-PARTY CARRIER INPUT");
          if (layerId.includes("pipeline")) html = popupCard(String(p.name), [["Status", String(p.status).toUpperCase()], ["Operator", String(p.operator)]], "B · INFRASTRUCTURE RECORD");
          if (html) popup.setLngLat(event.lngLat).setHTML(html).addTo(map);
        });
        map.on("mouseleave", layerId, () => { map.getCanvas().style.cursor = ""; popup.remove(); });
      }

      map.on("click", "pressure-points", (event) => {
        const id = String(event.features?.[0]?.properties?.id ?? "");
        if (!id) return;
        setSelectedZoneId(id);
        setRightOpen(true);
        map.easeTo({ center: event.lngLat, zoom: Math.max(map.getZoom(), 9.2), duration: 650 });
      });
      map.on("click", "swd-markers", (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        popup.setLngLat(event.lngLat).setHTML(popupCard(String(feature.properties?.name), [["Disposal capacity", `${Number(feature.properties?.capacityBblDay).toLocaleString()} bbl/d`], ["Operating status", String(feature.properties?.status)], ["Selected corridor", "Distance shown on hover"]], "B · PUBLIC INFRASTRUCTURE")).addTo(map);
      });
      map.on("click", "capacity-markers", (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const p = feature.properties ?? {};
        popup.setLngLat(event.lngLat).setHTML(popupCard(String(p.name), [["Available trucks", String(p.trucks)], ["Equipment", String(p.equipment)], ["Available capacity", `${p.loads} loads/day`], ["Verified", String(p.verifiedAt)], ["Expires", String(p.expiresAt)]], "A · FIRST-PARTY CARRIER INPUT")).addTo(map);
      });
    });

    return () => {
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [publishedUnits]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    getSource(map, "radar-production")?.setData(buildProductionData(weekIndex));
    getSource(map, "radar-pressure")?.setData(buildPressureData(weekIndex));
    getSource(map, "radar-capacity")?.setData(buildCapacityData(weekIndex, publishedUnits));
  }, [weekIndex, publishedUnits, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const ids: Record<RadarLayer, string[]> = {
      production: ["production-heat", "production-points"],
      pipelines: ["pipeline-active-glow", "pipeline-active", "pipeline-planned"],
      pressure: ["pressure-heat", "pressure-extent", "pressure-points", "pressure-selected", "pressure-label"],
      swd: ["swd-markers"],
      capacity: ["capacity-markers", "capacity-labels"],
    };
    (Object.keys(ids) as RadarLayer[]).forEach((key) => ids[key].forEach((id) => map.setLayoutProperty(id, "visibility", layers[key] ? "visible" : "none")));
  }, [layers, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setFilter("pressure-selected", ["==", ["get", "id"], selectedZoneId ?? "__none__"]);
    map.setFilter("pressure-label", ["==", ["get", "id"], selectedZoneId ?? "__none__"]);
  }, [selectedZoneId, mapReady]);

  function runSearch(event: FormEvent) {
    event.preventDefault();
    const result = radarLocations.find((location) => location.name.toLowerCase().includes(query.trim().toLowerCase()));
    if (!result) { setSearchMessage("Try Watford City, Williston, Stanley, or Alexander."); return; }
    setSearchMessage("");
    setSelectedZoneId(result.zoneId);
    setRightOpen(true);
    mapRef.current?.flyTo({ center: result.coordinates, zoom: result.zoom, duration: 900 });
  }

  function recenter() {
    mapRef.current?.flyTo({ center: [-103.34, 48.03], zoom: 8.35, duration: 800 });
  }

  function selectWeek(index: number) {
    setWeekIndex(index);
    popupRef.current?.remove();
  }

  return (
    <div className="radar-gis-shell">
      <header className="radar-commandbar">
        <div className="radar-command-brand"><span className="radar-orbit">R</span><div><b>BAKKEN RADAR</b><small>Oilfield logistics intelligence</small></div></div>
        <nav aria-label="Radar views"><button className="active">OVERVIEW</button><button onClick={() => setLayers((current) => ({ ...current, production: true, pipelines: true }))}>WATER</button><button onClick={() => setLayers((current) => ({ ...current, capacity: true }))}>FLEET</button><button onClick={() => setRightOpen(true)}>INSIGHTS</button></nav>
        <div className="radar-command-actions">
          <button className="radar-mobile-panel" onClick={() => setLeftOpen((open) => !open)} aria-label="Toggle map layers">☷</button>
          <span><b>{radarWeeks[weekIndex].label}</b><small>{radarWeeks[weekIndex].dateRange}</small></span>
          <button className="radar-mobile-panel" onClick={() => setRightOpen((open) => !open)} aria-label="Toggle hotspot intelligence">◎</button>
        </div>
      </header>

      <aside className={`radar-layer-panel ${leftOpen ? "mobile-open" : ""}`}>
        <div className="radar-panel-title"><span>Layers</span><button onClick={() => setLeftOpen(false)} aria-label="Close layer panel">×</button></div>
        <div className="gis-layer-list">
          {layerDefinitions.map((layer) => (
            <button key={layer.id} className={layers[layer.id] ? "active" : ""} onClick={() => setLayers((current) => ({ ...current, [layer.id]: !current[layer.id] }))} aria-pressed={layers[layer.id]}>
              <i className={`gis-layer-symbol symbol-${layer.id}`} aria-hidden="true" />
              <span><b>{layer.label}</b><small>{layer.detail}</small></span>
              <em aria-hidden="true"><i /></em>
            </button>
          ))}
        </div>
        <article className="radar-method-card">
          <span className="radar-eyebrow">Radar Method v2</span>
          <h4>Expected Truckable Water</h4>
          <p>Produced water <b>−</b> gathering capture <b>−</b> other non-truck disposal</p>
          <h4>Truck Pressure</h4>
          <p>Expected truckable loads <b>÷</b> verified available capacity</p>
          <button onClick={() => setMethodOpen(true)}>Learn about methodology <span>→</span></button>
        </article>
      </aside>

      <main className="radar-map-stage">
        <div ref={mapNodeRef} className="radar-map-canvas" aria-label="Interactive geographic map of western North Dakota oilfield logistics" />
        <form className="radar-search" onSubmit={runSearch}>
          <span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Watford City…" aria-label="Search map location" /><button type="submit">Go</button>
          {searchMessage && <small role="status">{searchMessage}</small>}
        </form>
        <button className="radar-recenter" onClick={recenter} aria-label="Recenter western North Dakota map">⌖</button>
        <div className="radar-demo-badge"><b>MODELED / DEMO</b><span>Illustrative POC values · not live telemetry</span></div>
        <div className="radar-map-legend" aria-label="Map legend">
          <span><i className="legend-pressure" />High truck pressure</span>
          <span><i className="legend-production" />Produced water</span>
          <span><i className="legend-active" />Active pipeline</span>
          <span><i className="legend-planned" />Planned pipeline</span>
          <span><i className="legend-swd" />SWD access</span>
          <span><i className="legend-capacity" />Verified capacity</span>
        </div>
      </main>

      <aside className={`radar-intelligence-panel ${rightOpen ? "mobile-open" : ""}`}>
        <div className="radar-panel-title"><span>Selected Hotspot</span><button onClick={() => { setSelectedZoneId(null); setRightOpen(false); }} aria-label="Close selected hotspot">×</button></div>
        {selectedZone && selectedMetrics ? (
          <>
            <div className="hotspot-heading"><i /><span><small>MODELED / DEMO</small><h3>{selectedZone.name}</h3></span></div>
            <p className="hotspot-description">{selectedZone.description}</p>
            <div className="radar-class-strip" aria-label="Data confidence classes"><span><b>A</b>Verified capacity</span><span><b>B</b>Public infrastructure</span><span><b>C</b>Inferred context only</span></div>
            <div className="hotspot-scores">
              <span><small>Truck Pressure</small><b className="score-pressure">{selectedMetrics.pressureScore}<em>/100</em></b><i>{pressureLabel(selectedMetrics.pressureScore)}</i></span>
              <span><small>Confidence</small><b className="score-confidence">{selectedMetrics.confidenceScore}<em>/100</em></b><i>{confidenceLabel(selectedMetrics.confidenceScore)}</i></span>
            </div>
            <article className="radar-key-insight"><span>▤</span><div><small>Key insight</small><p>{selectedZone.insight}</p></div></article>
            <article className="radar-water-math">
              <div className="water-math-head"><span><small>Why this area is constrained</small><b>Water-to-capacity math</b></span><em>POC estimate</em></div>
              <div className="water-math-row"><span>Total produced water <small>B · public/model</small></span><b>{formatBbl(selectedMetrics.totalProducedWater)} bbl/d</b></div>
              <div className="water-math-row subtract"><span>Pipeline / gathering capture</span><b>−{formatBbl(selectedMetrics.estimatedPipelineCapture)}</b></div>
              <div className="water-math-row subtract"><span>Other non-truck disposal</span><b>−{formatBbl(selectedMetrics.estimatedNonTruckDisposal)}</b></div>
              <div className="water-math-row truckable"><span>Estimated truckable water <small>Modeled remainder</small></span><b>{formatBbl(selectedMetrics.estimatedTruckableWater)}</b></div>
              <div className="water-math-divider"><span>compared with</span></div>
              <div className="water-math-row capacity"><span>Verified truck capacity <small>A · {selectedMetrics.verifiedLoadsPerDay + publishedUnits * 4} loads/day</small></span><b>{formatBbl(effectiveVerifiedCapacity)}</b></div>
              <div className="water-math-result"><span>Capacity gap <small>{effectiveCapacityGapPercent}% above verified capacity</small></span><b>{formatBbl(effectiveCapacityGap)} <em>bbl/d</em></b></div>
            </article>
            <article className="radar-provenance-card">
              <div className="provenance-title"><span>Provenance</span><small>Source classes</small></div>
              <div><b className="grade-a">A</b><span><strong>Carrier Dispatch</strong><small>Verified time-bounded capacity · {selectedMetrics.verifiedLoadsPerDay + publishedUnits * 4} loads/day</small></span><em>38m ago</em></div>
              <div><b className="grade-b">B</b><span><strong>North Dakota DMR</strong><small>Production and well activity</small></span><em>Monthly</em></div>
              <div><b className="grade-b">B</b><span><strong>North Dakota DEQ</strong><small>Disposal and transporter infrastructure</small></span><em>Current</em></div>
              <div><b className="grade-b">B</b><span><strong>FMCSA</strong><small>Carrier discovery footprint · never availability</small></span><em>Current</em></div>
              <div><b className="grade-c">C</b><span><strong>Hiring Signals</strong><small>{remainingOpenings} openings · inference only</small></span><em>Inferred</em></div>
              <div><b className="grade-c">C</b><span><strong>Workforce Context</strong><small>{strandedUnits} units constrained · not idle trucks</small></span><em>Inferred</em></div>
              <p className="provenance-rule">Public sources are discovery and context. They never silently become marketplace availability.</p>
            </article>
          </>
        ) : (
          <div className="radar-empty-selection"><i>⌖</i><h3>Select a pressure zone</h3><p>Choose a red-orange hotspot on the map to inspect the truckable-water calculation, verified capacity, and source confidence.</p><button onClick={() => { setSelectedZoneId("watford"); setRightOpen(true); }}>Inspect Watford City</button></div>
        )}
      </aside>

      <footer className="radar-weekbar">
        <div className="weekbar-label"><small>Timeframe</small><b>Weekly</b></div>
        <div className="weekbar-scroll">
          {radarWeeks.map((week, index) => <button key={week.label} className={weekIndex === index ? "active" : ""} onClick={() => selectWeek(index)} aria-pressed={weekIndex === index}><small>{week.label}</small><b>{week.dateRange}</b></button>)}
        </div>
      </footer>
      {methodOpen && <MethodologyModal onClose={() => setMethodOpen(false)} />}
    </div>
  );
}
