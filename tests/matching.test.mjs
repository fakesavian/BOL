import assert from "node:assert/strict";
import test from "node:test";

import {
  canAdvanceCandidate,
  calculateMatch,
  defaultRequisition,
  driverMarketSignals,
  publicDriverDiscovery,
  seedCandidates,
} from "../lib/bol-data.ts";


test("required endorsements remain hard gates", () => {
  const candidate = seedCandidates.find((item) => item.id === "cand-elena");
  const match = calculateMatch(candidate, defaultRequisition);

  assert.equal(match.verdict, "ineligible");
  assert.deepEqual(match.blockers, ["Missing Hazmat and X"]);
  assert.ok(match.criteria.find((item) => item.key === "endorsements")?.gate);
});

test("driver research remains observation-only until consent", () => {
  assert.equal(driverMarketSignals.length, 4);
  assert.equal(publicDriverDiscovery.length, 3);
  assert.ok(publicDriverDiscovery.every((driver) => !Object.hasOwn(driver, "availability")));
  assert.ok(driverMarketSignals.every((signal) => signal.evidence === "Public job postings"));
});

test("a fully compatible candidate receives an explainable eligible result", () => {
  const seeded = seedCandidates.find((item) => item.id === "cand-ava");
  const candidate = { ...seeded, clearance: { medical: "cleared", mvr: "cleared", drugScreen: "cleared", siteOrientation: "cleared" }, verifiedKeys: [...seeded.verifiedKeys, "medical", "screening", "siteOrientation"] };
  const match = calculateMatch(candidate, defaultRequisition);

  assert.equal(match.score, 100);
  assert.equal(match.verdict, "eligible");
  assert.equal(match.criteria.reduce((sum, item) => sum + item.maxPoints, 0), 100);
  assert.equal(match.blockers.length, 0);
});

test("pending deployment evidence keeps a strong candidate conditional", () => {
  const candidate = seedCandidates.find((item) => item.id === "cand-ava");
  const match = calculateMatch(candidate, defaultRequisition);

  assert.equal(match.score, 100);
  assert.equal(match.verdict, "conditional");
  assert.equal(match.criteria.find((item) => item.key === "medical")?.status, "partial");
});

test("a missing hard endorsement can never advance into assignment", () => {
  const seeded = seedCandidates.find((item) => item.id === "cand-elena");
  const candidate = { ...seeded, clearance: { medical: "cleared", mvr: "cleared", drugScreen: "cleared", siteOrientation: "cleared" } };

  assert.equal(canAdvanceCandidate(candidate, defaultRequisition, "Conditional Hire"), false);
  assert.equal(canAdvanceCandidate(candidate, defaultRequisition, "Cleared"), false);
  assert.equal(canAdvanceCandidate(candidate, defaultRequisition, "Assigned"), false);
});

test("preferred Bakken experience can lower fit without becoming a blocker", () => {
  const candidate = seedCandidates.find((item) => item.id === "cand-mason");
  const match = calculateMatch(candidate, defaultRequisition);

  assert.equal(match.verdict, "conditional");
  assert.equal(match.blockers.length, 0);
  assert.equal(match.criteria.find((item) => item.key === "bakkenYears")?.status, "partial");
  assert.ok(match.score < 100);
});
