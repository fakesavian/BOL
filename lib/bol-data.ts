export type CandidateStage =
  | "Applied"
  | "Prequalified"
  | "Carrier Review"
  | "Interview"
  | "Offer"
  | "Conditional Hire"
  | "Cleared"
  | "Assigned";

export type ClearanceStatus = "cleared" | "pending" | "failed";

export type DataClass =
  | "verified-operational"
  | "authoritative-public"
  | "inferred-signal";

export type ProvenanceGrade = "A" | "B" | "C";

export type DeploymentClearance = {
  medical: ClearanceStatus;
  mvr: ClearanceStatus;
  drugScreen: ClearanceStatus;
  clearinghouse: ClearanceStatus;
  workAuthorization: ClearanceStatus;
  siteOrientation: ClearanceStatus;
};

export type CapacityUnit = {
  id: string;
  name: string;
  equipment: string;
  location: string;
  baseAvailable: number;
  distance: number;
  score: number;
  rate: string;
  availableWindow: string;
  operatingRadius: number;
  swdAccess: string[];
  driverState: string;
  compliance: string;
  availabilitySource: string;
  verifiedAt: string;
  expiresAt: string;
  publicFleetFootprint: number;
  dataClass: DataClass;
  grade: ProvenanceGrade;
};

export type RadarSnapshot = {
  label: string;
  totalWaterKbbd: number;
  pipelineAddressedKbbd: number;
  otherNonTruckKbbd: number;
  truckConstrainedKbbd: number;
  truckableLoads: number;
  verifiedCapacityLoads: number;
  confidence: "LOW" | "MEDIUM" | "HIGH";
  confidenceScore: number;
  message: string;
};

export type EvidenceLevel = "verified" | "self-reported" | "carrier-review";

export type Candidate = {
  id: string;
  name: string;
  initials: string;
  location: string;
  relocation: boolean;
  cdlClass: "A" | "B";
  endorsements: string[];
  cdlYears: number;
  tankerYears: number;
  oilfieldYears: number;
  bakkenYears: number;
  equipment: string[];
  shifts: string[];
  rotation: string;
  availabilityDays: number;
  desiredPay: string;
  stage: CandidateStage;
  clearance: DeploymentClearance;
  verifiedKeys: string[];
  note: string;
};

export type Requisition = {
  id: string;
  title: string;
  location: string;
  openings: number;
  cdlClass: "A" | "B";
  endorsements: string[];
  minCdlYears: number;
  minTankerYears: number;
  minOilfieldYears: number;
  bakkenPreferred: boolean;
  equipment: string;
  shift: string;
  rotation: string;
  startWithinDays: number;
  pay: string;
  housing: boolean;
};

export type CriterionResult = {
  key: string;
  label: string;
  status: "pass" | "partial" | "fail";
  points: number;
  maxPoints: number;
  evidence: EvidenceLevel;
  detail: string;
  gate?: boolean;
};

export type MatchResult = {
  score: number;
  confidence: number;
  verdict: "eligible" | "conditional" | "ineligible";
  blockers: string[];
  criteria: CriterionResult[];
};

/**
 * One demo world: the carrier a visitor operates in Workforce is the same legal
 * entity that appears as verified capacity in Radar and as a Capacity Unit in
 * Exchange. Any new surface that credits "the carrier" must read this record
 * rather than repeating a name.
 */
export const homeCarrier = {
  name: "Northline Vacuum Services",
  initials: "NV",
  location: "Watford City, ND",
  fleetSize: 12,
  /** Marketplace Capacity Unit in `capacityUnits`. */
  exchangeUnitId: "northline",
  /** Verified-capacity record in `radar-data.carrierCapacities`. */
  radarCarrierId: "carrier-02",
} as const;

/** The specific asset a visitor reactivates in the Workforce demo. */
export const featuredTruck = {
  id: "V-104",
  equipment: "130-bbl vacuum tanker",
  operatingArea: "Watford City",
} as const;

