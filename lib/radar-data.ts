export type Coordinate = [number, number];

export type ProducedWaterSource = {
  id: string;
  name: string;
  location: Coordinate;
  baseBblDay: number;
  intensity: number;
  infrastructureCoverage: "gathered" | "partial" | "truck-dependent";
};

export type PipelineSegment = {
  id: string;
  name: string;
  status: "active" | "planned";
  operator: string;
  path: Coordinate[];
};

export type SWDFacility = {
  id: string;
  name: string;
  location: Coordinate;
  capacityBblDay: number;
  status: "Operating" | "Limited";
  publicSource: string;
};

export type CarrierCapacity = {
  carrierId: string;
  carrierName: string;
  location: Coordinate;
  equipmentType: string;
  availableTrucks: number;
  weeklyLoadsPerDay: number[];
  verificationSource: "First-party carrier input";
  verifiedAt: string;
  expiresAt: string;
};

export type PressureMetrics = {
  totalProducedWater: number;
  estimatedPipelineCapture: number;
  estimatedNonTruckDisposal: number;
  estimatedTruckableWater: number;
  verifiedTruckCapacity: number;
  verifiedLoadsPerDay: number;
  capacityGap: number;
  capacityGapPercent: number;
  pressureScore: number;
  confidenceScore: number;
};

export type TruckPressureZone = {
  id: string;
  name: string;
  location: Coordinate;
  description: string;
  insight: string;
  metricsByWeek: PressureMetrics[];
};

export type RadarWeek = {
  label: string;
  dateRange: string;
  productionFactor: number;
};

export const radarWeeks: RadarWeek[] = [
  { label: "Week 1", dateRange: "Apr 29 – May 5", productionFactor: 0.92 },
  { label: "Week 2", dateRange: "May 6 – May 12", productionFactor: 0.96 },
  { label: "Week 3", dateRange: "May 13 – May 19", productionFactor: 1 },
  { label: "Week 4", dateRange: "May 20 – May 26", productionFactor: 1.04 },
  { label: "Week 5", dateRange: "May 27 – Jun 2", productionFactor: 0.99 },
  { label: "Week 6", dateRange: "Jun 3 – Jun 9", productionFactor: 1.07 },
  { label: "Week 7", dateRange: "Jun 10 – Jun 16", productionFactor: 1.02 },
];

export const producedWaterSources: ProducedWaterSource[] = [
  { id: "pw-01", name: "Indian Hill 14-9", location: [-103.412, 47.799], baseBblDay: 980, intensity: 0.93, infrastructureCoverage: "truck-dependent" },
  { id: "pw-02", name: "Arnegard Federal 7", location: [-103.376, 47.811], baseBblDay: 760, intensity: 0.78, infrastructureCoverage: "partial" },
  { id: "pw-03", name: "Watford North 22", location: [-103.292, 47.842], baseBblDay: 1120, intensity: 1, infrastructureCoverage: "truck-dependent" },
  { id: "pw-04", name: "Garden Creek 31", location: [-103.337, 47.765], baseBblDay: 840, intensity: 0.86, infrastructureCoverage: "partial" },
  { id: "pw-05", name: "Blue Buttes 18", location: [-103.214, 47.728], baseBblDay: 620, intensity: 0.66, infrastructureCoverage: "gathered" },
  { id: "pw-06", name: "Alexander East 5", location: [-103.587, 47.876], baseBblDay: 730, intensity: 0.73, infrastructureCoverage: "partial" },
  { id: "pw-07", name: "Charbonneau 11", location: [-103.545, 47.784], baseBblDay: 690, intensity: 0.69, infrastructureCoverage: "truck-dependent" },
  { id: "pw-08", name: "Rawson 9", location: [-103.102, 47.816], baseBblDay: 520, intensity: 0.55, infrastructureCoverage: "gathered" },
  { id: "pw-09", name: "Williston South 3", location: [-103.646, 48.055], baseBblDay: 610, intensity: 0.61, infrastructureCoverage: "gathered" },
  { id: "pw-10", name: "Trenton 24", location: [-103.866, 48.083], baseBblDay: 490, intensity: 0.48, infrastructureCoverage: "partial" },
  { id: "pw-11", name: "Epping 15", location: [-103.349, 48.258], baseBblDay: 670, intensity: 0.64, infrastructureCoverage: "partial" },
  { id: "pw-12", name: "Tioga West 8", location: [-103.006, 48.305], baseBblDay: 720, intensity: 0.7, infrastructureCoverage: "gathered" },
  { id: "pw-13", name: "Stanley South 19", location: [-102.998, 48.228], baseBblDay: 570, intensity: 0.57, infrastructureCoverage: "truck-dependent" },
  { id: "pw-14", name: "Ross 2", location: [-102.787, 48.292], baseBblDay: 540, intensity: 0.52, infrastructureCoverage: "partial" },
  { id: "pw-15", name: "Keene 28", location: [-102.914, 47.946], baseBblDay: 880, intensity: 0.84, infrastructureCoverage: "truck-dependent" },
  { id: "pw-16", name: "Mandaree 6", location: [-102.731, 47.742], baseBblDay: 460, intensity: 0.44, infrastructureCoverage: "partial" },
  { id: "pw-17", name: "Cartwright 17", location: [-103.891, 47.732], baseBblDay: 420, intensity: 0.41, infrastructureCoverage: "partial" },
  { id: "pw-18", name: "Spring Brook 12", location: [-103.518, 48.166], baseBblDay: 580, intensity: 0.56, infrastructureCoverage: "gathered" },
];

