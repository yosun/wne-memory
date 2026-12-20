import { execFileSync } from "node:child_process";
import { writeFileSync, renameSync } from "node:fs";
import { hash } from "./.local/server/recipe-digest.mjs";
const git = (...args) =>
  execFileSync("git", ["-C", "../kit", ...args], {
    encoding: "utf8",
    maxBuffer: 8e6,
  });
git("fetch", "origin", "delivery", "main");
const delivery = git("rev-parse", "origin/delivery").trim();
const { generation, sites } = JSON.parse(
  git("show", delivery + ":published/index.json"),
);
const visible = sites.filter((s) => !s.hidden),
  worlds = [],
  gaps = [];
let source;
for (const { coord, head, records } of visible)
  for (const { rev, digest, parent } of records) {
    try {
      const read = (name) =>
        git("show", `${rev}:worlds/${coord.replace(",", "/")}/${name}`);
      const r = JSON.parse(read("world.json"));
      r.sources = Object.fromEntries(
        Object.keys(r.hashes).map((k) => [k, read(k)]),
      );
      if (r.coord !== coord || (await hash(r)) !== digest)
        throw Error("digest mismatch");
      const { title, description, credit, rights, engine, units } = r;
      worlds.push({
        coord,
        head,
        rev,
        digest,
        parent,
        title,
        description,
        credit,
        rights,
        engine,
        units,
        views: Object.keys(r.views),
        variants: Object.keys(r.variants || {}),
        placements: r.objects.length,
        programs: Object.keys(r.programs || {}),
      });
      if (rev === "6815d4a892431ab50b00162285e609bf4a474754") source = r;
    } catch (e) {
      gaps.push({ coord, rev, error: e.message.slice(0, 60) });
    }
  }
const snapshot = {
  delivery,
  generation,
  visible: visible.length,
  expected: visible.flatMap((s) => s.records).length,
  worlds,
  gaps,
};
console.log(generation, visible.length, worlds.length, gaps.slice(0, 3));
const { assets } = JSON.parse(
  execFileSync("curl", [
    "-fsS",
    "https://worldneverends.com/api/assets?q=streetlight",
  ]),
);
const lamp = assets.find((a) => a.id === "sf/streetlight");
if (
  !source ||
  lamp.rev !== "6815d4a892431ab50b00162285e609bf4a474754" ||
  lamp.digest !==
    "9472971f6d68dfcc2ee7d021dcaeb7faa27ddb050541495627f5df1c12ecf9a3" ||
  lamp.rights !== "CC-BY-4.0" ||
  JSON.stringify(lamp.bounds) !== "[-0.93,0,-0.26,0.93,6.46,0.26]"
)
  throw Error("Unavailable asset");
writeFileSync(".local/source.json", JSON.stringify(source));
writeFileSync(".local/new", JSON.stringify({ ...snapshot, lamp }));
renameSync(".local/new", ".local/atlas.json");