/**
 * Modeled stranded-revenue example. Kept as inputs rather than a headline
 * number so an operator can check the cycle-time assumption instead of being
 * asked to trust a figure: a 12-hour produced-water shift with 30–55 mile SWD
 * runs supports roughly four to five loads per truck per day.
 */
export const strandedEconomics = {
  loadsPerTruckDayLow: 4,
  loadsPerTruckDayHigh: 5,
  daysPerWeek: 6,
  /** Matches the Northline Capacity Unit's modeled clearing rate. */
  clearingRate: 325,
} as const;

export function strandedWeeklyBilling(trucks: number) {
  const { loadsPerTruckDayLow, loadsPerTruckDayHigh, daysPerWeek, clearingRate } = strandedEconomics;
  const week = (loads: number) => trucks * loads * daysPerWeek * clearingRate;
  return { low: week(loadsPerTruckDayLow), high: week(loadsPerTruckDayHigh) };
}

export const pipelineStages: CandidateStage[] = [
  "Applied",
  "Prequalified",
  "Carrier Review",
  "Interview",
  "Offer",
  "Conditional Hire",
  "Cleared",
  "Assigned",
];

export const defaultRequisition: Requisition = {
  id: "req-vac-014",
  title: "Vacuum Truck Driver — Nights",
  location: "Watford City, ND",
  openings: 3,
  cdlClass: "A",
  endorsements: ["Tanker", "Hazmat", "X"],
  minCdlYears: 3,
  minTankerYears: 2,
  minOilfieldYears: 1,
  bakkenPreferred: true,
  equipment: "Vacuum tanker",
  shift: "Nights",
  rotation: "14/7",
  startWithinDays: 21,
  pay: "$31–$36/hr + housing",
  housing: true,
};

