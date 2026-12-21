// Transport adapter, not another recipe contract. No listener or production credentials.
import { createAPI, hash } from "../.local/native/platform/server/api.mjs";
import { serialStore } from "../.local/native/platform/server/storage.mjs";
import { validate } from "../.local/native/platform/validate.mjs";
import { reviewed } from "../.local/native/platform/engine/reviewed.js";
import { unpackDraftCall } from "../.local/native/platform/server/draft-transport.mjs";
import { draftRenderer, renderFailure, renderTool } from "./render.mjs";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  renameSync,
  appendFileSync,
  existsSync,
  lstatSync,
} from "node:fs";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
const root = fileURLToPath(new URL("../.local/native/", import.meta.url));
const json = (p) => JSON.parse(read(p));
const docs = [
  "MESH.md",
  "MATERIALS.md",
  "STYLE.md",
  "README.md",
  "CHARACTERS.md",
  "POOLS.md",
];
const docTool = {
  name: "kit_document",
  description:
    "Read an entire pinned WNE recipe kit document. MESH.md contains working custom geometry examples.",
  inputSchema: {
    type: "object",
    properties: { name: { type: "string", enum: docs } },
    required: ["name"],
    additionalProperties: false,
  },
};
const error = (text) => ({ isError: true, content: [{ type: "text", text }] });
export function nativeHost(stage, { catalogEnabled = true, memory } = {}) {
  if (
    typeof stage !== "string" ||
    !/^[a-zA-Z0-9_-]{1,48}$/.test(stage) ||
    ["platform", "kit"].includes(stage.toLowerCase())
  )
    throw Error("Bad stage");
  const dir = root + stage + "/";
  if (existsSync(dir) && lstatSync(root + stage).isSymbolicLink())
    throw Error("A stage must have its own local directory.");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = dir + "store.json";
  const load = () => (existsSync(file) ? json(file) : {});
  const save = (state) => {
    write(file + ".tmp", JSON.stringify(state), { mode: 0o600 });
    renameSync(file + ".tmp", file);
  };
  const catalog = {},
    cache = new Map();
  if (catalogEnabled)
    for (const w of json(root + "../atlas.json").worlds) {
      const site = (catalog[w.coord] ??= { head: w.head, records: {} });
      site.records[w.rev] = { rev: w.rev, digest: w.digest, meta: w };
    }
  const loadRecipeJSON = async (item) => {
    const { coord } = item.meta;
    if (!/^-?\d+,-?\d+$/.test(coord) || !/^[a-f0-9]{40}$/.test(item.rev))
      throw Error("Pin unavailable");
    if (!cache.has(item.rev)) {
      const get = (name) =>
        execFileSync(
          "git",
          [
            "-C",
            root + "../../../kit",
            "show",
            `${item.rev}:worlds/${coord.replace(",", "/")}/${name}`,
          ],
          { encoding: "utf8", maxBuffer: 6e6 },
        );
      const recipe = JSON.parse(get("world.json"));
      recipe.sources = Object.fromEntries(
        Object.keys(recipe.hashes).map((k) => [k, get(k)]),
      );
      if ((await hash(recipe)) !== item.digest || recipe.coord !== coord)
        throw Error("Pin mismatch");
      cache.set(item.rev, JSON.stringify(recipe));
    }
    return cache.get(item.rev);
  };
  const key = randomBytes(24).toString("hex");
  // The most recent completed player render supplies retrieval context. It
  // never changes the recipe or bypasses Memory's authorized input pins.
  let diagnosticSignals = [];
  const api = createAPI({
    store: serialStore(load, save),
    staging: true,
    validate: (r) => validate(r, { reviewed }),
    loadCatalog: async () => catalog,
    loadRecipeJSON,
    agentTokens: { [key]: "local-" + stage },
  });
  function draft(id, digest) {
    const d = load().drafts?.[id];
    if (!d) throw Error("Draft unavailable");
    const v = d.versions[digest ?? d.head];
    if (!v) throw Error("Revision unavailable");
    return { recipe: v.recipe, head: d.head, digest: digest ?? d.head };
  }
  const render = draftRenderer({
    draft,
    async authorize(args) {
      const response = await rpc({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "read_draft", arguments: args },
      });
      return response.result?.structuredContent;
    },
  });
  async function rpc(body) {
    const { method, params = {}, id } = body;
    let decoded;
    const result = (value) => ({ id, jsonrpc: "2.0", result: value });
    if (id === undefined) return;
    if (method === "tools/call") {
      const { name } = params;
      let a = params.arguments ?? {};
      if (name === renderTool.name) {
        try {
          const rendered = await render(a);
          diagnosticSignals = [
            ...(rendered.structuredContent?.capture?.probes?.after?.signals ??
              []),
            ...(rendered.structuredContent?.authoring?.findings ?? []),
            ...(rendered.structuredContent?.capture?.changed ?? []),
          ]
            .filter((v) => typeof v === "string" && v.length <= 500)
            .slice(0, 24);
          return result(rendered);
        } catch (e) {
          return result(error(renderFailure(e)));
        }
      }
      if (memory?.definitions.some((t) => t.name === name)) {
        if (
          name === "memory_recall" &&
          a.signals === undefined &&
          diagnosticSignals.length
        )
          a = { ...a, signals: diagnosticSignals };
        return result(await memory.call(name, a));
      }
      if (["save_draft", "edit_draft"].includes(name)) {
        try {
          a = (await unpackDraftCall(name, a)).args;
          decoded = a;
        } catch {
          return result(error("Invalid JSON transport or digest"));
        }
      }
      if (name === "kit_document")
        return result(
          docs.includes(a.name)
            ? {
                content: [
                  { type: "text", text: read(root + "kit/" + a.name, "utf8") },
                ],
              }
            : error("Choose a kit document."),
        );

      if (a.includePrivateLink)
        return result(error("No link sharing on this stage."));
    }
    const response = await api(
      new Request("https://worldneverends.com/mcp", {
        method: "POST",
        headers: {
          authorization: "Bearer " + key,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      }),
    );
    const msg = await response.json();
    if (method === "tools/list")
      msg.result.tools.push(
        docTool,
        renderTool,
        ...(memory?.definitions ?? []),
      );
    if (method === "initialize" && msg.result)
      msg.result.instructions +=
        " In this private experiment, call render_draft with the saved id and digest for actual player frames and creator_guide.craft.refinement studies. Use the same review process with or without Memory. No public submission or link sharing.";
    if (method === "tools/call") {
      const data = msg.result?.structuredContent;
      appendFileSync(
        dir + "calls.jsonl",
        JSON.stringify({
          at: new Date(),
          name: params.name,
          section: params.arguments?.section,
          ok: !!msg.result && !msg.result.isError,
          digest: data?.digest,
          previous: decoded?.previous,
          request: await hash(params.arguments ?? {}),
        }) + "\n",
        { mode: 0o600 },
      );
      if (["save_draft", "edit_draft"].includes(params.name) && data?.digest) {
        const { recipe } = draft(data.id, data.digest);
        if ((await hash(recipe)) !== data.digest)
          throw Error("Draft digest mismatch");
        write(dir + data.digest + ".json", JSON.stringify(recipe), {
          mode: 0o600,
        });
        write(
          dir + "head.json",
          JSON.stringify(
            {
              id: data.id,
              digest: data.digest,
              detailPlan: decoded.detailPlan,
              craft: data.craft,
            },
            null,
            2,
          ),
          { mode: 0o600 },
        );
      }
    }
    return msg;
  }
  return {
    rpc,
    draft,
    dir,
    async call(name, args = {}) {
      let r = await rpc({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      });
      if (r.error || r.result?.isError)
        throw Error(r.error?.message ?? r.result.content[0].text);
      if (name === renderTool.name)
        return {
          ...r.result.structuredContent,
          frames: r.result.content.slice(1),
        };
      return r.result.structuredContent ?? r.result.content[0].text;
    },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const memory = process.env.WNE_SESSION
    ? (await import("./optional-memory.mjs")).connect()
    : undefined;
  const h = nativeHost(process.argv[2], { memory });
  for await (const l of createInterface({ input: process.stdin })) {
    let id = null;
    try {
      const req = JSON.parse(l);
      id = req.id;
      const msg = await h.rpc(req);
      if (msg) console.log(JSON.stringify(msg));
    } catch {
      console.log(
        JSON.stringify({
          id,
          jsonrpc: "2.0",
          error: { code: -32603, message: "Private request failed" },
        }),
      );
    }
  }
}
