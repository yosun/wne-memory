// Local-only study import. Never promote a causal explanation from a paired observation.
import { readFileSync } from "node:fs";
import { hash } from "./memory.js";
export function pairedStudy(file) {
  const text = readFileSync(file, "utf8");
  const m = text.match(
    /At (\d+) × (\d+) in (.+?), median synchronized draw times were ([\d.]+) ms as authored, ([\d.]+) ms after rain/,
  );
  if (!m) throw Error("Study requires review");
  const observation = {
    subject: hash(text),
    scope: "original scene",
    basis: "measurement",
    verification: "reported",
    currency: "unknown",
    device: m[3],
    resolution: [+m[1], +m[2]],
    metric: "median synchronized draw ms",
    comparison: "combined after-rain changes",
    values: [+m[4], +m[5]],
  };
  return {
    observation,
    supports: (claim) => hash(claim) === hash(observation),
  };
}