export const pipelineSegments: PipelineSegment[] = [
  {
    id: "pipe-a",
    name: "Missouri Ridge Gathering",
    status: "active",
    operator: "Demo Midstream",
    path: [[-103.82, 48.13], [-103.69, 48.08], [-103.58, 48.03], [-103.48, 47.94], [-103.39, 47.86], [-103.3, 47.83], [-103.18, 47.87]],
  },
  {
    id: "pipe-b",
    name: "Watford–Keene Water Link",
    status: "active",
    operator: "Demo Midstream",
    path: [[-103.47, 47.73], [-103.43, 47.79], [-103.38, 47.82], [-103.31, 47.84], [-103.22, 47.91], [-103.06, 48.0], [-102.91, 48.08]],
  },
  {
    id: "pipe-c",
    name: "Mountrail Disposal Connector",
    status: "active",
    operator: "Prairie Water Demo",
    path: [[-103.11, 48.32], [-103.02, 48.27], [-102.94, 48.23], [-102.87, 48.18], [-102.76, 48.08]],
  },
  {
    id: "pipe-d",
    name: "Alexander Expansion",
    status: "planned",
    operator: "Modeled route",
    path: [[-103.75, 47.83], [-103.64, 47.87], [-103.55, 47.9], [-103.47, 47.94], [-103.38, 47.98]],
  },
  {
    id: "pipe-e",
    name: "Little Missouri Extension",
    status: "planned",
    operator: "Modeled route",
    path: [[-103.45, 47.69], [-103.37, 47.72], [-103.3, 47.77], [-103.21, 47.82], [-103.13, 47.82]],
  },
];

export const swdFacilities: SWDFacility[] = [
  { id: "swd-01", name: "Prairie Bend SWD", location: [-103.225, 47.867], capacityBblDay: 11800, status: "Operating", publicSource: "B · Public infrastructure record" },
  { id: "swd-02", name: "Arnegard North Disposal", location: [-103.478, 47.835], capacityBblDay: 9200, status: "Operating", publicSource: "B · Public infrastructure record" },
  { id: "swd-03", name: "Keene Central SWD", location: [-102.981, 47.956], capacityBblDay: 7600, status: "Limited", publicSource: "B · Public infrastructure record" },
  { id: "swd-04", name: "Epping Water Terminal", location: [-103.349, 48.285], capacityBblDay: 12600, status: "Operating", publicSource: "B · Public infrastructure record" },
  { id: "swd-05", name: "Tioga South SWD", location: [-103.116, 48.275], capacityBblDay: 10400, status: "Operating", publicSource: "B · Public infrastructure record" },
  { id: "swd-06", name: "Alexander Disposal 4", location: [-103.612, 47.811], capacityBblDay: 6800, status: "Limited", publicSource: "B · Public infrastructure record" },
];

