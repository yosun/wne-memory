// A companion-only capability boundary. WNE validate() and reconstruction remain mandatory.
import { readFileSync } from "node:fs";
export const extension = readFileSync(
  new URL("./realism.md", import.meta.url),
  "utf8",
);
const required =
  "title description materials surfaces objects lights lighting spawn floors walls views mini".split(
    " ",
  );
export function checkEnvelope(body, version) {
  const allowed = new Set([
    ...required,
    ...(version === 2 ? ["fixtures", "programs", "slots"] : []),
  ]);
  const missing = required.filter((k) => !Object.hasOwn(body, k)),
    unknown = Object.keys(body).filter((k) => !allowed.has(k));
  if (missing.length || unknown.length)
    throw Error(
      "Missing fields: " +
        missing.join(", ") +
        "; unexpected fields: " +
        unknown.join(", "),
    );
}
export function featureUsage(r) {
  const used = new Set(r.objects.map((o) => o[1]));
  for (const slots of Object.values(r.slots ?? {}))
    for (const k of slots) used.add(k);
  const surfaces = Object.entries(r.surfaces ?? {})
    .filter(([k]) => used.has(k))
    .map(([, s]) => s);
  const count = (k) => surfaces.filter((s) => s[k]).length;
  return {
    physical: count("physical"),
    layers: count("layer"),
    water: surfaces.filter((s) => s.kind === "water").length,
    area: r.fixtures?.filter((f) => f.type === "area").length ?? 0,
    spot: r.fixtures?.filter((f) => f.type === "spot").length ?? 0,
    meshes: Object.keys(r.programs ?? {}).filter((k) =>
      r.objects.some((o) => o[0] === k),
    ).length,
    atmosphere: [
      "shadow",
      "softness",
      "stars",
      "rays",
      "fogAltitude",
      "fogHeight",
    ].filter((k) => Object.hasOwn(r.lighting ?? {}, k)),
  };
}