export const seedCandidates: Candidate[] = [
  {
    id: "cand-mason",
    name: "Mason Brooks",
    initials: "MB",
    location: "Casper, WY",
    relocation: true,
    cdlClass: "A",
    endorsements: ["Tanker", "Hazmat", "X"],
    cdlYears: 6,
    tankerYears: 4,
    oilfieldYears: 3,
    bakkenYears: 0,
    equipment: ["Vacuum tanker", "Winch truck"],
    shifts: ["Days", "Nights"],
    rotation: "14/7",
    availabilityDays: 10,
    desiredPay: "$34/hr",
    stage: "Carrier Review",
    clearance: { medical: "pending", mvr: "cleared", drugScreen: "pending", clearinghouse: "pending", workAuthorization: "cleared", siteOrientation: "pending" },
    verifiedKeys: ["cdl", "endorsements", "cdlYears", "tankerYears", "mvr"],
    note: "Strong Permian vacuum experience. Relocation package requested.",
  },
  {
    id: "cand-darius",
    name: "Darius Cole",
    initials: "DC",
    location: "Dickinson, ND",
    relocation: false,
    cdlClass: "A",
    endorsements: ["Tanker", "Hazmat", "X"],
    cdlYears: 8,
    tankerYears: 5,
    oilfieldYears: 4,
    bakkenYears: 2,
    equipment: ["Vacuum tanker", "Water tanker"],
    shifts: ["Nights"],
    rotation: "14/7",
    availabilityDays: 24,
    desiredPay: "$36/hr",
    stage: "Interview",
    clearance: { medical: "cleared", mvr: "cleared", drugScreen: "pending", clearinghouse: "pending", workAuthorization: "cleared", siteOrientation: "cleared" },
    verifiedKeys: [
      "cdl",
      "endorsements",
      "cdlYears",
      "tankerYears",
      "oilfieldYears",
      "bakkenYears",
      "mvr",
    ],
    note: "Bakken-experienced. Start date is three days beyond target window.",
  },
  {
    id: "cand-elena",
    name: "Elena Ruiz",
    initials: "ER",
    location: "Billings, MT",
    relocation: true,
    cdlClass: "A",
    endorsements: ["Tanker"],
    cdlYears: 5,
    tankerYears: 3,
    oilfieldYears: 2,
    bakkenYears: 1,
    equipment: ["Vacuum tanker"],
    shifts: ["Days", "Nights"],
    rotation: "14/7",
    availabilityDays: 7,
    desiredPay: "$32/hr",
    stage: "Prequalified",
    clearance: { medical: "pending", mvr: "cleared", drugScreen: "pending", clearinghouse: "pending", workAuthorization: "pending", siteOrientation: "pending" },
    verifiedKeys: ["cdl", "cdlYears", "tankerYears", "mvr"],
    note: "High fit, but Hazmat/X endorsements are required before placement.",
  },
  {
    id: "cand-tyler",
    name: "Tyler Nguyen",
    initials: "TN",
    location: "Minot, ND",
    relocation: true,
    cdlClass: "A",
    endorsements: ["Tanker", "Hazmat", "X"],
    cdlYears: 3,
    tankerYears: 1,
    oilfieldYears: 1,
    bakkenYears: 1,
    equipment: ["Water tanker"],
    shifts: ["Nights"],
    rotation: "20/10",
    availabilityDays: 14,
    desiredPay: "$30/hr",
    stage: "Applied",
    clearance: { medical: "pending", mvr: "pending", drugScreen: "pending", clearinghouse: "pending", workAuthorization: "pending", siteOrientation: "pending" },
    verifiedKeys: ["cdl", "endorsements", "cdlYears"],
    note: "Tanker hours and equipment transferability need carrier review.",
  },
  {
    id: "cand-ava",
    name: "Ava Henderson",
    initials: "AH",
    location: "Williston, ND",
    relocation: false,
    cdlClass: "A",
    endorsements: ["Tanker", "Hazmat", "X"],
    cdlYears: 7,
    tankerYears: 4,
    oilfieldYears: 4,
    bakkenYears: 3,
    equipment: ["Vacuum tanker", "Water tanker"],
    shifts: ["Nights"],
    rotation: "14/7",
    availabilityDays: 4,
    desiredPay: "$35/hr",
    stage: "Conditional Hire",
    clearance: { medical: "pending", mvr: "cleared", drugScreen: "pending", clearinghouse: "pending", workAuthorization: "cleared", siteOrientation: "cleared" },
    verifiedKeys: [
      "cdl",
      "endorsements",
      "cdlYears",
      "tankerYears",
      "oilfieldYears",
      "bakkenYears",
      "equipment",
      "mvr",
    ],
    note: "Offer pending final drug screen and medical-card review.",
  },
];

export const jordanCandidate: Candidate = {
  id: "cand-jordan",
  name: "Jordan Shaw",
  initials: "JS",
  location: "Odessa, TX",
  relocation: true,
  cdlClass: "A",
  endorsements: ["Tanker", "Hazmat", "X"],
  cdlYears: 5,
  tankerYears: 4,
  oilfieldYears: 4,
  bakkenYears: 0,
  equipment: ["Vacuum tanker"],
  shifts: ["Days", "Nights"],
  rotation: "14/7",
  availabilityDays: 9,
  desiredPay: "$34/hr",
  stage: "Applied",
  clearance: { medical: "pending", mvr: "pending", drugScreen: "pending", clearinghouse: "pending", workAuthorization: "pending", siteOrientation: "pending" },
  verifiedKeys: ["cdl", "endorsements"],
  note: "Application submitted from the shared driver profile. Evidence review required.",
};

export function isDeploymentCleared(candidate: Candidate) {
  return Object.values(candidate.clearance).every((status) => status === "cleared");
}

function evidenceFor(candidate: Candidate, key: string): EvidenceLevel {
  if (candidate.verifiedKeys.includes(key)) return "verified";
  if (["mvr", "medical", "screening"].includes(key)) return "carrier-review";
  return "self-reported";
}

