import { preparePlay } from "./.local/src/player.js";
import { navigatorFor } from "./.local/src/motion.js";
const $ = (id) => document.getElementById(id),
  get = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw Error("Not available");
    return r.json();
  };
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const detail = (name, data) =>
  `<details><summary>${name}</summary><pre>${esc(JSON.stringify(data, null, 2))}</pre></details>`;
const report = await get("/report"),
  { manifest: m, branches, lamp } = report;
$("brief").textContent = m.brief;
const titles = [
  "Learn the route",
  "Manual placement",
  "Repair the transfer",
  "Reuse the correction",
];
let world,
  recipe,
  nav,
  controller,
  walking = false,
  pose,
  reviewing = false,
  index = 2;
function draw() {
  if (!world) return;
  const { r, c } = world;
  const [x, y, z, yaw, pitch] = pose;
  c.position.set(x, y, z);
  c.rotation.set(pitch, yaw, 0, "YXZ");
  c.aspect = 1.62;
  c.fov = pose === recipe.views.Entrance ? 72 : 62;
  c.updateProjectionMatrix();
  world.draw(3.93, false, false, performance.now());
}
function still(i) {
  if (!recipe) return;
  walking = false;
  $("walk").textContent = "Walk";
  pose = recipe.views[["Entrance", "Contact", "Oblique"][i]];
  draw();
}
for (const [i, id] of ["entrance", "contact", "oblique"].entries())
  $(id).onclick = () => still(i);
function step(d) {
  if (!nav) return;
  nav.traverse([
    [
      recipe.spawn[0] - Math.sin(recipe.spawn[3]) * d,
      recipe.spawn[2] - Math.cos(recipe.spawn[3]) * d,
    ],
  ]);
  pose = nav.pose();
  draw();
}
let distance = 0;
// Opt-in local measurement only. No frame-rate inference from draw timings.
if (location.search === "?measure")
  window.measure = () => {
    const gl = world.r.getContext(),
      pixel = new Uint8Array(4),
      samples = [];
    for (let i = -5; i < 30; i++) {
      const start = performance.now();
      step((i + 5) * 0.48);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      if (i >= 0) samples.push(performance.now() - start);
    }
    samples.sort((a, b) => a - b);
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown",
      resolution: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      warmup: 5,
      samples,
      median: (samples[14] + samples[15]) / 2,
      p95: samples[28],
      metric:
        "navigation + draw + synchronized pixel readback, ms; excludes presentation",
    };
  };

