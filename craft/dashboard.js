const $ = (s) => document.querySelector(s),
  root = $("#root"),
  d = await (await fetch("/data")).json(),
  { blind, briefs, labels, agents = {}, reviews = [] } = d;
const places = ["Observatory", "Glasshouse", "Terminus", "Archive", "Festival"],
  shots = {
    Entrance: "Entrance",
    Contact: "Close",
    Oblique: "Oblique",
    left: "Turn −",
    right: "Turn +",
    turn: "Motion",
    play: "Explore 3D",
  };
const esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  pretty = (x) => esc(typeof x === "string" ? x : JSON.stringify(x, null, 2)),
  fold = (name, x) =>
    `<details><summary>${esc(name)}</summary><pre>${pretty(x)}</pre></details>`,
  num = (n) => n?.toLocaleString("en-US") ?? "—",
  usd = (n) => "$" + n.toFixed(4),
  rev = (a) => agents[a]?.revisions?.[agents[a].selected - 1],
  ready = (i) =>
    blind
      ? d.ready[i - 1]
      : !!(agents[i + "M"]?.selected && agents[i + "C"]?.selected),
  name = (a) => (a.endsWith("M") ? "Enabled" : "Independent"),
  list = Object.keys(agents).filter((a) => agents[a].selected),
  avg = (x) => (x.length ? x.reduce((p, n) => p + n, 0) / x.length : null),
  score = (a) =>
    avg(
      reviews.flatMap((r) => (r.scores[a] ? Object.values(r.scores[a]) : [])),
    )?.toFixed(2) ?? "Pending";
let gen = 1,
  tab = blind ? "Review" : "Worlds",
  shot = "Entrance",
  arm = "M",
  before = 1,
  after = 1;
const nav = $("#nav");
const query = new URLSearchParams(location.search);
if (ready(+query.get("pair"))) gen = Number(query.get("pair"));
if (!blind) {
  if (
    ["Results", "Revisions", "Lineage", "Worlds", "Cross-model"].includes(
      query.get("view"),
    )
  )
    tab = query.get("view");
  if (query.get("arm") === "C") arm = "C";
  before = after = 0;
}
if (
  Object.hasOwn(shots, query.get("shot")) &&
  !(tab === "Revisions" && ["turn", "play"].includes(query.get("shot")))
)
  shot = query.get("shot");
