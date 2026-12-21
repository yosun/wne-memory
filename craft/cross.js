export async function mount(root, esc, fold) {
  const res = await fetch("/x01/");
  if (!res.ok) throw Error();
  const {
    trial,
    proposal,
    recipient,
    sections,
    design,
    reviewDigest,
    source,
    target,
  } = await res.json();
  const { producer, pin, authors, technique: t, evidence } = proposal;
  const { projection, offset } = sections[0];
  root.innerHTML = `<div class="row"><small>X01 &nbsp; / &nbsp; Cross-model inheritance</small><small class="warn">${trial ? "Pair complete · No overall winner" : "Awaiting source approval · Not run"}</small></div>
 <h1>Can a technique outlive its model?</h1>
 ${trial ? '<div id="outcome"></div><h2>Source and original target</h2>' : ""}<p>Could a different model adapt the Ferry Building’s window construction to hillside shops? These are two existing worlds, not a before-and-after comparison.</p>
 <div class="pair"><article id="donor"></article><article id="target"></article></div>
 <div class="split xstudy"><article><small class="tag">01 &nbsp; / &nbsp; ${trial ? "Delivered" : "Proposed"} memory</small><h2>${esc(t.name)}</h2>
 <p>${esc(t.procedure)}</p><p>${esc(t.conditions)}</p>
 <h3>What stays behind</h3><p>${esc(t.exclusions)}</p></article>
 <article><small>02 &nbsp; / &nbsp; Existing target geometry</small><h2>${sections.length} candidate windows</h2>
 <p>The glass already projects ${projection} mm beyond a solid wall. The iron divider projects another ${offset} mm. Adding trim alone would not demonstrate a recessed opening.</p>
 ${[
   ["Wall face", 0],
   ["Glass", projection],
   ["Iron divider", projection + offset],
 ]
   .map(
     ([label, n]) =>
       `<div class="xbar"><span>${label}</span><div><b style="width:${(100 * n) / (projection + offset)}%"></b></div><span>${n} mm</span></div>`,
   )
   .join("")}
 ${fold("Inspect measured placements", sections)}</article></div>
 ${
   trial
     ? ""
     : `<div class="xstudy"><small class="tag">03 &nbsp; / &nbsp; One proposed matched pair</small><h2>What would count as inheritance?</h2>
 <div class="pair"><article><h3>Shared starting point</h3><p>Two isolated sessions would use the same native WNE tools, brief, budget, cameras and independent cinematographer. Both commit first. Only one may then request the reviewed technique through Memory. Neither sees the donor images or geometry.</p>
 <h3>Decision to record</h3><p>Did the recipient request, decline, adapt or reject the technique? A delivery receipt alone is not adoption.</p></article>
 <article><h3>Evidence to check</h3><p>Match the exact citation to the selected revision. Verify a new recess with visible returns and distinct frame depths. Check parallax from matched side steps in Clay and colour. Did the independent control arrive at the same solution?</p>
 <h3>Separate visual verdict</h3><p>Compare both revisions blind against the original. Retain the original on a tie, a subtle gain or an important regression. No transfer, quality or cost result exists yet.</p></article></div>
 </div>`
 }<div>${fold("Source credit & revision pins", { authors, producer, pin, reviewDigest, bindings: proposal.bindings, evidence })}
 ${fold("Recipient & matched controls", { recipient, design })}</div>
 <p class="warn">Private review only. Viewing this page cannot import a memory or launch inference.</p>`;
  function gallery(id, views, title, label, credit) {
    const area = root.querySelector("#" + id);
    area.innerHTML = `<small class="tag">${esc(label)}</small><h2>${esc(title)}</h2><div class="xphoto"></div><div class="shots">${views.map((v) => `<button>${esc(v)}</button>`).join("")}</div><p class="xnote"></p><small>${esc(credit)}</small>`;
    const buttons = [...area.querySelectorAll("button")];
    function select(v) {
      for (const b of buttons)
        b.setAttribute("aria-pressed", b.textContent === v);
      const frame = area.querySelector(".xphoto"),
        link = document.createElement("a"),
        img = new Image();
      link.href = img.src = "/x01/" + encodeURIComponent(v);
      link.target = "_blank";
      link.rel = "noopener";
      img.alt = title + " · " + v + " · open full frame";
      img.onerror = () =>
        link.replaceWith("Frame unavailable or digest mismatch");
      link.append(img);
      frame.replaceChildren(link);
      area.querySelector(".xnote").textContent =
        evidence.find((e) => e.view === v)?.observation ??
        "Original v3 · No inherited edit. Inspect the shopfronts before judging a proposed change.";
    }
    buttons.forEach((b) => (b.onclick = () => select(b.textContent)));
    select(views[0]);
  }
  gallery(
    "donor",
    source,
    "San Francisco Ferry Building",
    "Source credit · " + producer.model,
    authors.join(", ") +
      " · " +
      pin.credit +
      " · " +
      pin.rights +
      " · Citation, not telemetry",
  );
  gallery(
    "target",
    target,
    recipient.title,
    (trial ? "Recipient · " : "Proposed recipient · ") +
      recipient.model.split("/").at(-1),
    trial
      ? "Fireworks via Nexus · Verified in CLI usage"
      : "Fireworks via Nexus · Routing not yet checked for X01",
  );
  if (trial) showTrial(root.querySelector("#outcome"), trial, esc, fold);
}
function showTrial(area, t, esc, fold) {
  const { P, Q } = t.arms;
  const shots = {
    Contact: "Close",
    Oblique: "Oblique",
    Entrance: "Opening",
    Destination: "Destination",
    "Contact-clay": "Close · Clay",
    "Oblique-clay": "Oblique · Clay",
    "step-1": "Step left",
    step1: "Step right",
  };
  area.innerHTML = `<p>Both creators planned recessed windows before recall. One requested the Ferry Building record and cited it in the finished edit. The other built a layered window without it.</p>
 <div class="row"><div class="shots">${Object.entries(shots)
   .map(([k, v]) => `<button data-frame="${k}">${v}</button>`)
   .join(
     "",
   )}</div><a href="http://127.0.0.1:4361/" target="_blank" rel="noopener">Explore both in 3D ↗</a></div>
 <div class="xframes"></div><p>One blind AI critic preferred the memory revision for close and oblique views, and the control for opening and destination. Separate AI critics preferred each edit to the original. No human verdict or automatic acceptance.</p>
 <div class="pair"><article><small>Control · No recall</small><h3>110 mm frame · 50 mm divider</h3><p>Measured forward of the new pane in the inspected bay. The control left the old window behind the new assembly. ${Q.custom} custom placements across the scene.</p></article>
 <article><small class="tag">Memory · Exact record cited</small><h3>40 mm frame · 60 mm divider</h3><p>The outer bay projects 120 mm beyond the glass. The fine divider sits ahead of the inner frame, reversing their source order. ${P.custom} custom placements. A compatible idea, not proof that memory caused it.</p></article></div>
 <small>Fireworks via Nexus · ${t.totals.tokens.toLocaleString("en-US")} tokens including cache · $${t.totals.cost.toFixed(4)} CLI estimate · ${Math.round(t.totals.wall)} seconds</small>
 ${fold("Before recall · both independent commitments", { control: Q.plan, memory: P.plan })}${fold("After recall · creator reports and exact citation", { capability: t.capability, memory: P.notes, control: Q.notes })}${fold("Blind critic · A memory, B control", t.direct)}${fold("Run evidence · usage, validation and pins", t)}<div class="xstudy"></div>`;
  function show(key) {
    for (const b of area.querySelectorAll("[data-frame]"))
      b.setAttribute("aria-pressed", b.dataset.frame === key);
    const frames = area.querySelector(".xframes");
    frames.replaceChildren();
    for (const [dir, label] of [
      ["base", "Original"],
      ["Q/player", "Control"],
      ["P/player", "Memory"],
    ]) {
      const card = document.createElement("article"),
        link = document.createElement("a"),
        img = new Image(),
        heading = document.createElement("small");
      heading.textContent = label;
      link.target = "_blank";
      link.rel = "noopener";
      link.href = img.src = "/x01/run/" + dir + "/" + key + ".jpg";
      img.alt = label + " · " + shots[key];
      img.onerror = () =>
        link.replaceWith("Frame unavailable or digest mismatch");
      link.append(img);
      card.append(heading, link);
      frames.append(card);
    }
  }
  for (const b of area.querySelectorAll("[data-frame]"))
    b.onclick = () => show(b.dataset.frame);
  show("Contact");
}
