import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";


async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the BOL product narrative and demo shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>BOL — The Operating Network for Bakken Logistics · BOL<\/title>/i);
  // "visible" is wrapped in an <em> that carries the accent colour.
  assert.match(html.replace(/<\/?em>/g, ""), /The Bakken moves when capacity is visible\./);
  assert.match(html, /Put qualified drivers into revenue-ready Bakken trucks\./);
  assert.match(html, /Bakken Radar/);
  assert.match(html, /Capacity Exchange/);
  assert.match(html, /Every barrel creates a logistics decision\./);
  assert.match(html, /Production is not trucking demand\./);
  assert.match(html, /Synthetic operational data/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
});

test("removes the disposable starter and keeps provenance language in source", async () => {
  const [page, experience, radar, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/BolExperience.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/BakkenRadar.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /<BolExperience \/>/);
  assert.match(experience, /Modeled \/ demo/);
  assert.match(experience, /No government or live screening integrations/);
  assert.match(experience, /Simulated marketplace/);
  // The water model and its provenance rule live in the Radar product itself.
  assert.match(radar, /Expected Truckable Water/);
  assert.match(radar, /never silently become marketplace availability/);
  assert.match(radar, /North Dakota DMR/);
  assert.match(radar, /FMCSA/);
  assert.match(experience, /never become marketplace supply/);
  assert.match(experience, /Commercial eligibility verification is pending/);
  assert.match(experience, /Capacity Unit/);
  assert.match(experience, /Availability unknown/);
  assert.match(experience, /does not scrape, store or infer protected Clearinghouse status/);
  assert.match(experience, /Modeled operating example/);
  assert.match(experience, /Public fleet footprint/);
  assert.match(experience, /Verified available capacity/);
  assert.doesNotMatch(experience, /bol-demo\.com/);
  assert.doesNotMatch(experience, /retained placements \/ year/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("../app/_sites-preview/", import.meta.url)));
});