function bookmark() {
  const params = new URLSearchParams({ pair: gen, shot });
  if (!blind) {
    params.set("view", tab);
    params.set("arm", arm);
  }
  history.replaceState(null, "", "?" + params);
}
function tabs() {
  return `<div class=tabs>${places.map((p, i) => `<button data-g=${i + 1} class="${gen === i + 1 ? "active" : ""}" ${!ready(i + 1) ? "disabled" : ""}><b>0${i + 1}</b>${p}</button>`).join("")}</div>`;
}
function metrics(items) {
  return `<div class=stats>${items.map(([l, v]) => `<div><small>${l}</small><div class=value>${v}</div></div>`).join("")}</div>`;
}
function media(a, v = "final", type = shot) {
  let url = `/${a}/${v}/${type}`;
  return `<div class=frame>${type === "play" ? `<iframe title="Walk through ${a}" src="${url}"></iframe>` : type === "turn" ? `<video controls playsinline muted preload=metadata src="${url}"></video>` : `<img src="${url}" alt="${esc(a)} · ${shots[type]}" onerror="this.replaceWith('No rendered frame')">`}</div>`;
}
function controls(only = false) {
  return `<div class=shots>${Object.keys(shots)
    .filter((k) => !only || !["turn", "play"].includes(k))
    .map(
      (k) =>
        `<button data-shot=${k} class="${shot === k ? "active" : ""}">${shots[k]}</button>`,
    )
    .join(
      "",
    )}${shot === "turn" ? "<button id=sync>Play together</button>" : ""}</div>`;
}
function framePair() {
  return ["A", "B"]
    .map((side, i) => {
      const a = gen + (blind ? side : ["C", "M"][i]),
        r = agents[a],
        v = rev(a);
      return `<section><div class=row><h3>${blind ? "Study " + side : esc(r.title)}</h3>${blind ? "" : `<small class=tag>${name(a)}</small>`}</div>${media(a)}${blind ? "" : `<p>${v?.pass ? "Sampled route passed" : "Checks incomplete or failed"} · ${v?.summary?.length?.toFixed(1) ?? "—"} m · ${num(v?.summary?.placements)} objects · ${usd(r.usd)}</p>`}</section>`;
    })
    .join("");
}
function review() {
  return `<form id=form><h2>Independent assessment</h2><p>Review the stills, motion and playable scene before scoring. 1 = poor, 3 = credible but uneven, 5 = outstanding production quality. Use a fresh reviewer who has not read the findings. Both worlds share a 24 m minimum walking route and a two-metre clearance target.</p><div class=pair>${["A", "B"].map((s) => `<article><h3>Study ${s}</h3>${labels.map((l) => `<label>${l}<select required name="${s + l}"><option value="">–</option>${[1, 2, 3, 4, 5].map((i) => `<option>${i}</option>`).join("")}</select></label>`).join("")}</article>`).join("")}</div><textarea name=note required placeholder="What did you observe? Include navigation or motion issues."></textarea><button class=cta>Submit pair locally</button></form>`;
}
function worlds() {
  return `<div class=eyebrow>${blind ? "Anonymous evaluation" : "Operator view · conditions visible"} / Pair 0${gen}</div><h1>${esc(briefs[gen - 1].split(".")[0])}</h1>${tabs()}<div class=row><div id=controls>${controls()}</div><small>1296 × 800 · 65° vertical</small></div><div id=frames class=pair>${ready(gen) ? framePair() : "Pending"}</div><p id=hint>Explore: click inside a scene, press R to enter walk mode. Use WASD to move, drag or use arrows to look. Keys 1–3 select stills.</p>${blind ? review() : `<div class=bar><button data-nav=Revisions>Inspect revisions →</button><button data-nav=Lineage>Follow memory →</button><a href="http://127.0.0.1:4335/" target=_blank>Blind study ↗</a></div>${fold("Full brief", briefs[gen - 1])}`}`;
}
function revisions() {
  const a = gen + arm,
    r = agents[a],
    versions = r.revisions,
    rendered = versions
      .map((v, i) => (v.summary?.rendered ? i + 1 : 0))
      .filter(Boolean);
  if (!rendered.includes(before)) before = rendered[0];
  if (!rendered.includes(after)) after = rendered.at(-1);
  const va = versions[before - 1],
    vb = versions[after - 1];
  const column = (i, side) =>
    `<section><div class=row><h3>${side === "before" ? "Earlier" : "Later"}</h3><select id=${side}>${rendered.map((k) => `<option value=${k} ${i === k ? "selected" : ""}>Revision ${k} ${k === r.selected ? "· selected" : ""}</option>`).join("")}</select></div>${media(a, "v" + i)}<p>${versions[i - 1]?.pass ? "Passed" : "Flagged"} · ${num(versions[i - 1]?.summary?.placements)} objects · ${num(versions[i - 1]?.summary?.mesh?.blocked)} obstruction samples</p></section>`;
  return `<small>Revision evidence / ${gen >= 3 ? "Expanded" : "Standard"} interface</small><h1>${esc(r.title)}</h1>${tabs()}<div class=row><div class=shots>${["C", "M"].map((k) => `<button data-arm=${k} class="${arm === k ? "active" : ""}">${name(k)}</button>`).join("")}</div>${controls(true)}</div>${rendered.length > 1 ? `<div class=pair>${column(before, "before")}${column(after, "after")}</div><p>${before === after ? "Same revision." : JSON.stringify(va?.cameras?.[shot] ?? va?.cameras?.Entrance) === JSON.stringify(vb?.cameras?.[shot] ?? vb?.cameras?.Entrance) ? "Matched camera." : "Camera changed; framing is not matched."} ${rendered[0] !== 1 ? "First draft did not render. No pre-recall frame." : ""} ${after !== r.selected ? "Later build not retained." : ""} ${before === 1 && r.delivered?.candidates?.length ? "Recall occurred after v1." : ""} Multiple fields may change; this is not an isolated treatment.</p>` : rendered.length ? `<section>${media(a, "v" + before)}<p>Only one renderable version. No visual delta available.</p></section>` : "No renderable version."}<div class=split><section><h2>Revision history</h2><p>${esc(d.checks[gen + arm] ?? "")}</p>${arm === "M" ? fold("Records delivered after v1", r.delivered?.candidates?.map((c) => ({ id: c.id, technique: c.payload.technique, disposition: status(r, c.id) })) ?? []) : ""}${versions.map((v, i) => `<article><small class="${v.pass ? "tag" : "warn"}">V${i + 1} · ${v.pass ? "Passed" : "Failed"} ${i + 1 === r.selected ? " / selected" : ""}</small><p>${esc(v.error?.split("\n")[0] ?? (v.changed?.join(", ") || "First render"))}</p>${fold("Measurements & controls", { ...v, frames: undefined, decisions: undefined })}${fold("Recorded decisions", v.decisions ?? "No complete output")}</article>`).join("")}${r.patchErrors.map((z) => fold("Patch not applied", z)).join("")}</section><section><h2>Creator record</h2><p>${esc(r.request.investigation)}</p>${fold("Committed concept · " + r.concept.digest.slice(0, 10), r.conceptBody)}${fold("Recall & disposition", r.contribution)}<p>Agent statement, not a verdict</p><div>${esc(r.contribution.changes)}</div>${fold("Host event sequence", r.events)}</section></div>`;
}
function status(r, id) {
  for (const k of ["adapted", "adopted", "rejected"])
    if (JSON.stringify(r.contribution[k] ?? []).includes(id)) return k;
  return "delivered";
}
const palette = {
  adopted: "#a1ebae",
  adapted: "#8fc8ff",
  rejected: "#f6a775",
  delivered: "#849996",
};
function graph() {
  let paths = "",
    nodes = "",
    notes = [];
  for (let k = 1; k <= 5; k++) {
    const r = agents[k + "M"],
      x = 90 + (k - 1) * 214;
    if (!r?.selected) continue;
    for (const c of r.delivered?.candidates ?? []) {
      const j = list.find((a) => agents[a].method === c.id);
      if (!j) continue;
      const s = status(r, c.id),
        from = +j[0],
        start = 90 + 214 * (from - 1),
        y = 175 - (k - from) * 42;
      paths += `<path d="M${start} 190 Q${(x + start) / 2} ${y * 1.6 - 125} ${x - 6} 162" fill=none stroke="${palette[s]}" stroke-width=2.5 ${["rejected", "delivered"].includes(s) ? 'stroke-dasharray="6 6"' : ""}/><circle cx="${x - 6}" cy=162 r=4 fill="${palette[s]}"/>`;
      if (k === gen)
        notes.push(
          `<article><small style="color:${palette[s]}">G${from} → G${k} · ${s}</small><h3>${esc(c.payload.technique.name)}</h3>${fold("Delivered technique and limits", c.payload)}</article>`,
        );
    }
    nodes += `<g data-g="${k}" role=button tabindex=0 aria-label="Generation ${k}"><circle cx=${x} cy=190 r=27 fill="${gen === k ? "#b3eec6" : "#213633"}" stroke="#638f7e"/><text x=${x} y=196 text-anchor=middle style="fill:${gen === k ? "#101918" : "#eee"}">0${k}</text><text x=${x} y=246 text-anchor=middle>${places[k - 1]}</text><text x=${x} y=270 text-anchor=middle font-size=12>${r.method ? "Contributed" : "No contribution"}</text></g>`;
  }
  const r = agents[gen + "M"];
  return `<small>Frozen snapshots · enabled arm only</small><h1>How techniques travelled</h1><p>Read left to right. Lines indicate delivery and the receiving agent’s own classification, not a verified benefit. Select a generation to inspect its records. Control records never enter the shared pool.</p><div class=bar>${Object.entries(
    palette,
  )
    .map(([s, c]) => `<span style="color:${c}">● ${s}</span>`)
    .join(
      "",
    )}</div><div class=scroll><svg viewBox="0 -85 1040 375"><path d="M411 -60V280" stroke="#5b716d" stroke-dasharray="4 6"/><text x=423 y=-46 font-size=12>Expanded interface →</text>${paths}${nodes}</svg></div>${tabs()}<div class=pair><section><h2>G${gen} · Inherited</h2><p>${r.inputs.length} available · ${r.delivered?.candidates.length ?? 0} delivered</p><p>${esc(r.request.intent || "No request")}</p>${notes.join("") || "No memory delivered."}</section><section><h2>G${gen} · Contributed</h2><article><small>${r.method ? "Available after close" : "Not indexed"}</small><h3>${esc(r.contribution.technique?.name ?? "No technique offered")}</h3><p>${esc(r.contribution.technique?.procedure)}</p><p>${esc(r.contribution.technique?.conditions)}</p>${fold("Adaptations, rejections and discoveries", r.contribution)}<p>${esc(d.checks[gen + "M"] ?? "")}</p><button data-nav=Revisions>See visual evidence →</button></article></section></div>`;
}
function results() {
  const t = d.totals;
  return `<small>Fireworks · DeepSeek V4.1 Flash 1214</small><h1>What changed?</h1>${metrics(
    [
      ["Sessions", list.length + " / 10"],
      [
        "All checks passed",
        list.filter((a) => rev(a)?.pass).length + " / " + list.length,
      ],
      ["Nexus usage incl. probe", usd(t.usd)],
      ["Blind reviews", reviews.length],
    ],
  )}<p>Each pair shares a brief, model, inference allowance and snapshot, but has independently conceived worlds. G3–5 also received expanded material, geometry and lighting options. No trend across this boundary isolates learning.</p><div class=bar><a href="/report" target=_blank>Hackathon report ↗</a><a href="/ledger" download="usage.csv">Download ledger</a><a href="http://127.0.0.1:4329/" target=_blank>Earlier baseline ↗</a></div><h2>Cost and playability</h2><div class=scroll><table><thead><tr>${["Brief", "Arm", "USD", "Tokens", "Wall s", "Failed builds", "Walk m", "Mesh hits / gaps", "Draw ms¹", "Rating²"].map((k) => `<th>${k}</th>`).join("")}</tr></thead><tbody>${list
    .map((a) => {
      const v = rev(a),
        r = agents[a],
        s = v.summary;
      return `<tr><td><button data-open=${a}>${a[0]} · ${places[a[0] - 1]}</button></td><td>${name(a)}</td><td>${usd(r.usd)}</td><td>${num(r.tokens)}</td><td>${r.wallSecondsIncludingQueue.toFixed(0)}</td><td>${r.revisions.filter((z) => !z.pass).length} / ${r.revisions.length}</td><td class="${v.pass ? "tag" : "warn"}">${s?.length?.toFixed(1) ?? "—"}</td><td>${s?.mesh ? `${s.mesh.blocked} / ${s.mesh.missing}` : "—"}</td><td>${v.perf ? v.perf.median.toFixed(1) + " / " + v.perf.p95.toFixed(1) : "—"}</td><td>${score(a)}</td></tr>`;
    })
    .join(
      "",
    )}</tbody></table></div><p>¹ Median / p95 synchronized draw, not FPS. 30 samples after 5 warmups. ² Mean of blind scores, 1–5. No imputation. Mesh checks sample a two-metre-wide strip, not every possible path. Wall time includes local testing. USD is CLI rate-based usage, not an invoice.</p><h2>Pairs, not a leaderboard</h2><p>Difference = enabled minus independent. Negative cost is cheaper. Score gaps require human reviews. No unblinded self-ratings are substituted.</p><div class=scroll><table><tr><th>Generation</th><th>Frozen records</th><th>Delivered</th><th>Δ cost</th><th>Δ failed builds</th><th>Δ blind score</th></tr>${places
    .map((n, i) => {
      const k = i + 1,
        c = agents[k + "C"],
        m = agents[k + "M"];
      if (!ready(k)) return "";
      const bad = (r) => r.revisions.filter((v) => !v.pass).length,
        delta = m.usd - c.usd;
      return `<tr><td>${k} · ${n}</td><td>${m.inputs.length}</td><td>${m.delivered?.candidates?.length ?? 0}</td><td>${delta < 0 ? "−" : "+"}${usd(Math.abs(delta))}</td><td>${bad(m) - bad(c)}</td><td>${score(k + "M") === "Pending" ? "Pending" : (Number(score(k + "M")) - Number(score(k + "C"))).toFixed(2)}</td></tr>`;
    })
    .join(
      "",
    )}</table></div><h2>Realism controls and exposure</h2><div class=scroll><table><tr>${["World", "Physical", "Layers", "Water", "Area", "Spot", "Custom meshes", "Mean luma³", "Near black", "Near white"].map((k) => `<th>${k}</th>`).join("")}</tr>${list
    .map((a) => {
      const v = rev(a),
        f = v.features,
        frames = Object.values(v.frames ?? {}).slice(0, 3),
        mean = (k) => avg(frames.map((x) => x[k]))?.toFixed(1) ?? "—";
      return `<tr><td>${a[0]} · ${name(a)}</td>${["physical", "layers", "water", "area", "spot", "meshes"].map((k) => `<td>${f?.[k] ?? "—"}</td>`).join("")}<td>${mean("mean")}</td><td>${mean("nearBlack")}%</td><td>${mean("nearWhite")}%</td></tr>`;
    })
    .join(
      "",
    )}</table></div><p>³ Mean display luma (0–255) and percentage of pixels below 8 or above 247, averaged across three authored views. These are image diagnostics, not quality ratings. Material counts refer to referenced definitions, not visual effectiveness.</p>${fold("Reviewer records", reviews)}${fold("Frozen study design", d.manifest)}`;
}
function reset() {
  shot = "Entrance";
  before = 0;
  after = 0;
}
function render() {
  bookmark();
  nav.innerHTML = blind
    ? "<small>Blind comparison</small>"
    : ["Worlds", "Revisions", "Lineage", "Results", "Cross-model"]
        .map(
          (n) =>
            `<button data-nav=${n} class="${tab === n ? "active" : ""}">${n}</button>`,
        )
        .join("");
  if (!blind && tab === "Cross-model") {
    const panel = document.createElement("section");
    panel.className = "cross";
    root.replaceChildren(panel);
    panel.textContent = "Checking source and target…";
    import("/x01/ui.js")
      .then((m) => m.mount(panel, esc, fold))
      .catch(
        () =>
          (panel.textContent =
            "Source review unavailable. Check the private evidence and revision pins."),
      );
    return;
  }
  root.innerHTML =
    tab === "Results"
      ? results()
      : tab === "Lineage"
        ? graph()
        : tab === "Revisions"
          ? revisions()
          : worlds();
  if ($("#form"))
    $("#form").onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target),
        values = Object.fromEntries(
          ["A", "B"].map((s) => [
            s,
            Object.fromEntries(labels.map((k) => [k, +f.get(s + k)])),
          ]),
        );
      const result = await fetch("/review", {
        method: "POST",
        body: JSON.stringify({ pair: gen, values, note: f.get("note") }),
      });
      if (result.ok)
        e.target.textContent =
          "Assessment saved locally. Select another pair to continue.";
    };
}
document.onclick = (e) => {
  const el = e.target.closest("button,[data-g]");
  if (!el) return;
  const p = el.dataset;
  if (el.id === "sync") {
    document.querySelectorAll("video").forEach((v) => {
      v.currentTime = 0;
      v.play();
    });
    return;
  }
  if (p.shot) {
    shot = p.shot;
    if (tab !== "Revisions") {
      bookmark();
      $("#controls").innerHTML = controls();
      $("#frames").innerHTML = framePair();
      return;
    }
  } else if (p.g) {
    gen = +p.g;
    reset();
  } else if (p.arm) {
    arm = p.arm;
    reset();
  } else if (p.nav) {
    tab = p.nav;
    arm = "M";
    reset();
  } else if (p.open) {
    tab = "Revisions";
    gen = +p.open[0];
    arm = p.open[1];
    reset();
  } else return;
  render();
};
document.onchange = (e) => {
  if (e.target.id === "before") {
    before = +e.target.value;
    render();
  }
  if (e.target.id === "after") {
    after = +e.target.value;
    render();
  }
};
document.onkeydown = (e) => {
  if (e.key === "Enter" && e.target.matches("g[data-g]")) {
    gen = +e.target.dataset.g;
    render();
  }
};
render();
