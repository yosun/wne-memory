import { createServer } from "node:http";
import { readFileSync, appendFileSync } from "node:fs";
import { build } from "./.local/node_modules/esbuild/lib/main.js";
import { search } from "./search.js";
import { hash } from "./memory.js";
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(".local/memory.db", { readOnly: true });
for (const [entry, out] of [
  ["viewer.js", "viewer"],
  [".local/engine/worker.js", "worker"],
])
  await build({
    entryPoints: [entry],
    bundle: true,
    format: "esm",
    outfile: `.local/${out}.js`,
    nodePaths: [".local/node_modules"],
  });
const json = (f) => JSON.parse(readFileSync(".local/" + f)),
  report = json("report.json"),
  port = 4318,
  host = "127.0.0.1:" + port;
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  try {
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== "http://" + host)
    )
      throw Error();
    const url = new URL(req.url, "http://" + host),
      p = url.pathname;
    const atlas = json("atlas.json");
    if (
      atlas.delivery !== report.manifest.delivery ||
      db.prepare("select 1 from denied").get()
    )
      throw Error();
    if (["/", "/viewer.js", "/worker.js"].includes(p)) {
      res.setHeader(
        "Content-Type",
        p === "/" ? "text/html; charset=utf-8" : "text/javascript",
      );
      return res.end(readFileSync(p === "/" ? "index.html" : ".local" + p));
    }
    res.setHeader("Content-Type", "application/json");
    const send = (x) => res.end(JSON.stringify(x));
    if (p === "/report") return send(report);
    if (p === "/search")
      return send(
        search(atlas.worlds, atlas.lamp, {
          query: url.searchParams.get("q") || "",
        }),
      );
    if (p === "/scene") {
      const i = Number(url.searchParams.get("i")),
        digest = report.branches[i].attempts.at(-1).result.digest,
        r = json("evidence/" + digest);
      if (hash(r) !== digest) throw Error();
      return send(r);
    }
    if (
      p === "/rating" &&
      req.method === "POST" &&
      req.headers.origin === "http://" + host
    ) {
      let body = "";
      for await (const part of req) {
        body += part;
        if (body.length > 4096) throw Error();
      }
      const rating = JSON.parse(body);
      appendFileSync(
        ".local/ratings.jsonl",
        JSON.stringify({ rating, at: new Date(), delivery: atlas.delivery }) +
          "\n",
      );
      return send({ saved: true });
    }
    throw Error();
  } catch {
    res.writeHead(404);
    res.end("Not available");
  }
}).listen(port, "127.0.0.1", () => console.log("http://" + host));