$("walk").onclick = () => {
  if (!nav) return;
  if (walking) {
    walking = false;
    $("walk").textContent = "Resume";
    return;
  }
  if (distance >= 17) distance = 0;
  walking = true;
  $("walk").textContent = "Pause";
  let prev = performance.now();
  function tick(t) {
    if (!walking) return;
    distance = Math.min(17, distance + 0.002 * Math.min(t - prev, 120));
    prev = t;
    step(distance);
    if (distance < 17) requestAnimationFrame(tick);
    else {
      walking = false;
      $("walk").textContent = "Walk";
    }
  }
  requestAnimationFrame(tick);
};
window.onkeydown = (e) => {
  if (
    !world ||
    $("demo").hidden ||
    /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
  )
    return;
  if ("123".includes(e.key)) still(+e.key - 1);
  if (["w", "s"].includes(e.key)) {
    distance = Math.max(
      0,
      Math.min(17, distance + (e.key === "w" ? 0.45 : -0.45)),
    );
    step(distance);
  }
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    pose = [...pose];
    pose[3] += e.key === "ArrowLeft" ? 0.12 : -0.12;
    draw();
  }
};
async function load(i) {
  index = i;
  walking = false;
  distance = 0;
  controller?.abort();
  world?.dispose();
  world = nav = recipe = null;
  const ctrl = (controller = new AbortController());
  $("status").textContent = "Building…";
  $("walk").textContent = "Walk";
  $("error").textContent = "";
  const b = branches[i],
    a = b.attempts.at(-1),
    r = a.result,
    fail = b.attempts.length > 1 ? b.attempts[0] : null;
  if (!reviewing) {
    $("tabs").innerHTML = branches
      .map(
        ({ config: c }, k) =>
          `<button class="${i === k ? "active" : ""}"><small>0${k + 1} / ${c.branchId} · ${c.route}</small>${titles[k]}</button>`,
      )
      .join("");
    [...$("tabs").children].forEach((el, k) => (el.onclick = () => load(k)));
    $("info").innerHTML =
      `<small>${b.config.policy} · ${b.config.route}</small><h2>${titles[i]}</h2><p>${b.root.concept.layout}. ${b.root.concept.focus}. ${b.root.concept.lighting}.</p>${fail ? "<article class=warn><strong>Seeded control · Failed</strong><br>Copied yaw crosses the strip by " + (-fail.result.trace[0].margin).toFixed(2) + " m. Not a model error.</article>" : ""}<article><strong>Geometry · Passed</strong><br>3 supported bases · ${r.trace[0].margin.toFixed(2)} m clear margin<br>${r.walk.steps} walk checkpoints · ${r.placements} placements</article><article><strong>Visual review · Pending</strong><br>Cost unknown · No accepted creations</article>${detail("Committed concept", b.root)}${detail("Inherited evidence", b.inherited)}${detail("Recipe changes & tests", b.attempts)}`;
    $("logs").innerHTML =
      `<p>Streetlight · ${esc(lamp.authors.join(", "))}, <a href="${esc(lamp.sourceUrl)}">${esc(lamp.credit)}</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. New placement and lighting.</p>${detail("Delivery log", [...(i === 1 || i === 2 ? report.rootEvents : []), ...b.events])}${detail("Run manifest", m)}${detail("Cost ledger", report.ledger)}`;
  }
  try {
    const rec = await get("/scene?i=" + i);
    if (ctrl.signal.aborted) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", "WNE quay · Walk with W and S");
    document.querySelector("canvas").replaceWith(canvas);
    const prepared = await preparePlay(rec, ctrl.signal, undefined, { canvas });
    world = prepared.world;
    world.r.setDrawingBufferSize(1296, 800, 1);
    recipe = rec;
    nav = navigatorFor(rec);
    still(0);
    $("status").textContent = "WNE · WebGL 2";
  } catch (e) {
    if (!ctrl.signal.aborted) {
      console.error(e);
      $("error").textContent = e.message;
      $("status").textContent = "Unavailable";
    }
  }
}
$("search").onsubmit = async (e) => {
  e?.preventDefault();
  const { candidates } = await get(
    "/search?q=" + encodeURIComponent($("query").value),
  );
  $("count").textContent =
    `Generation ${m.generation} · ${m.visible} sites · ${m.expected - m.gaps.length} verified revisions`;
  const link = (w) =>
    `<a href="${esc(w.url)}" target=_blank rel=noopener>Open ${esc([w.view, w.variant].filter(Boolean).join(" / "))} ↗</a> · <code>${w.rev}</code>`;
  $("results").innerHTML =
    candidates
      .map(
        (w) =>
          `<article><h2>${esc(w.title)}</h2>${link(w)}<p>${esc(w.gaps.join(" "))} ${w.remaining === null ? "" : w.remaining.toLocaleString() + " placements available · Renderability unverified"}</p>${esc(w.action)} · ${esc(w.rights)}${w.versions.length ? `<details><summary>Compare versions</summary>${w.versions.map(link).join("<br>")}</details>` : ""}</article>`,
      )
      .join("") || "No match. Start fresh or revise your requirements.";
};
function mode(id) {
  walking = false;
  $("atlas").hidden = id !== "discover";
  $("demo").hidden = id === "discover";
  reviewing = id === "review";
  $("intro").hidden = $("logs").hidden = reviewing;
  for (const el of document.querySelectorAll("nav button"))
    el.classList.toggle("active", el.id === id);
  if (id === "discover") return $("search").onsubmit();
  if (!reviewing) return load(2);
  const i = 1 + (crypto.getRandomValues(new Uint8Array(1))[0] % 2);
  $("info").innerHTML =
    `<h2>Review a scene</h2><p>${m.brief}</p><form id=rating>${["Fidelity", "Composition", "Materials", "Lighting", "Motion", "Contact", "Verdict"].map((k) => `<label>${k} <select name=${k} required><option value="">Choose</option>${(k === "Verdict" ? ["Pass", "Fail"] : [1, 2, 3, 4, 5]).map((v) => `<option>${v}</option>`).join("")}</select></label>`).join("")}<textarea name=notes required placeholder=Observations></textarea><button>Save local assessment</button></form>`;
  $("rating").onsubmit = async (e) => {
    e.preventDefault();
    const r = await fetch("/rating", {
      method: "POST",
      body: JSON.stringify({
        i,
        ...Object.fromEntries(new FormData(e.target)),
      }),
    });
    if (r.ok)
      $("info").textContent =
        "Saved for " +
        branches[i].config.branchId +
        ". Not an independent acceptance decision.";
  };
  load(i);
}
for (const id of ["discover", "pilot", "review"])
  $(id).onclick = () => mode(id);
mode(location.hash === "#review" ? "review" : "pilot");
