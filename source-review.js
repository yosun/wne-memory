// Offline staging only. This entry point never grants access, mutates a trial or calls a model.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { hash } from "./memory.js";
import { stageExternal } from "./external.js";
const git = (...args) =>
  execFileSync("git", ["-C", "../kit", ...args], {
    encoding: "utf8",
    maxBuffer: 8e6,
  });
const json = (f) => JSON.parse(readFileSync(f));
const out = ".local/inheritance/";
mkdirSync(out, { recursive: true, mode: 0o700 });
const atlas = json(".local/atlas.json");
assert.equal(git("rev-parse", "origin/delivery").trim(), atlas.delivery);
const delivery = JSON.parse(
  git("show", atlas.delivery + ":published/index.json"),
);
const visible = delivery.sites.filter((s) => !s.hidden);
let checked = 0,
  explicit = 0;
function recipeAt(coord, rev, digest) {
  const get = (k) =>
    git("show", `${rev}:worlds/${coord.replace(",", "/")}/${k}`);
  const r = JSON.parse(get("world.json"));
  r.sources = Object.fromEntries(Object.keys(r.hashes).map((k) => [k, get(k)]));
  assert.equal(r.coord, coord);
  assert.equal(hash(r), digest);
  return r;
}
for (const s of visible)
  for (const v of s.records) {
    const r = recipeAt(s.coord, v.rev, v.digest);
    checked++;
    if (r.rights === "CC-BY-4.0") explicit++;
  }
const coord = "1,2",
  revision = "6815d4a892431ab50b00162285e609bf4a474754",
  previous = "e4cbcfbfcadcefb85481b6409230a07ed7d33be9";
const records = visible.find((s) => s.coord === coord).records;
const get = (rev) => {
  const { digest } = records.find((r) => r.rev === rev);
  return recipeAt(coord, rev, digest);
};
const r = get(revision),
  before = get(previous);
git("merge-base", "--is-ancestor", previous, revision);
const changes = [
  ...new Set([...Object.keys(r), ...Object.keys(before)]),
].filter((k) => JSON.stringify(r[k]) !== JSON.stringify(before[k]));
assert.deepEqual(changes, ["citation"]);
assert.equal(r.rights, "CC-BY-4.0");
assert.equal(r.citation.ai[0].model, "GPT-6.3 Astra");
// Bind observations to actual program statements and slots, not render complexity.
const portico = r.programs.Portico;
assert.deepEqual(r.objects[0], ["Portico", "ashlar", 0, 0, 0, 1, 1, 1]);
for (const literal of [
  "let s=z-t;",
  "sash(x,y,-1.25,r,h,n,fan);",
  "b(9+j%2,xx,y-h/2,z-0.09,p-0.075,h-0.06,0.06);",
  "b(6,xx-p/2,y-h/2,z+0.02,0.095,h,0.15);",
  "b(7,xx,y-h*0.5,z-0.03,0.035,h,0.05);",
  "great(0,3.42,8.65,2.54,8);",
  "arc(2,x,y,0.15,r,0.112,0.2,pi,32);",
])
  assert.ok(portico.includes(literal));
assert.deepEqual(r.slots.Portico.slice(6, 11), [
  "frame",
  "steel",
  "night",
  "pane",
  "horizon",
]);
const folder = "../aaa-realism-2026-12-19/";
const capture = json(folder + "evidence/captures-landmark.json");
assert.deepEqual(capture.errors, []);
const frames = Object.entries({
  Arcade:
    "Repeated openings read as recessed bays with projecting supports and fine metal subdivisions.",
  Detail:
    "The pale stepped inner rim turns under the arch; dark framing stands forward of the pane field.",
  Plaza:
    "The central bank reads from across the plaza. Fine subdivisions are not all readable at this distance.",
}).map(([view, observation]) => {
  const rec = capture.log.find((x) => x.view === view);
  assert.equal(
    rec.url,
    `https://worldneverends.com/go/${coord}?rev=${revision}`,
  );
  assert.equal(rec.stats.low, false);
  assert.deepEqual(rec.style, r.style);
  return {
    view,
    pose: rec.pose,
    bytes: readFileSync(folder + "frames/" + rec.id + ".jpg"),
    observation,
    revision,
  };
});
const staged = stageExternal(
  {
    origin: "atlas",
    recipe: r,
    revision,
    expectedDigest: records.find((w) => w.rev === revision).digest,
    contributor: 0,
    frames,
    anchors: [{ index: 0, shape: "Portico" }],
    technique: {
      name: "Window depth hierarchy",
      procedure:
        "Treat each opening as a local section, not a decal. Set glazing behind the wall return; give the fine divider and the primary frame separate front planes and widths. Rebind to the local outward normal and aperture scale. Inspect the reveal, joints and changing overlap in Clay, colour and a short eye-height turn.",
      conditions:
        "Observed on monumental San Francisco portico bays. The authored primary frame front sits 0.11 m forward of the pane front; secondary steel is 0.06 m forward. Derive target offsets from local proportions; these are not universal values.",
      exclusions:
        "No instruction to import an arch, monument, ornaments, palette, source program or dimensions. No evidence for small residential windows, cost or aesthetic gain.",
    },
  },
  atlas,
);
const target = json(".local/craft/5C/v3.recipe"),
  targetDigest = hash(target);
assert.equal(targetDigest, json(".local/craft/5C/v3.tests").recipe);
assert.equal(
  targetDigest,
  json(".local/craft/audit.json").agents["5C"].revisions[2].recipe,
);
const code = readFileSync(".local/craft/5C/v3.txt", "utf8");
assert.ok(code.includes("fx+out*.05,wy,wz,.1,1.25,winW"));
const indexes = target.objects.flatMap(([shape, m, x, y, z, w, h, d], i) =>
  shape === "box" &&
  ["glassDark", "glassLit"].includes(m) &&
  w === 0.1 &&
  h === 1.25 &&
  Math.abs(Math.abs(x) - 2.3) < 1e-6
    ? [i]
    : [],
);
assert.ok(indexes.length);
const study = {
  status: "BLOCKED: awaiting source approval",
  autoRun: false,
  publish: false,
  snapshot: {
    delivery: atlas.delivery,
    generation: delivery.generation,
    sites: visible.length,
    revisions: checked,
    explicitCCBY: explicit,
  },
  ...staged,
  history: {
    previous,
    previousDigest: hash(before),
    changes,
    relationship:
      "Git ancestry only. Both Atlas parent fields are null. No visual change inferred.",
  },
  recipient: {
    title: target.title,
    digest: targetDigest,
    original: "5C/v3",
    route: json(".local/craft/5C/v3.route"),
    candidateWindowIndices: indexes,
    model: "accounts/fireworks/models/deepseek-v4p1-flash-1214",
    provider: "Fireworks via Nexus; must verify again at execution",
  },
  design: {
    pairs: 1,
    shared: "BASELINE.md",
    controls: [
      "checkpoint",
      "seed",
      "shots",
      "walk",
      "renderer",
      "platform pack",
      "cinematographer",
      "two passes",
      "review rubric",
      "budget",
    ],
    priorInputs: ["this reviewed technique only"],
    forbidden: [
      "raw recipe",
      "source frames in agent context",
      "source geometry",
      "earlier trial notes",
      "sibling output",
      "model-generated instructions",
    ],
  },
};
writeFileSync(out + "candidate.json", JSON.stringify(study, null, 2), {
  mode: 0o600,
});
console.log(study.snapshot, study.status, staged.reviewDigest, indexes.length);