export const carrierCapacities: CarrierCapacity[] = [
  { carrierId: "carrier-01", carrierName: "Frontier Vacuum Services", location: [-103.438, 47.856], equipmentType: "130-bbl vacuum trailers", availableTrucks: 5, weeklyLoadsPerDay: [13, 12, 12, 11, 13, 10, 12], verificationSource: "First-party carrier input", verifiedAt: "38 min ago", expiresAt: "Today · 18:00 CT" },
  // The Workforce demo carrier. Publishing a Capacity Unit in Phase 1 credits
  // this record, so the name must stay in step with `bol-data.homeCarrier`.
  { carrierId: "carrier-02", carrierName: "Northline Vacuum Services", location: [-103.315, 47.79], equipmentType: "130-bbl vacuum tankers", availableTrucks: 4, weeklyLoadsPerDay: [11, 10, 9, 9, 10, 8, 9], verificationSource: "First-party carrier input", verifiedAt: "38 min ago", expiresAt: "Today · 20:00 CT" },
  { carrierId: "carrier-03", carrierName: "Prairie Basin Transport", location: [-103.09, 47.905], equipmentType: "130-bbl vacuum trailers", availableTrucks: 5, weeklyLoadsPerDay: [12, 12, 11, 10, 11, 10, 12], verificationSource: "First-party carrier input", verifiedAt: "1 hr ago", expiresAt: "Tomorrow · 06:00 CT" },
  { carrierId: "carrier-04", carrierName: "MonDak Environmental", location: [-103.625, 48.105], equipmentType: "Vacuum trucks", availableTrucks: 6, weeklyLoadsPerDay: [16, 17, 18, 18, 17, 16, 17], verificationSource: "First-party carrier input", verifiedAt: "24 min ago", expiresAt: "Today · 22:00 CT" },
  { carrierId: "carrier-05", carrierName: "Mountrail Fluid Logistics", location: [-102.985, 48.255], equipmentType: "Vacuum trailers", availableTrucks: 5, weeklyLoadsPerDay: [15, 14, 16, 15, 16, 14, 15], verificationSource: "First-party carrier input", verifiedAt: "46 min ago", expiresAt: "Today · 19:00 CT" },
  { carrierId: "carrier-06", carrierName: "Badlands Haul Co.", location: [-103.765, 47.748], equipmentType: "Vacuum trucks", availableTrucks: 3, weeklyLoadsPerDay: [8, 8, 7, 7, 8, 6, 7], verificationSource: "First-party carrier input", verifiedAt: "1 hr ago", expiresAt: "Today · 17:00 CT" },
];

const watfordMetrics: PressureMetrics[] = [
  { totalProducedWater: 18400, estimatedPipelineCapture: 10400, estimatedNonTruckDisposal: 3400, estimatedTruckableWater: 4600, verifiedTruckCapacity: 4550, verifiedLoadsPerDay: 35, capacityGap: 50, capacityGapPercent: 1, pressureScore: 62, confidenceScore: 68 },
  { totalProducedWater: 19100, estimatedPipelineCapture: 10600, estimatedNonTruckDisposal: 3400, estimatedTruckableWater: 5100, verifiedTruckCapacity: 4420, verifiedLoadsPerDay: 34, capacityGap: 680, capacityGapPercent: 15, pressureScore: 74, confidenceScore: 74 },
  { totalProducedWater: 20000, estimatedPipelineCapture: 10700, estimatedNonTruckDisposal: 3400, estimatedTruckableWater: 5900, verifiedTruckCapacity: 4160, verifiedLoadsPerDay: 32, capacityGap: 1740, capacityGapPercent: 42, pressureScore: 86, confidenceScore: 87 },
  { totalProducedWater: 20800, estimatedPipelineCapture: 10900, estimatedNonTruckDisposal: 3500, estimatedTruckableWater: 6400, verifiedTruckCapacity: 3900, verifiedLoadsPerDay: 30, capacityGap: 2500, capacityGapPercent: 64, pressureScore: 92, confidenceScore: 89 },
  { totalProducedWater: 19800, estimatedPipelineCapture: 11200, estimatedNonTruckDisposal: 3500, estimatedTruckableWater: 5100, verifiedTruckCapacity: 4290, verifiedLoadsPerDay: 33, capacityGap: 810, capacityGapPercent: 19, pressureScore: 76, confidenceScore: 85 },
  { totalProducedWater: 21400, estimatedPipelineCapture: 11300, estimatedNonTruckDisposal: 3600, estimatedTruckableWater: 6500, verifiedTruckCapacity: 3640, verifiedLoadsPerDay: 28, capacityGap: 2860, capacityGapPercent: 79, pressureScore: 95, confidenceScore: 91 },
  { totalProducedWater: 20400, estimatedPipelineCapture: 11500, estimatedNonTruckDisposal: 3500, estimatedTruckableWater: 5400, verifiedTruckCapacity: 4030, verifiedLoadsPerDay: 31, capacityGap: 1370, capacityGapPercent: 34, pressureScore: 82, confidenceScore: 88 },
];

