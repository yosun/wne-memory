import { tools } from "./memory.js";
const schema = {
  memory_search: [
    "Find permitted Atlas revisions. Query and required filters are intersected.",
    {
      query: "string",
      required: "object",
      cursor: "integer",
      limit: "integer",
      operation: "string",
    },
  ],
  memory_recall: [
    "Retrieve eligible evidence from this frozen snapshot. Optional pins restrict selection. Intent and recent WNE signals rank delivery. Read diagnostic outcomes and limits with each procedure. Refuted predictions are counterexamples.",
    {
      intent: "string",
      signals: "array",
      plan: "string",
      pins: "array",
      required: "object",
      limit: "integer",
      maxContextTokens: "integer",
    },
  ],
  memory_inspect: [
    "Read a permitted record ID, world revision or component ID.",
    { pin: "string" },
  ],
  memory_apply: [
    "Preview by default. Use placeAlongPath.v1 with method ID and parameters or manual.v1 with assets.",
    {
      target: "string",
      source: "object",
      expectedHead: "string",
      operation: "string",
      method: "string",
      parameters: "object",
      assets: "array",
      dryRun: "boolean",
      summary: "string",
    },
  ],
  memory_evaluate: [
    "Run the mandatory quay checks on your pending candidate.",
    { candidate: "string" },
  ],
  memory_remember: [
    "Record private placement parameters after host assessment. Claim remains reported.",
    { claim: "string", parameters: "object", evidence: "string" },
  ],
  memory_feedback: [
    "Record whether an inherited capability helped, was redundant, or failed. This affects future ranking only.",
    {
      capability: "string",
      outcome: "string",
      evidence: "string",
      notes: "string",
    },
  ],
};
export const definitions = tools.map((name, i) => {
  const [description, fields] = schema[name];
  const properties = Object.fromEntries(
    Object.entries({
      runId: "string",
      branchId: "string",
      ...fields,
      ...(i >= 3 ? { idempotencyKey: "string" } : {}),
    }).map(([k, type]) => [k, { type }]),
  );
  return {
    name,
    description,
    inputSchema: {
      type: "object",
      properties,
      required: ["runId", "branchId", ...(i >= 3 ? ["idempotencyKey"] : [])],
      additionalProperties: false,
    },
  };
});