function criterion(
  candidate: Candidate,
  key: string,
  label: string,
  status: CriterionResult["status"],
  maxPoints: number,
  detail: string,
  gate = false,
): CriterionResult {
  const factor = status === "pass" ? 1 : status === "partial" ? 0.5 : 0;
  return {
    key,
    label,
    status,
    maxPoints,
    points: maxPoints * factor,
    evidence: evidenceFor(candidate, key),
    detail,
    gate,
  };
}

export function calculateMatch(
  candidate: Candidate,
  req: Requisition = defaultRequisition,
): MatchResult {
  const hasAllEndorsements = req.endorsements.every((item) =>
    candidate.endorsements.includes(item),
  );
  const missingEndorsements = req.endorsements.filter(
    (item) => !candidate.endorsements.includes(item),
  );
  const equipmentMatch = candidate.equipment.includes(req.equipment);
  const locationFit =
    candidate.location.includes("ND") || candidate.relocation;

  const criteria: CriterionResult[] = [
    criterion(
      candidate,
      "cdl",
      `Class ${req.cdlClass} CDL`,
      candidate.cdlClass === req.cdlClass ? "pass" : "fail",
      15,
      candidate.cdlClass === req.cdlClass
        ? `Class ${candidate.cdlClass} on profile`
        : `Class ${req.cdlClass} required`,
      true,
    ),
    criterion(
      candidate,
      "endorsements",
      "Required endorsements",
      hasAllEndorsements ? "pass" : "fail",
      18,
      hasAllEndorsements
        ? req.endorsements.join(" · ")
        : `Missing ${missingEndorsements.join(" and ")}`,
      true,
    ),
    criterion(
      candidate,
      "cdlYears",
      "CDL experience",
      candidate.cdlYears >= req.minCdlYears
        ? "pass"
        : candidate.cdlYears >= req.minCdlYears - 1
          ? "partial"
          : "fail",
      10,
      `${candidate.cdlYears} years · ${req.minCdlYears} required`,
    ),
    criterion(
      candidate,
      "tankerYears",
      "Tanker experience",
      candidate.tankerYears >= req.minTankerYears
        ? "pass"
        : candidate.tankerYears > 0
          ? "partial"
          : "fail",
      12,
      `${candidate.tankerYears} years · ${req.minTankerYears} required`,
    ),
    criterion(
      candidate,
      "oilfieldYears",
      "Oilfield experience",
      candidate.oilfieldYears >= req.minOilfieldYears
        ? "pass"
        : candidate.oilfieldYears > 0
          ? "partial"
          : "fail",
      12,
      `${candidate.oilfieldYears} years in oilfield operations`,
    ),
    criterion(
      candidate,
      "bakkenYears",
      "Bakken experience",
      candidate.bakkenYears > 0 ? "pass" : "partial",
      8,
      candidate.bakkenYears > 0
        ? `${candidate.bakkenYears} years in the basin`
        : "Preferred, not required",
    ),
    criterion(
      candidate,
      "equipment",
      "Equipment fit",
      equipmentMatch
        ? "pass"
        : candidate.equipment.some((item) => item.includes("tanker"))
          ? "partial"
          : "fail",
      8,
      equipmentMatch ? req.equipment : candidate.equipment.join(" · "),
    ),
    criterion(
      candidate,
      "shift",
      "Shift compatibility",
      candidate.shifts.includes(req.shift) ? "pass" : "fail",
      5,
      `${req.shift} required`,
    ),
    criterion(
      candidate,
      "rotation",
      "Rotation compatibility",
      candidate.rotation === req.rotation ? "pass" : "partial",
      4,
      `${candidate.rotation} preference · ${req.rotation} role`,
    ),
    criterion(
      candidate,
      "location",
      "Location / relocation",
      locationFit ? "pass" : "fail",
      4,
      candidate.relocation ? "Open to relocation" : candidate.location,
    ),
    criterion(
      candidate,
      "availability",
      "Start-window fit",
      candidate.availabilityDays <= req.startWithinDays
        ? "pass"
        : candidate.availabilityDays <= req.startWithinDays + 7
          ? "partial"
          : "fail",
      4,
      `Available in ${candidate.availabilityDays} days`,
    ),
    criterion(candidate, "medical", "Medical card", candidate.clearance.medical === "cleared" ? "pass" : candidate.clearance.medical === "failed" ? "fail" : "partial", 0, candidate.clearance.medical === "cleared" ? "Reviewed and current" : "Carrier review required", true),
    criterion(candidate, "mvr", "MVR policy", candidate.clearance.mvr === "cleared" ? "pass" : candidate.clearance.mvr === "failed" ? "fail" : "partial", 0, candidate.clearance.mvr === "cleared" ? "Reviewed against carrier policy" : "Consent or review required", true),
    criterion(candidate, "screening", "Drug screening", candidate.clearance.drugScreen === "cleared" ? "pass" : candidate.clearance.drugScreen === "failed" ? "fail" : "partial", 0, candidate.clearance.drugScreen === "cleared" ? "Carrier-reviewed result" : "Carrier review required", true),
    criterion(candidate, "siteOrientation", "Site orientation", candidate.clearance.siteOrientation === "cleared" ? "pass" : candidate.clearance.siteOrientation === "failed" ? "fail" : "partial", 0, candidate.clearance.siteOrientation === "cleared" ? "Current for demo assignment" : "Required before assignment", true),
  ];

  const score = Math.round(
    criteria.reduce((total, item) => total + item.points, 0),
  );
  const verifiedPoints = criteria
    .filter((item) => item.evidence === "verified")
    .reduce((total, item) => total + item.maxPoints, 0);
  const blockers = criteria
    .filter((item) => item.gate && item.status === "fail")
    .map((item) => item.detail);
  const conditional = criteria.some(
    (item) => item.status === "partial" || item.evidence === "carrier-review",
  );

  return {
    score,
    confidence: Math.round(verifiedPoints),
    verdict: blockers.length
      ? "ineligible"
      : conditional
        ? "conditional"
        : "eligible",
    blockers,
    criteria,
  };
}