function metrics(values: number[][]): PressureMetrics[] {
  return values.map(([produced, pipeline, other, truckable, capacity, loads, gap, gapPercent, pressure, confidence]) => ({
    totalProducedWater: produced,
    estimatedPipelineCapture: pipeline,
    estimatedNonTruckDisposal: other,
    estimatedTruckableWater: truckable,
    verifiedTruckCapacity: capacity,
    verifiedLoadsPerDay: loads,
    capacityGap: gap,
    capacityGapPercent: gapPercent,
    pressureScore: pressure,
    confidenceScore: confidence,
  }));
}

export const pressureZones: TruckPressureZone[] = [
  {
    id: "watford",
    name: "Watford City Corridor",
    location: [-103.382, 47.819],
    description: "Elevated truck pressure after pipeline and disposal capture are removed from produced-water volume.",
    insight: "Limited gathering coverage combined with elevated produced-water activity is creating potential trucking pressure relative to verified carrier capacity.",
    metricsByWeek: watfordMetrics,
  },
  {
    id: "williston",
    name: "Williston South",
    location: [-103.635, 48.075],
    description: "Moderate pressure with improving verified carrier coverage near the US-85 corridor.",
    insight: "Higher gathering coverage leaves a smaller truckable share, while first-party capacity remains comparatively healthy.",
    metricsByWeek: metrics([
      [14200, 9100, 2700, 2400, 2860, 22, -460, -16, 48, 78], [14700, 9200, 2800, 2700, 2860, 22, -160, -6, 52, 79], [15100, 9500, 2800, 2800, 2990, 23, -190, -6, 50, 82], [15400, 9600, 2800, 3000, 2860, 22, 140, 5, 58, 83], [14900, 9700, 2700, 2500, 3120, 24, -620, -20, 44, 80], [15800, 9900, 2800, 3100, 2860, 22, 240, 8, 61, 84], [15200, 9800, 2800, 2600, 2990, 23, -390, -13, 47, 81],
    ]),
  },
  {
    id: "stanley",
    name: "Stanley–Ross Arc",
    location: [-102.965, 48.282],
    description: "A developing infrastructure gap east of the core gathering network.",
    insight: "Planned water connections have not yet reduced the modeled truckable share in this corridor.",
    metricsByWeek: metrics([
      [12800, 7800, 2500, 2500, 2470, 19, 30, 1, 55, 67], [13200, 7900, 2500, 2800, 2340, 18, 460, 20, 67, 70], [13900, 8100, 2600, 3200, 2210, 17, 990, 45, 79, 76], [14400, 8200, 2600, 3600, 2080, 16, 1520, 73, 87, 78], [13700, 8300, 2600, 2800, 2340, 18, 460, 20, 66, 75], [14900, 8400, 2700, 3800, 1950, 15, 1850, 95, 91, 81], [14100, 8500, 2600, 3000, 2210, 17, 790, 36, 74, 79],
    ]),
  },
];

export const radarLocations: Array<{ name: string; coordinates: Coordinate; zoom: number; zoneId: string }> = [
  { name: "Watford City", coordinates: [-103.2833, 47.8022] as Coordinate, zoom: 10.2, zoneId: "watford" },
  { name: "Williston", coordinates: [-103.6179, 48.147], zoom: 9.8, zoneId: "williston" },
  { name: "Stanley", coordinates: [-102.9374, 48.3172], zoom: 10, zoneId: "stanley" },
  { name: "Alexander", coordinates: [-103.6427, 47.8431], zoom: 10, zoneId: "watford" },
];

// Kept as a compatibility projection for the existing evidence tests and any
// downstream demo consumers. The GIS UI reads the richer entities above.
export const radarSnapshots = watfordMetrics.slice(0, 3).map((item, index) => ({
  label: radarWeeks[index].label,
  totalWaterKbbd: item.totalProducedWater / 1000,
  pipelineAddressedKbbd: item.estimatedPipelineCapture / 1000,
  otherNonTruckKbbd: item.estimatedNonTruckDisposal / 1000,
  truckConstrainedKbbd: item.estimatedTruckableWater / 1000,
  truckableLoads: Math.round(item.estimatedTruckableWater / 128),
  verifiedCapacityLoads: item.verifiedLoadsPerDay,
  confidence: item.confidenceScore >= 80 ? "HIGH" as const : "MEDIUM" as const,
  confidenceScore: item.confidenceScore,
  message: item.capacityGap > 0 ? "Verified truckable demand exceeds time-bounded carrier capacity." : "Verified capacity covers modeled truckable demand.",
}));
