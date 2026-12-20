import { validate } from "./.local/validate.mjs";
import example from "./.local/public/example.json" with { type: "json" };
import { resolveAssets } from "./.local/server/geo-catalog.mjs";
import { materializeAssets } from "./.local/server/materialize-assets.mjs";
import { navigatorFor } from "./.local/src/motion.js";
import { buildForms } from "./.local/engine/node.js";
import { hash } from "./.local/server/recipe-digest.mjs";
import { readFileSync } from "node:fs";
export const routes = {
  east: [1, 0, 0],
  north: [0, -1, 0.45],
  west: [-1, 0, 0.86],
};
const point = ([x, z, h], s, l = 0, y = 0) => [
  x * s - z * l,
  h + y,
  z * s + x * l,
];
export function place(route, { stations, side, offset, clearWidthM }, lamp) {
  if (
    !Object.hasOwn(routes, route) ||
    !["left", "right"].includes(side) ||
    !Number.isFinite(offset) ||
    offset <= 0 ||
    offset > 2 ||
    clearWidthM !== 2 ||
    !Array.isArray(stations) ||
    stations.length !== 3 ||
    !stations.every((s) => Number.isFinite(s) && s >= 0 && s <= 18)
  )
    throw Error("invalid_parameters");
  const { id, rev, digest } = lamp,
    [x, z] = routes[route];
  return stations.map((s) => ({
    id,
    rev,
    digest,
    position: point(routes[route], s, side === "right" ? offset : -offset),
    yaw: Math.atan2(-z, x),
  }));
}
export function check(route, assets) {
  const [x, z, h] = routes[route];
  const trace = assets.map(({ position: [a, b, c], yaw }) => {
    const s = a * x + c * z,
      l = c * x - a * z,
      t = yaw - Math.atan2(-z, x),
      u = Math.abs(Math.sin(t)),
      v = Math.abs(Math.cos(t)),
      w = 0.93 * u + 0.26 * v,
      d = 0.93 * v + 0.26 * u;
    return {
      s,
      l,
      d,
      w,
      heightError: Math.abs(b - h),
      margin: Math.abs(l) - w - 1,
      edge: Math.min(s - d, 18 - s - d, 2 - Math.abs(l) - w),
    };
  });
  const tests = {
    three: trace.length === 3,
    contact: trace.every((p) => p.heightError <= 0.01),
    supported: trace.every((p) => p.edge >= 0),
    strip: trace.every((p) => p.margin >= 0),
    oneSide: trace.every((p) => p.l * trace[0].l > 0),
    separated: trace.every((p, i) =>
      trace
        .slice(0, i)
        .every(
          (q) =>
            Math.abs(p.s - q.s) >= p.d + q.d ||
            Math.abs(p.l - q.l) >= p.w + q.w,
        ),
    ),
  };
  return { tests, trace, pass: Object.values(tests).every(Boolean) };
}
export async function build(route, assets, lamp) {
  const source = JSON.parse(readFileSync(".local/source.json"));
  const { coord, rev, digest } = lamp;
  if ((await hash(source)) !== digest) throw Error("pin_mismatch");
  const selected = await resolveAssets(
    {
      [coord]: { head: rev, records: { [rev]: { rev, digest, meta: source } } },
    },
    assets,
    async () => source,
  );
  const r = routes[route],
    [x, z, h] = r,
    at = (...p) => point(r, ...p),
    yaw = Math.atan2(-x, -z),
    objects = [];
  function box(m, s, l, y, w, a, d) {
    objects.push(["box", m, ...at(s, l, y), z ? w : d, a, z ? d : w]);
  }
  box("sea", 16, 0, -1.15 - h, 145, 0.2, 140);
  box("clay", 9, 0, -0.78, 4, 1.4, 18);
  for (let i = 0; i < 36; i++) {
    box("stone", i * 0.5 + 0.25, 0, -0.04, 3.6, 0.08, 0.492);
    for (let side of [-1, 1]) {
      box("rim", i * 0.5 + 0.25, 1.9 * side, -0.09, 0.4, 0.18, 0.495);
      if (i % 3 === 0)
        box("gold", i * 0.5 + 0.25, 1.81 * side, 0.004, 0.022, 0.009, 0.42);
    }
  }
  for (let i = -13; i <= 13; i++) {
    const a = 4 + Math.abs(Math.sin(i * 47 + h)) * 10 + (i === 2 ? 9 : 0),
      l = i * 3.35,
      s = 33 + 4 * Math.cos(i * 7);
    box("tower", s, l, a / 2 - 1, 3, a, 4);
    for (let k of [-1, 1])
      box("rim", s - 2.07, l + k * 1.4, a / 2 - 1, 0.13, a, 0.22);
    if (i % 3 === 0) {
      box("tower", s, l, a + 0.4, 1.6, 2.8, 2);
      box("gold", s, l, a + 1.85, 1.7, 0.12, 2.1);
      box("rim", s, l, a + 3, 0.08, 2.3, 0.08);
    }
    box("rim", s, l, a - 0.8, 2, 0.4, 3);
    for (let j = 0; j < a - 2; j++)
      for (let k = -1; k <= 1; k++)
        if (Math.cos(i * 8 + j * 17 + k) > 0.15)
          box("gold", s - 2.01, l + k * 0.92, j + 0.25, 0.69, 0.34, 0.04);
  }
  const base = await validate({
    ...example,
    title: "Meridian Quay",
    description:
      "A basalt pier and a skyline of stepped lantern towers at dusk.",
    credit:
      "WNE Memory · Yosun Chang, Ferry Building study with OpenAI Codex · CC BY 4.0 · repositioned streetlights and new lighting",
    rights: "Local study only. Streetlight: CC BY 4.0.",
    citation: {
      year: 2026,
      ai: [
        {
          name: "OpenAI Codex",
          model: "nexus/auto",
          role: "Quay geometry, placement and lighting",
        },
      ],
    },
    lighting: { preset: "dusk", contact: 125, bloom: 68 },
    surfaces: {
      ...example.surfaces,
      sea: {
        kind: "water",
        scale: 1,
        bump: 0,
        metalness: 0.12,
        roughness: 0.3,
      },
    },
    materials: {
      stone: "#b4a299",
      clay: "#463841",
      sea: "#29516a",
      rim: "#52495a",
      tower: "#494863",
      gold: ["#ffb066", 2],
    },
    objects,
    spawn: [...at(0.45), yaw, 0.12],
    views: {
      Entrance: [...at(-1.65, -0.75, 1.95), yaw - 0.18, 0.18],
      Contact: [...at(1.7, -0.65, 1.15), yaw - 0.83, -0.26],
      Oblique: [...at(-3, -7, 4), yaw - 0.56, -0.14],
    },
    mini: [...at(9), 28, 0.7, 0.3],
    walls: [],
    floors: [[9 * x, 9 * z, x ? 18 : 4, x ? 4 : 18, h]],
    environment: {
      sky: "#9b91bc",
      sun: "#ff9966",
      haze: 0.013,
      ambient: 0.75,
      exposure: 1,
    },
    style: { preset: "cinematic", version: 1, palette: "original" },
  });
  const recipe = await validate(
    await materializeAssets(
      {
        ...base,
        lights: assets.map(({ position: [a, b, c] }) => [
          a,
          b + 4.7,
          c,
          "#ffbd7d",
          65,
          8,
        ]),
        walls: assets.map(({ position: [a, b, c] }) => [
          a,
          c,
          0.38,
          0.38,
          b,
          b + 5,
        ]),
      },
      selected,
      { alignSeed: true },
    ),
  );
  const parts = await buildForms(recipe.sources[recipe.entry], recipe);
  const meshes = new Map(parts.map((part) => [part.name, part]));
  const triangles = recipe.objects.reduce(
    (n, [name]) => n + meshes.get(name).index.length / 3,
    0,
  );
  const mesh = meshes.get(recipe.objects.at(-1)[0]);
  const bounds = lamp.bounds.map((_, i) => {
    const values = mesh.position.filter((v, j) => j % 3 === i % 3);
    return i < 3 ? Math.min(...values) : Math.max(...values);
  });
  if (
    bounds.some((b, i) => (i < 3 ? b < lamp.bounds[i] : b > lamp.bounds[i])) ||
    mesh.index.length / 3 !== 984 ||
    triangles > 1400000
  )
    throw Error("geometry_mismatch");
  const nav = navigatorFor(recipe),
    walk = nav.traverse(
      Array.from({ length: 34 }, (_, i) => [
        (i + 2) * 0.5 * x,
        (i + 2) * 0.5 * z,
      ]),
    );
  return {
    recipe,
    bounds,
    triangles,
    addedTriangles: (assets.length * mesh.index.length) / 3,
    walk: { ...walk, walking: !nav.fly },
    forms: parts.length,
    placements: recipe.objects.length,
    changed: Object.keys(recipe).filter(
      (k) => JSON.stringify(recipe[k]) !== JSON.stringify(base[k]),
    ),
  };
}