export function canAdvanceCandidate(candidate: Candidate, req: Requisition, target: CandidateStage) {
  const match = calculateMatch(candidate, req);
  if (["Conditional Hire", "Cleared", "Assigned"].includes(target) && match.blockers.length > 0) return false;
  if (["Cleared", "Assigned"].includes(target) && !isDeploymentCleared(candidate)) return false;
  return true;
}

export const driverJobs = [
  {
    id: "job-vac-14",
    title: "Vacuum Truck Driver — Nights",
    carrier: homeCarrier.name,
    location: homeCarrier.location,
    pay: "$31–$36/hr",
    rotation: "14/7",
    score: 93,
    reason: "Class A + X · 4 years tanker · night rotation",
  },
  {
    id: "job-water-08",
    title: "Produced Water Hauler",
    carrier: "Prairie Ridge Hauling",
    location: "Williston, ND",
    pay: "$30–$34/hr",
    rotation: "20/10",
    score: 88,
    reason: "Tanker + Bakken · rotation differs",
  },
  {
    id: "job-crude-03",
    title: "Crude Transport Driver",
    carrier: "Frontier Basin Carriers",
    location: "Stanley, ND",
    pay: "$34–$38/hr",
    rotation: "14/7",
    score: 81,
    reason: "Experience fit · crude handling review required",
  },
];

