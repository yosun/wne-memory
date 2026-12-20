import { createInterface } from "node:readline";
import { host, tools } from "./memory.js";
import { authorityFromFile } from "./external.js";
const h = process.env.WNE_EXTERNAL_RECEIPTS
    ? host(process.env.WNE_MEMORY_DB, {
        live: true,
        externalAuthority: authorityFromFile(process.env.WNE_EXTERNAL_RECEIPTS),
      })
    : host(),
  token = process.env.WNE_SESSION;
if (!token || !h.state(token)) throw Error("Missing host-bound session");
import { definitions } from "./memory-tools.js";
for await (const line of createInterface({ input: process.stdin })) {
  let id = null;
  try {
    const req = JSON.parse(line);
    if (req.id === undefined) continue;
    id = req.id;
    const { method, params } = req;
    let result;
    if (method === "initialize")
      result = {
        protocolVersion: "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "wne-memory", version: "0.1.0" },
      };
    else if (method === "ping") result = {};
    else if (method === "tools/list") result = { tools: definitions };
    else if (method === "tools/call" && tools.includes(params.name)) {
      const data = await h.call(token, params.name, params.arguments);
      result = {
        content: [{ type: "text", text: JSON.stringify(data) }],
        structuredContent: data,
        isError: data.status === "error",
      };
    } else throw Error();
    console.log(JSON.stringify({ jsonrpc: "2.0", id, result }));
  } catch {
    console.log(
      JSON.stringify({
        jsonrpc: "2.0",
        id,
        error: { code: -32600, message: "Invalid request" },
      }),
    );
  }
}
h.close();
