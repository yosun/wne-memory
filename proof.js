// Private, point-in-time diagnostics, not evidence of a provider charge.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const id = process.env.CODEX_THREAD_ID;
if (!id) throw Error("Run from the authoring session only");
const { rows } = JSON.parse(
  execFileSync("nexus", ["codex", "usage", "--session", id, "--json"]),
);
const report = JSON.parse(readFileSync(".local/report.json"));
const stats = {
  observedAt: new Date(),
  candidate: report.branches[2].attempts.at(-1).result.digest,
  usageScope:
    "Partial session; not allocated to any attempt. No provider attribution.",
  requests: rows.map(({ model, fireworks, priced, turn }) => ({
    model,
    fireworks,
    priced,
    turn,
  })),
};
writeFileSync(".local/usage-check.json", JSON.stringify(stats, null, 2), {
  mode: 0o600,
});
console.log(
  rows.length,
  "rows;",
  rows.filter((r) => r.fireworks).length,
  "marked Fireworks",
);
