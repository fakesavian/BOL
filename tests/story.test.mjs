import assert from "node:assert/strict";
import test from "node:test";

import { capacityUnits, homeCarrier } from "../lib/bol-data.ts";
import { carrierCapacities } from "../lib/radar-data.ts";
import {
  BARRELS_PER_LOAD,
  fieldSequence,
  sceneAt,
  sequences,
  storyMetrics,
  truckableLoads,
} from "../lib/story.ts";

// A 4-scene sequence: 400vh of container behind a 100vh stage means 300vh of
// travel, so each scene owns 75vh of scrolling.
const CONTAINER = 2880;
const STAGE = 720;
const SCENES = 4;
const at = (top) => sceneAt(top, CONTAINER, STAGE, SCENES);

test("scene progress is clamped outside the pinned range", () => {
  // Above the sequence: the container top is still below the viewport top.
  assert.deepEqual(at(500), { progress: 0, index: 0, sceneProgress: 0 });
  // Scrolled past the end.
  const past = at(-99999);
  assert.equal(past.progress, 1);
  assert.equal(past.index, SCENES - 1);
});

test("each scene owns an equal share of the travel", () => {
  const travel = CONTAINER - STAGE;
  for (let scene = 0; scene < SCENES; scene += 1) {
    const start = at(-(travel * scene) / SCENES);
    assert.equal(start.index, scene, `scene ${scene} should begin its own slice`);
    assert.ok(start.sceneProgress < 0.001);

    const middle = at(-(travel * (scene + 0.5)) / SCENES);
    assert.equal(middle.index, scene);
    assert.ok(Math.abs(middle.sceneProgress - 0.5) < 0.001);
  }
});

test("progress is positional, so scrolling back reproduces earlier scenes exactly", () => {
  const forward = [0, -300, -900, -1600, -2100].map((top) => at(top));
  const backward = [-2100, -1600, -900, -300, 0].map((top) => at(top)).reverse();
  assert.deepEqual(backward, forward);
});

test("a container shorter than its stage never divides by zero", () => {
  assert.deepEqual(sceneAt(-10, 400, 720, 3), { progress: 0, index: 0, sceneProgress: 0 });
});

test("cinematic scenes quote the same water model Radar defends", () => {
  const filter = fieldSequence.scenes.find((scene) => scene.id === "filter");
  const values = filter.rows.map((row) => row.value);

  assert.deepEqual(values, [
    storyMetrics.totalProducedWater.toLocaleString("en-US"),
    storyMetrics.estimatedPipelineCapture.toLocaleString("en-US"),
    storyMetrics.estimatedNonTruckDisposal.toLocaleString("en-US"),
  ]);

  // The subtraction the scene shows has to actually reconcile.
  assert.equal(
    storyMetrics.totalProducedWater - storyMetrics.estimatedPipelineCapture - storyMetrics.estimatedNonTruckDisposal,
    storyMetrics.estimatedTruckableWater,
  );
  assert.equal(truckableLoads, Math.round(storyMetrics.estimatedTruckableWater / BARRELS_PER_LOAD));
});

test("one carrier identity spans Workforce, Radar and Exchange", () => {
  const radarRecord = carrierCapacities.find((carrier) => carrier.carrierId === homeCarrier.radarCarrierId);
  const exchangeRecord = capacityUnits.find((unit) => unit.id === homeCarrier.exchangeUnitId);

  assert.ok(radarRecord, "the home carrier must exist in Radar verified capacity");
  assert.ok(exchangeRecord, "the home carrier must exist as a marketplace Capacity Unit");
  assert.equal(radarRecord.carrierName, homeCarrier.name);
  assert.equal(exchangeRecord.name, homeCarrier.name);
});

test("every scene carries a plate and an index", () => {
  const indexes = sequences.flatMap((sequence) => sequence.scenes).map((scene) => scene.index);
  assert.deepEqual(indexes, ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11"]);

  for (const sequence of sequences) {
    for (const scene of sequence.scenes) {
      assert.match(scene.plate, /^\/media\/.+\.webp$/, `${scene.id} needs a media plate`);
      assert.ok(scene.plateAlt.length > 20, `${scene.id} needs descriptive alt text`);
    }
  }
});
