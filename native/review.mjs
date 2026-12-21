import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { nativeHost } from "./host.mjs";
import { saveReview } from "../.local/native/platform/tools/refine.mjs";

// A trusted local operator can resolve the last recorded save. The MCP tool
// itself always requires an explicit draft ID and immutable revision digest.
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    latest: { type: "boolean" },
    id: { type: "string" },
    digest: { type: "string" },
    before: { type: "string" },
    variant: { type: "string" },
    study: { type: "string" },
    view: { type: "string", multiple: true },
  },
});
const { latest, view, ...args } = values;
if (
  positionals.length !== 1 ||
  (latest
    ? args.id !== undefined || args.digest !== undefined
    : !args.id || !args.digest)
)
  throw Error(
    "Choose STAGE and either --latest or both --id ID and --digest DIGEST.",
  );
const h = nativeHost(positionals[0], { catalogEnabled: false });
if (latest) {
  const { id, digest } = JSON.parse(readFileSync(h.dir + "head.json", "utf8"));
  Object.assign(args, { id, digest });
}
if (view) args.names = view;
const { frames, order, capture, ...source } = await h.call(
  "render_draft",
  args,
);
const dir = h.dir + "review-" + randomUUID();
await saveReview(dir, { frames, order, capture: { ...capture, source } });
console.log(
  JSON.stringify(
    {
      dir,
      ...source,
      order,
      software: capture.software,
      fogActive: capture.fogActive,
      signals: capture.probes.after.signals,
    },
    null,
    2,
  ),
);
