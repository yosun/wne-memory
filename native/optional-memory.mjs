import { canonical } from "../.local/src/publication-files.js";
// A separate capability attached to the existing authoring host. No alternate draft head.
import { host, hash } from "../memory.js";
import { definitions } from "../memory-tools.js";
import { authorityFromFile } from "../external.js";
const record = {
  name: "memory_remember",
  description:
    "Record a private technique. Ordinary notes remain reported. A host-reviewed diagnostic must match the pinned procedure and evidence. Outcomes come only from the host.",
  inputSchema: {
    type: "object",
    properties: Object.fromEntries(
      [
        "digest",
        "name",
        "procedure",
        "conditions",
        "evidence",
        "idempotencyKey",
      ].map((k) => [k, { type: "string" }]),
    ),
    required: [
      "digest",
      "name",
      "procedure",
      "conditions",
      "evidence",
      "idempotencyKey",
    ],
    additionalProperties: false,
  },
};
export function connect({
  token = process.env.WNE_SESSION,
  database = process.env.WNE_MEMORY_DB,
  resolveEvidence,
} = {}) {
  const receipt = process.env.WNE_EXTERNAL_RECEIPTS;
  const service = host(database, {
    live: true,
    externalAuthority: receipt ? authorityFromFile(receipt) : undefined,
  });
  const s = service.state(token);
  if (!s) throw Error("Unknown host-bound Memory session");
  const exposed = definitions
    .filter((t) =>
      ["memory_search", "memory_inspect", "memory_recall", "memory_feedback"].includes(
        t.name,
      ),
    )
    .map((t) => ({
      ...t,
      inputSchema: {
        ...t.inputSchema,
        properties: Object.fromEntries(
          Object.entries(t.inputSchema.properties).filter(
            ([k]) => k !== "runId" && k !== "branchId",
          ),
        ),
        required: [],
      },
    }));
  if (resolveEvidence && !s.externalOnly) exposed.push(record);
  return {
    definitions: exposed,
    async call(name, args) {
      if (!exposed.some((t) => t.name === name)) throw Error("Unavailable");
      let request = { ...args, runId: s.runId, branchId: s.branchId };
      if (name === "memory_remember") {
        if (Object.keys(args).some(k => !Object.hasOwn(record.inputSchema.properties, k)))
          throw Error("Unexpected memory note fields");
        const evidence = await resolveEvidence(args.digest, args.evidence);
        if (
          !evidence ||
          hash(evidence) !== args.evidence ||
          evidence.digest !== args.digest
        )
          throw Error("Unverified evidence pin");
        request = { ...request, measurement: evidence };
        name = "remember_native";
      }
      const data = await service.call(token, name, request);
      return {
        content: [{ type: "text", text: canonical(data) }],
        structuredContent: data,
        isError: data.status === "error",
      };
    },
    close: () => service.close(),
  };
}
