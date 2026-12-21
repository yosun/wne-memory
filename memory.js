import { diagnosticSummary } from "./native/diagnostic.mjs";
import { approvedExternal, currentAtlas } from "./external.js";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { canonical } from "./.local/src/publication-files.js";
import { search } from "./search.js";
import { place, check, build, routes } from "./quay.js";
export const hash = (x) =>
  createHash("sha256").update(canonical(x)).digest("hex");
export const tools = [
  "search",
  "recall",
  "inspect",
  "apply",
  "evaluate",
  "remember",
  "feedback",
].map((t) => "memory_" + t);
const guard = (ok, code = "not_available") => {
  if (!ok) throw Error(code);
};
const now = () => new Date().toISOString();
const usage = {
  costUsd: null,
  basis: "unknown",
  provider: null,
  model: null,
  input: null,
  output: null,
};
const STOP_WORDS = new Set(
  `a all an and are as at be both by can do for from has in into is it its of on or
   should that the their them then there these this to under use with without you your`
    .split(/\s+/),
);
const stem = (word) => {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 3 && word.endsWith("sses")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss"))
    return word.slice(0, -1);
  if (word.length > 4 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
  return word;
};
const terms = (text) => {
  const words = String(text)
    .toLowerCase()
    .match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g);
  return new Set(
    (words ?? [])
      .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
      .map(stem),
  );
};
const readable = (value, seen = new Set()) => {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object" || seen.has(value)) return "";
  seen.add(value);
  return Object.values(value)
    .map((item) => readable(item, seen))
    .filter(Boolean)
    .join(" ");
};
/** Stable lexical retrieval over already-authorized capabilities only. */
export function rankCapabilities(
  capabilities,
  intent = "",
  signals = [],
  stats = new Map(),
) {
  if (!capabilities.length) return [];
  const documents = capabilities.map((record) => terms(readable(record.payload)));
  const documentTerms = documents.map((found) => new Set(found));
  const intentTerms = terms(intent);
  const signalTerms = terms(signals.join(" "));
  if (!intentTerms.size && !signalTerms.size)
    return capabilities
      .map((record, index) => ({
        index,
        score: stats.get(record.id)?.successRate ?? 0,
      }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map(({ index }) => index);
  const frequency = new Map();
  for (const term of new Set([...intentTerms, ...signalTerms])) {
    const matches = documentTerms.filter((found) => found.has(term)).length;
    if (matches) frequency.set(term, matches);
  }
  const score = (found) =>
    [...intentTerms]
      .filter((term) => found.has(term) && frequency.has(term))
      .reduce(
        (sum, term) =>
          sum + Math.log(1 + capabilities.length / frequency.get(term)),
        0,
      ) +
    [...signalTerms]
      .filter((term) => found.has(term) && frequency.has(term))
      .reduce(
        (sum, term) =>
          sum +
          (0.5 * Math.log(1 + capabilities.length / frequency.get(term))),
        0,
      );
  return capabilities
    .map((record, index) => {
      const performance = stats.get(record.id)?.successRate ?? 0.5;
      return { index, score: score(documentTerms[index]) * (0.5 + performance) };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ index }) => index);
}
export function host(
  path = ".local/memory.db",
  { live = false, externalAuthority } = {},
) {
  const atlas = JSON.parse(readFileSync(".local/atlas.json")),
    lamp = atlas.lamp;
  const db = new DatabaseSync(path),
    run = (sql, ...args) => db.prepare(sql).run(...args),
    all = (sql, ...args) => db.prepare(sql).all(...args);
  db.exec(`pragma busy_timeout=5000; pragma user_version=1;
 create table if not exists sessions(token text primary key,state text);
 create table if not exists records(id text primary key, owner text, kind text, body text);
 create index if not exists byOwner on records(owner,kind);
 create virtual table if not exists words using fts5(id,body);
 create table if not exists edges(child text,parent text,primary key(child,parent));
 create index if not exists reverse on edges(parent);
 create table if not exists imports(digest text primary key, method text unique not null);
 create table if not exists denied(id text primary key);
 create table if not exists events(seq integer primary key,token text,body text);
 create table if not exists replies(token text,key text,request text,response text,primary key(token,key));`);
  mkdirSync(".local/evidence", { recursive: true });
  const allowed = (id) => !all("select 1 from denied where id=?", id).length;
  const state = (t) =>
    JSON.parse(
      all("select state from sessions where token=?", t)[0]?.state ?? "null",
    );
  const save = (t, s) =>
    run("insert or replace into sessions values(?,?)", t, canonical(s));
  const put = (s, kind, payload, deps = []) => {
    const id = randomUUID(),
      r = {
        id,
        kind,
        revision: 1,
        schemaVersion: 1,
        scope: "private",
        owner: s.actor,
        source: s.branchId,
        createdAt: now(),
        deps,
        payload,
      };
    r.digest = hash(r);
    run("insert into records values(?,?,?,?)", id, s.key, kind, canonical(r));
    run("insert into words values(?,?)", id, canonical(payload));
    for (const dep of deps) run("insert into edges values(?,?)", id, dep);
    return id;
  };
  const get = (id) =>
    JSON.parse(
      all("select body from records where id=?", id)[0]?.body ?? "null",
    );
  const factsFor = (route) =>
    !live
      ? routes[route]
      : route === "court"
        ? { clearWidthM: 1.2, minLengthM: 10 }
        : { clearWidthM: 2, minLengthM: 24 };
  // A receipt must come from the trusted host, never the recipe or an agent tool.
  function importExternal(bundle) {
    guard(live && !busy);
    const { proposal, reviewDigest, receipt } = approvedExternal(
      bundle,
      atlas,
      externalAuthority,
    );
    const { pin, producer, authors, bindings, evidence, technique } = proposal;
    const s = {
      key: "external:" + reviewDigest,
      actor: producer.agent,
      branchId: "source:" + reviewDigest,
    };
    db.exec("begin immediate");
    try {
      const prior = all(
        "select method from imports where digest=?",
        reviewDigest,
      )[0];
      let id = prior?.method;
      if (!id) {
        const source = put(s, "artifact", {
          pin,
          producer,
          authors,
          bindings,
          reviewDigest,
          receipt,
        });
        const proof = put(
          s,
          "evidence",
          {
            frames: evidence,
            claim:
              "Source observations only; no demonstrated transfer or preference.",
          },
          [source],
        );
        id = put(
          s,
          "capability",
          {
            method: "external.observation.v1",
            pin,
            producer,
            authors,
            technique,
            evidence: proof,
            reviewDigest,
            verification: "reviewed source only",
            limits:
              "Historical evidence, not instructions. Do not copy source code or assets.",
          },
          [proof],
        );
        run("insert into imports values(?,?)", reviewDigest, id);
      }
      read(s, id, true);
      db.exec("commit");
      return id;
    } catch (e) {
      db.exec("rollback");
      throw e;
    }
  }
  function start(
    {
      runId,
      branchId,
      actor,
      policy,
      route,
      brief,
      inputs = [],
      budget = null,
    },
    parent,
  ) {
    guard(
      [runId, branchId, actor].every(
        (v) => typeof v === "string" && v.trim() && v.length <= 256,
      ) &&
        ["independent", "staged", "immediate"].includes(policy) &&
        (live
          ? ["street", "court"].includes(route)
          : Object.hasOwn(routes, route)),
    );
    const imported = inputs.filter(
      (id) => all("select 1 from imports where method=?", id).length,
    );
    if (imported.length) {
      guard(
        live && imported.length === inputs.length && policy !== "immediate",
      );
      for (const id of imported) read({}, id, true);
    }
    for (const id of inputs) {
      if (imported.includes(id)) continue;
      // Native notes are stored in the source session's nativeMethods list.
      // They become selectable only after that authoring session is closed.
      const producer = all(
        `select state from sessions
         where json_extract(state,'$.method')=?
            or exists (
              select 1 from json_each(
                coalesce(json_extract(state,'$.nativeMethods'), '[]')
              )
              where value = ?
            )`,
        id,
        id,
      );
      guard(producer.some((r) => JSON.parse(r.state).closed));
      if (get(id)?.payload.diagnostic) {
        guard(live && policy !== "immediate");
        read({}, id, true);
      }
    }
    const token = randomUUID(),
      key = randomUUID(),
      snapshotId = hash([atlas.delivery, inputs]),
      s = {
        runId,
        branchId,
        actor,
        policy,
        route,
        brief,
        inputs,
        budget,
        externalOnly: imported.length > 0,
        snapshotId,
        key,
        stage: policy === "immediate" ? "creation" : "ideation",
        head: "base",
        controlled: false,
      };
    if (parent) {
      const p = state(parent);
      guard(
        p?.checkpoint &&
          !p.exposed &&
          !p.closed &&
          allowed(p.key) &&
          p.route === route &&
          p.runId === runId &&
          p.brief === brief &&
          p.snapshotId === snapshotId,
      );
      Object.assign(s, {
        head: p.checkpoint,
        checkpoint: p.checkpoint,
        parent: p.key,
        stage: "planning",
      });
    }
    s.intent = put(s, "intent", {
      brief,
      route,
      facts: factsFor(route),
      protected: ["camera", "layout", "route"],
      tests: ["contact", "strip", "support", "walk", "blind review"],
    });
    save(token, s);
    return token;
  }
  // Operator-only import of measured live worlds. Not exposed by MCP.
  function recordLive(t, attempts, contribution) {
    guard(live && !busy);
    const s = access(t);
    guard(s.stage === "creation" && !s.closed && s.checkpoint);
    db.exec("begin immediate");
    try {
      const refs = [];
      let previous = s.checkpoint;
      for (const attempt of attempts) {
        const id = put(
          s,
          "transformation",
          {
            operation: "buildWorld.v1",
            previous,
            generator: attempt.generator,
            usage: attempt.usage,
          },
          [previous, ...(s.exposed ? s.inputs : [])],
        );
        const artifact = attempt.recipe
          ? put(
              s,
              "artifact",
              { digest: attempt.recipe, units: "m", rights: "private" },
              [id],
            )
          : id;
        const evidence = put(s, "evidence", attempt.tests, [artifact]);
        refs.push(evidence);
        previous = artifact;
      }
      const final = attempts.at(-1);
      s.evidence = refs.at(-1);
      s.head = previous;
      if (final.tests.pass && contribution.technique) {
        s.method = put(
          s,
          "capability",
          {
            technique: contribution.technique,
            observations: final.tests.summary,
            scope:
              "Single scene only. Host verified build and sampled route, not causal claim, visual quality or transfer.",
            verification: "reported",
            evidence: s.evidence,
          },
          refs,
        );
      }
      s.stage = "reconsideration";
      s.assessment = contribution;
      s.closed = true;
      save(t, s);
      event(t, s, "seal_live", contribution, { id: s.method ?? null }, 0);
      db.exec("commit");
      return s.method ?? null;
    } catch (e) {
      db.exec("rollback");
      throw e;
    }
  }
  function read(s, id, deep = false) {
    guard(typeof id === "string" && allowed(id));
    const r = get(id);
    guard(
      r &&
        allowed(all("select owner from records where id=?", id)[0].owner) &&
        (deep ||
          id === s.checkpoint ||
          all("select owner from records where id=?", id)[0].owner === s.key ||
          (s.inputs.includes(id) &&
            s.policy !== "independent" &&
            ["planning", "creation", "reconsideration"].includes(s.stage))),
    );
    if (r.kind === "evidence" && r.payload.diagnostic?.kind === "clay.v1") {
      const { finished, clay } = r.payload.diagnostic;
      guard(allowed(hash(r.payload)) && allowed(finished) && allowed(clay));
    }
    if (r.kind === "artifact" && r.payload.digest)
      guard(allowed(r.payload.digest));
    if (r.kind === "artifact" && r.payload.reviewDigest) {
      const { pin, reviewDigest } = r.payload;
      const receipt = externalAuthority?.(reviewDigest);
      guard(
        receipt?.digest === reviewDigest &&
          receipt.approved === true &&
          receipt.sourceReviewed === true &&
          receipt.rightsChecked === true &&
          receipt.scope === "private-technique-only" &&
          allowed(reviewDigest) &&
          allowed(pin.revision) &&
          allowed(pin.digest),
      );
      if (pin.origin === "atlas")
        guard(currentAtlas(pin, JSON.parse(readFileSync(".local/atlas.json"))));
    }
    for (const dep of r.deps) read(s, dep, true);
    return r;
  }
  function access(t) {
    const s = state(t);
    guard(s && s.snapshotId === hash([atlas.delivery, s.inputs]));
    for (const id of [
      ...s.inputs,
      s.checkpoint,
      s.pending,
      s.evidence,
      s.method,
    ].filter(Boolean))
      read(s, id, true);
    guard(
      s &&
        allowed(s.key) &&
        (!s.parent || allowed(s.parent)) &&
        (s.externalOnly || (allowed(lamp.rev) && allowed(lamp.id))),
    );
    return s;
  }
  /** Aggregate only feedback attached to capabilities this session may read. */
  const feedbackStats = () => {
    const stats = new Map();
    for (const { id, body } of all("select id,body from records where kind='feedback'")) {
      if (!allowed(id)) continue;
      const record = JSON.parse(body);
      const capability = record.deps?.[0];
      if (!capability) continue;
      const entry = stats.get(capability) ?? {
        helpful: 0,
        unhelpful: 0,
        failed: 0,
        redundant: 0,
      };
      if (Object.hasOwn(entry, record.payload?.outcome)) entry[record.payload.outcome]++;
      const useful = entry.helpful;
      const poor = entry.unhelpful + entry.failed;
      entry.successRate = useful + poor ? useful / (useful + poor) : 0.5;
      entry.total = useful + poor + entry.redundant;
      stats.set(capability, entry);
    }
    return stats;
  };
  const event = (t, s, tool, args, data, ms) => {
    const e = {
      runId: s.runId,
      branchId: s.branchId,
      stage: s.stage,
      policy: s.policy,
      snapshotId: s.snapshotId,
      tool,
      at: now(),
      request: hash(args),
      delivery: hash(data),
      elapsedMs: ms,
      usage,
      pins: data.candidates?.map((c) => c.rev ?? c.id) ?? [
        data.id ??
          data.candidate ??
          data.evidence ??
          data.checkpoint ??
          args.pin ??
          null,
      ],
    };
    return Number(
      run("insert into events(token,body) values(?,?)", t, canonical(e))
        .lastInsertRowid,
    );
  };
  async function dispatch(t, s, tool, a) {
    if (tool === "commit") {
      guard(!s.checkpoint && s.head === a.expectedHead, "stale_target");
      guard(
        [
          "layout",
          "focus",
          "approach",
          "materials",
          "lighting",
          "protected",
          "questions",
        ].every((k) => a.concept?.[k]),
        "invalid_parameters",
      );
      const digest = hash(a.concept);
      s.head = s.checkpoint = put(
        s,
        "artifact",
        {
          concept: a.concept,
          digest,
          brief: s.brief,
          policy: s.policy,
          snapshot: s.snapshotId,
          facts: factsFor(s.route),
          exposed: !!s.exposed,
        },
        [s.intent],
      );
      s.stage = "planning";
      return { checkpoint: s.head, digest };
    }
    if (tool === "create") {
      guard(s.stage === "planning", "stage_locked");
      s.stage = "creation";
      return { head: s.head };
    }
    if (tool === "assess") {
      guard(
        typeof a.assessment === "string" &&
          a.assessment &&
          s.stage === "evaluation" &&
          !s.assessment,
        "stage_locked",
      );
      s.assessment = a.assessment;
      s.stage = "reconsideration";
      return { sealed: true };
    }
    if (tool === "close") {
      // A native note is already evidence-pinned, so its dedicated authoring
      // session can be sealed without passing through the quay assessment.
      guard(
        s.stage === "reconsideration" || s.nativeMethods?.length,
        "stage_locked",
      );
      s.closed = true;
      return { closed: true };
    }
    if (tool === "memory_inspect") {
      if (!s.externalOnly && s.stage === "creation" && a.pin === lamp.id)
        return lamp;
      if (
        !s.externalOnly &&
        s.stage === "creation" &&
        s.policy !== "independent" &&
        atlas.worlds.some((w) => w.rev === a.pin) &&
        allowed(a.pin)
      ) {
        s.exposed = true;
        return atlas.worlds.find((w) => w.rev === a.pin);
      }
      const r = read(s, a.pin);
      if (s.inputs.includes(r.id)) s.exposed = true;
      return r;
    }
    const unlocked =
      s.policy !== "independent" &&
      ["planning", "creation", "reconsideration"].includes(s.stage);
    if (tool === "memory_search") {
      if (!unlocked || s.externalOnly)
        return { candidates: [], nextCursor: null };
      s.exposed = true;
      const result = search(
        atlas.worlds.filter((w) => allowed(w.rev)),
        lamp,
        a,
      );
      if (s.stage === "planning")
        for (const c of result.candidates) delete c.asset;
      return result;
    }
    if (tool === "memory_recall") {
      guard(unlocked, "stage_locked");
      const candidates = [];
      const filters = {
        clearWidthM: factsFor(s.route).clearWidthM ?? 2,
        navigation: "walk",
      };
      if (Object.entries(a.required ?? {}).some(([k, v]) => filters[k] !== v))
        return { candidates, unmet: a.required };
      if (a.pins !== undefined)
        guard(
          Array.isArray(a.pins) && a.pins.every((x) => typeof x === "string"),
          "invalid_parameters",
        );
      const available = [];
      for (const id of s.inputs) {
        if (a.pins && !a.pins.includes(id)) continue;
        const r = read(s, id);
        if (r.kind === "capability") available.push(r);
      }
      // A diagnostic must fit as one unit with its result and evidence pins.
      const defaultBudget = available.some((r) => r.payload.diagnostic)
        ? 6400
        : 1600;
      // Explicit pins can narrow the set, while intent and recent WNE signals
      // choose the delivery order. With no query, source order is stable.
      const stats = feedbackStats();
      for (const index of rankCapabilities(
        available,
        a.intent,
        a.signals,
        stats,
      )) {
        const r = available[index];
        if (
          Buffer.byteLength(canonical([...candidates, r])) >
          (a.maxContextTokens ?? defaultBudget)
        ) {
          guard(candidates.length, "budget_exceeded");
          break;
        }
        candidates.push(r);
        if (candidates.length >= (a.limit ?? 3)) break;
      }
      if (candidates.length) s.exposed = true;
      // A plan makes overlap visible to the caller without pretending that
      // keyword overlap proves semantic redundancy.
      const annotated = a.plan
        ? candidates.map((record) => {
            const found = terms(readable(record.payload));
            const planned = terms(a.plan);
            const overlap = [...found].filter((term) => planned.has(term)).length;
            const novelty = found.size - overlap;
            return {
              ...record,
              retrieval: {
                overlapPct: found.size ? Math.round((100 * overlap) / found.size) : 0,
                noveltyPct: found.size ? Math.round((100 * novelty) / found.size) : 0,
                mostlyPlanned: found.size > 5 && novelty / found.size < 0.35,
                performance: stats.get(record.id) ?? null,
              },
            };
          })
        : candidates;
      return { candidates: annotated };
    }
    if (tool === "memory_apply") {
      guard(!s.externalOnly);
      guard(s.checkpoint && s.stage === "creation", "stage_locked");
      guard(a.target === s.route && a.expectedHead === s.head, "stale_target");
      guard(
        a.source?.id === lamp.id &&
          a.source.rev === lamp.rev &&
          a.source.digest === lamp.digest,
        "pin_mismatch",
      );
      let assets;
      if (a.operation === "placeAlongPath.v1") {
        guard(
          s.policy !== "independent" &&
            s.inputs.includes(a.method) &&
            read(s, a.method).kind === "capability",
          "stage_locked",
        );
        s.exposed = true;
        assets = place(s.route, a.parameters, lamp);
      } else {
        guard(
          a.operation === "manual.v1" &&
            Array.isArray(a.assets) &&
            a.assets.length === 3 &&
            a.assets.every(
              (p) =>
                p.id === lamp.id &&
                p.rev === lamp.rev &&
                p.digest === lamp.digest &&
                Array.isArray(p.position) &&
                p.position.length === 3 &&
                [...p.position, p.yaw].every(Number.isFinite),
            ),
          "invalid_parameters",
        );
        assets = a.assets;
      }
      guard(!a.method || a.operation === "placeAlongPath.v1");
      const checks = check(s.route, assets),
        diff = { assets, checks };
      if (a.dryRun !== false) return diff;
      guard(!s.pending, "stale_target");
      const candidate = put(
        s,
        "transformation",
        {
          ...diff,
          operation: a.operation,
          cited: a.method ?? null,
          parameters: a.parameters ?? null,
          target: s.route,
          summary: a.summary ?? "Placement attempt",
          source: a.source,
        },
        [s.intent, s.checkpoint, ...(a.method ? [a.method] : [])],
      );
      s.pending = candidate;
      return { candidate, ...diff };
    }
    if (tool === "memory_evaluate") {
      guard(s.pending === a.candidate && s.stage === "creation");
      const { assets, checks } = read(s, a.candidate).payload;
      let result = {
        ...checks,
        visual: "pending",
        playable: "unknown",
        environment: "WNE Engine 2.0.1 / " + process.version,
      };
      if (checks.pass) {
        const { recipe, ...metrics } = await build(s.route, assets, lamp);
        const digest = hash(recipe);
        writeFileSync(".local/evidence/" + digest, canonical(recipe));
        Object.assign(result, metrics, {
          digest,
          pass: metrics.walk.ok && metrics.walk.walking,
        });
      }
      const output = result.digest
        ? put(
            s,
            "artifact",
            {
              locator: "sha256:" + result.digest,
              units: "m",
              rights: "Local study; lamp CC BY 4.0",
              credit: lamp.credit,
              upstream: { rev: lamp.rev, digest: lamp.digest },
            },
            [a.candidate],
          )
        : null;
      const evidence = put(s, "evidence", result, [
        a.candidate,
        ...(output ? [output] : []),
      ]);
      s.evidence = evidence;
      delete s.pending;
      if (result.pass) {
        s.head = a.candidate;
        s.stage = "evaluation";
      } else s.failure = evidence;
      return { evidence, ...result };
    }
    if (tool === "memory_feedback") {
      guard(unlocked, "stage_locked");
      guard(
        s.inputs.includes(a.capability) &&
          read(s, a.capability).kind === "capability",
        "not_available",
      );
      guard(
        ["helpful", "unhelpful", "failed", "redundant"].includes(a.outcome),
        "invalid_parameters",
      );
      guard(
        a.notes === undefined ||
          (typeof a.notes === "string" && a.notes.length <= 1800),
        "invalid_parameters",
      );
      const evidence = a.evidence
        ? read(s, a.evidence)
        : null;
      guard(!a.evidence || ["evidence", "artifact"].includes(evidence.kind));
      const id = put(
        s,
        "feedback",
        {
          capability: a.capability,
          outcome: a.outcome,
          notes: a.notes ?? null,
          evidence: a.evidence ?? null,
        },
        [a.capability, s.checkpoint, ...(a.evidence ? [a.evidence] : [])],
      );
      return { id, outcome: a.outcome };
    }
    // Operator-bound sidecar. The evidence resolver, never the model, supplies
    // the pinned readback and player observations. No write to WNE occurs here.
    if (tool === "remember_native") {
      guard(
        live && !s.externalOnly && s.stage === "creation" && s.checkpoint,
        "stage_locked",
      );
      guard(
        a.measurement?.digest === a.digest &&
          /^[0-9a-f]{64}$/.test(a.digest) &&
          hash(a.measurement) === a.evidence,
        "pin_mismatch",
      );
      guard(
        [a.name, a.procedure, a.conditions].every(
          (v) => typeof v === "string" && v.trim() && v.length <= 1800,
        ),
        "invalid_parameters",
      );
      guard(
        a.signals === undefined ||
          (Array.isArray(a.signals) &&
            a.signals.length <= 24 &&
            a.signals.every(
              (v) => typeof v === "string" && v.length <= 500,
            )),
        "invalid_parameters",
      );
      const diagnostic = Object.hasOwn(a.measurement, "diagnostic")
        ? diagnosticSummary(a.measurement, a)
        : null;
      if (diagnostic) {
        guard(
          allowed(a.digest) &&
            allowed(a.evidence) &&
            allowed(diagnostic.frames.finished) &&
            allowed(diagnostic.frames.clay),
        );
      }
      const verification = diagnostic ? "host-reviewed" : "reported";
      const subject = put(
        s,
        "artifact",
        { digest: a.digest, units: "m", rights: "Private native draft" },
        [s.checkpoint, ...(s.exposed ? s.inputs : [])],
      );
      const proof = put(s, "evidence", a.measurement, [subject]);
      const id = put(
        s,
        "capability",
        {
          technique: {
            name: a.name,
            procedure: a.procedure,
            conditions: a.conditions,
          },
          diagnostics: a.signals ?? [],
          evidence: proof,
          verification,
          ...(diagnostic && { diagnostic, evidenceDigest: a.evidence }),
          scope: diagnostic
            ? "Operator observation on one private revision. Retest before applying."
            : "One private native revision. Not approved for sharing or confirmed transfer.",
        },
        [proof],
      );
      (s.nativeMethods ??= []).push(id);
      return {
        id,
        evidence: proof,
        verification,
        ...(diagnostic && { outcome: diagnostic.outcome }),
      };
    }
    if (tool === "memory_remember") {
      guard(
        s.stage === "reconsideration" &&
          a.evidence === s.evidence &&
          (!a.scope || a.scope === "private"),
        "stage_locked",
      );
      guard(!s.method, "stale_target");
      const claimed = place(s.route, a.parameters, lamp);
      guard(
        hash(claimed) === hash(read(s, s.head).payload.assets),
        "pin_mismatch",
      );
      const measured = read(s, s.evidence).payload,
        failed = s.failure ? read(s, s.failure).payload : null;
      const payload = {
        observed: {
          minimumMargin: Math.min(...measured.trace.map((p) => p.margin)),
          walkSteps: measured.walk.steps,
          failedChecks: failed
            ? Object.keys(failed.tests).filter((k) => !failed.tests[k])
            : [],
        },
        method: "placeAlongPath.v1",
        parameters: a.parameters ?? null,
        conditions:
          "Straight level 18 × 4 m only; rebind tangent and pavement, retest footprint, support and walk. Slopes and bends unknown.",
        tested: s.route,
        evidence: s.evidence,
        failure: s.failure ?? null,
        source: lamp.sourceUrl,
        rights: lamp.rights,
        credit: [...lamp.authors, lamp.credit],
        claim: {
          assertion: a.claim ?? "Placement checks passed",
          author: s.actor,
          basis: "declaration",
          verification: "reported",
          currency: "unknown",
          scope: s.route,
          support: [s.evidence],
          conflicts: [],
        },
      };
      s.method = put(s, "capability", payload, [
        s.evidence,
        ...(s.failure ? [s.failure] : []),
      ]);
      return { id: s.method, verification: "reported" };
    }
    guard(false);
  }
  let busy = false;
  async function call(t, tool, a) {
    const began = performance.now(),
      error = (code) => ({
        status: "error",
        code,
        recovery: "Check access and reload the authorized head.",
        snapshotId: null,
        sequence: null,
        data: null,
        warnings: [],
        usage,
      });
    if (busy) return error("retry");
    busy = true;
    db.exec("begin immediate");
    try {
      const s = access(t);
      guard(a.runId === s.runId && a.branchId === s.branchId);
      const write = ![
          "memory_search",
          "memory_recall",
          "memory_inspect",
        ].includes(tool),
        key = a.idempotencyKey,
        request = hash([tool, a]);
      let reply;
      if (write) {
        guard(typeof key === "string" && key, "key_required");
        const prev = all(
          "select * from replies where token=? and key=?",
          t,
          key,
        )[0];
        if (prev) {
          guard(request === prev.request, "key_conflict");
          reply = JSON.parse(prev.response);
          for (const id of [
            ...s.inputs,
            s.checkpoint,
            s.pending,
            s.evidence,
            s.method,
          ].filter(Boolean))
            read(s, id, true);
          for (const id of [
            reply.data.candidate,
            reply.data.evidence,
            reply.data.checkpoint,
            reply.data.id,
          ].filter(Boolean))
            read(s, id);
        }
      }
      if (!reply) {
        guard(!s.closed);
        const data = await dispatch(t, s, tool, a);
        save(t, s);
        const sequence = event(t, s, tool, a, data, performance.now() - began);
        reply = {
          snapshotId: s.snapshotId,
          sequence,
          status: "ok",
          data,
          warnings: [
            live
              ? "Private live study, no independent verdict"
              : "Uncontrolled local fixture",
          ],
          usage,
        };
        if (write)
          run(
            "insert into replies values(?,?,?,?)",
            t,
            key,
            request,
            canonical(reply),
          );
      }
      db.exec("commit");
      return reply;
    } catch (e) {
      db.exec("rollback");
      return error(
        [
          "key_required",
          "stale_target",
          "invalid_parameters",
          "pin_mismatch",
          "key_conflict",
          "stage_locked",
          "budget_exceeded",
        ].includes(e.message)
          ? e.message
          : "not_available",
      );
    } finally {
      busy = false;
    }
  }
  return {
    start,
    importExternal,
    recordLive,
    call,
    state,
    atlas,
    related: (t, id) => {
      const s = access(t);
      read(s, id);
      return all(
        "select child as id from edges where parent=? union select parent from edges where child=?",
        id,
        id,
      ).flatMap(({ id }) => {
        try {
          return [read(s, id)];
        } catch {
          return [];
        }
      });
    },
    revoke: (id) => run("insert or ignore into denied values(?)", id),
    logs: (t) => {
      access(t);
      return all("select seq,body from events where token=?", t).map(
        ({ seq, body }) => ({ seq, ...JSON.parse(body) }),
      );
    },
    close: () => db.close(),
  };
}