export const capacityUnits: CapacityUnit[] = [
  {
    id: "northline",
    name: "Northline Vacuum Services",
    equipment: "130-bbl vacuum tanker",
    location: "Watford City",
    baseAvailable: 1,
    distance: 18,
    score: 96,
    rate: "$325/load",
    availableWindow: "Tomorrow · 06:00–18:00",
    operatingRadius: 55,
    swdAccess: ["Prairie Bend", "Blue Butte"],
    driverState: "Assigned · verified for onboarding",
    compliance: "Employer/C-TPA verification complete",
    availabilitySource: "Carrier dispatch",
    verifiedAt: "07:42 today",
    expiresAt: "19:42 today",
    publicFleetFootprint: 12,
    dataClass: "verified-operational",
    grade: "A",
  },
  {
    id: "prairie",
    name: "Prairie Ridge Hauling",
    equipment: "130-bbl vacuum tanker",
    location: "Williston",
    baseAvailable: 3,
    distance: 42,
    score: 91,
    rate: "$338/load",
    availableWindow: "Tomorrow · 06:00–18:00",
    operatingRadius: 70,
    swdAccess: ["Prairie Bend", "Trenton South"],
    driverState: "3 assigned · employer verified",
    compliance: "Employer/C-TPA verification complete",
    availabilitySource: "Carrier dispatch",
    verifiedAt: "07:36 today",
    expiresAt: "19:36 today",
    publicFleetFootprint: 18,
    dataClass: "verified-operational",
    grade: "A",
  },
  {
    id: "frontier",
    name: "Frontier Basin Carriers",
    equipment: "130-bbl vacuum tanker",
    location: "Alexander",
    baseAvailable: 4,
    distance: 31,
    score: 89,
    rate: "$330/load",
    availableWindow: "Tomorrow · 06:00–18:00",
    operatingRadius: 60,
    swdAccess: ["Prairie Bend", "Alexander East"],
    driverState: "4 assigned · employer verified",
    compliance: "Employer/C-TPA verification complete",
    availabilitySource: "Carrier dispatch",
    verifiedAt: "07:51 today",
    expiresAt: "19:51 today",
    publicFleetFootprint: 20,
    dataClass: "verified-operational",
    grade: "A",
  },
];

export const historicalMetrics = [
  { label: "2025 Bakken production", value: "416.7M", unit: "barrels", status: "Historical" },
  { label: "Dec. 2025 producing wells", value: "17,146", unit: "wells", status: "Historical" },
  { label: "2025 market activity index", value: "0.943×", unit: "2024 = 1.000", status: "Modeled proxy" },
  { label: "West ND truck-driver LQ", value: "3.12×", unit: "2023 BLS", status: "Historical" },
];

export { radarSnapshots } from "./radar-data.ts";

export const driverMarketSignals = [
  {
    id: "water",
    haulType: "Water hauling",
    compensation: "$26–$29/hr",
    detail: "Observed hourly range in current/recent Bakken public postings.",
    requirements: ["CDL-A", "Tanker", "Oilfield readiness"],
    evidence: "Public job postings",
  },
  {
    id: "tanker",
    haulType: "Tanker / water",
    compensation: "$29–$32/hr",
    detail: "Observed range for tanker and produced-water work.",
    requirements: ["CDL-A", "Tanker", "Rotation fit"],
    evidence: "Public job postings",
  },
  {
    id: "crude",
    haulType: "Crude tanker",
    compensation: "$475–$575/day",
    detail: "Observed daily range across western North Dakota postings.",
    requirements: ["Tanker", "Hazmat", "Winter driving"],
    evidence: "Public job postings",
  },
  {
    id: "specialized",
    haulType: "Specialized Hazmat / OD",
    compensation: "$31–$36/hr",
    detail: "Observed range with housing or per-diem signals.",
    requirements: ["Hazmat", "Tanker", "Doubles / triples"],
    evidence: "Public job postings",
  },
];

export const publicDriverDiscovery = [
  {
    id: "DP001",
    location: "Nebraska",
    qualification: "CDL-A · 8 years publicly stated",
    oilfield: "6 years oilfield · prior Williston experience",
  },
  {
    id: "DP002",
    location: "Arizona",
    qualification: "CDL-A publicly listed",
    oilfield: "Prior Williston work",
  },
  {
    id: "DP003",
    location: "Williston, ND",
    qualification: "CDL status not confirmed",
    oilfield: "Frac / equipment-driver background",
  },
];

export const driverQualificationGraph = [
  "CDL class",
  "Endorsements",
  "Years CDL",
  "Tanker years",
  "Oilfield years",
  "Haul type",
  "Equipment",
  "Winter experience",
  "Bakken experience",
  "Rotation",
  "Relocation",
  "Employer verification",
];
