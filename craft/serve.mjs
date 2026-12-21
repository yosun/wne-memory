import { crossReview } from "./cross.mjs";
import fs from "node:fs";
import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { hash } from "../memory.js";
import { DatabaseSync } from "node:sqlite";
const ui = (f) => fs.readFileSync(new URL(f, import.meta.url));
process.chdir(new URL("../.local/craft/", import.meta.url).pathname);
const json = (f) => JSON.parse(fs.readFileSync(f)),
  exists = fs.existsSync,
  db = new DatabaseSync("trial.sqlite", { readOnly: true });
if (!exists("blind-key.json"))
  fs.writeFileSync(
    "blind-key.json",
    JSON.stringify(
      Array.from({ length: 5 }, () => (randomInt(2) ? "CM" : "MC")),
    ),
    { mode: 0o600 },
  );
const key = json("blind-key.json");
const labels = [
  "Composition",
  "Lighting",
  "Materials",
  "Depth",
  "Story",
  "Exploration",
];
const ratings = () =>
  exists("ratings.jsonl")
    ? fs
        .readFileSync("ratings.jsonl", "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((x) => JSON.parse(x))
    : [];
const asset = (i, s) => i + key[i - 1][s === "A" ? 0 : 1];
for (const port of [4335, 4336]) {
  const host = "127.0.0.1:" + port,
    blind = port === 4335;
  createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    const send = (t, b) => {
        res.setHeader("Content-Type", t);
        res.end(b);
      },
      html = (b) => send("text/html; charset=utf-8", b),
      data = (b) => send("application/json", JSON.stringify(b));
    try {
      if (
        req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== "http://" + host) ||
        db.prepare("select 1 from denied").get()
      )
        throw Error();
      const p = new URL(req.url, "http://" + host).pathname;
      if (p === "/") return html(ui("index.html"));
      if (["/play.js", "/worker.js", "/dashboard.js"].includes(p))
        return send(
          "text/javascript",
          p === "/dashboard.js"
            ? ui("dashboard.js")
            : fs.readFileSync(p === "/play.js" ? "app.js" : p.slice(1)),
        );
      if (p === "/style.css") return send("text/css", ui("style.css"));
      const report = json("audit.json");
      if (!blind && req.method === "GET" && p.startsWith("/x01/")) {
        if (p === "/x01/ui.js") return send("text/javascript", ui("cross.js"));
        const view = p.slice(5),
          result = crossReview(view, report.agents["5C"].revisions[2]);
        return view ? send("image/jpeg", result) : data(result);
      }
      if (p === "/data") {
        if (blind)
          return data({
            blind,
            labels,
            briefs: report.manifest.briefs,
            ready: key.map((_, i) =>
              ["C", "M"].every((a) => report.agents[i + 1 + a]?.selected),
            ),
          });
        const reviews = ratings().map(({ pair, values, when, note }) => ({
          pair,
          when,
          note,
          scores: Object.fromEntries(
            ["A", "B"].map((side) => [asset(pair, side), values[side]]),
          ),
        }));
        return data({
          blind,
          labels,
          briefs: report.manifest.briefs,
          ...report,
          reviews,
          checks: exists("checks.json") ? json("checks.json") : {},
        });
      }
      if (!blind && p === "/ledger")
        return send("text/csv", fs.readFileSync("usage.csv"));
      if (!blind && p === "/report")
        return send("text/plain; charset=utf-8", fs.readFileSync("REPORT.md"));
      if (
        blind &&
        p === "/review" &&
        req.method === "POST" &&
        req.headers.origin === "http://" + host
      ) {
        let b = "";
        for await (const part of req) {
          b += part;
          if (b.length > 5000) throw Error();
        }
        const { pair, values, note } = JSON.parse(b);
        if (
          !Number.isInteger(pair) ||
          pair < 1 ||
          pair > 5 ||
          !["A", "B"].every((k) =>
            labels.every((l) => [1, 2, 3, 4, 5].includes(values[k][l])),
          ) ||
          typeof note !== "string" ||
          !note.trim()
        )
          throw Error();
        fs.appendFileSync(
          "ratings.jsonl",
          JSON.stringify({ when: new Date(), pair, values, note }) + "\n",
          { mode: 0o600 },
        );
        return data({ saved: true });
      }
      const m = p.match(
        /^\/([1-5])([ABCM])\/(final|v[1-3])\/(Entrance|Contact|Oblique|left|right|play|recipe|turn)$/,
      );
      if (!m) throw Error();
      const [, i, side, which, what] = m;
      if (
        blind ? !"AB".includes(side) || which !== "final" : !"CM".includes(side)
      )
        throw Error();
      const agent = blind ? asset(i, side) : i + side,
        info = report.agents[agent],
        n = which === "final" ? info.selected : +which[1],
        prefix = agent + "/v" + n + ".",
        v = info.revisions[n - 1];
      if (!v.summary?.rendered) throw Error();
      if (what === "recipe") {
        const r = json(prefix + "recipe");
        if (hash(r) !== v.recipe) throw Error();
        delete r.citation;
        delete r.credit;
        delete r.description;
        r.title = "Study";
        return data(r);
      }
      if (what === "play")
        return html(
          `<meta charset=utf-8><style>body{margin:0;background:#14191d;color:#eff0ea;font:13px system-ui}canvas{display:block;width:100%;height:auto;touch-action:none}button{padding:8px 12px;background:#283337;color:white;border:none;cursor:pointer;margin:3px}</style><dialog></dialog><canvas></canvas><button>1 Entrance</button><button>2 Close</button><button>3 Oblique</button><button>R Walk</button><script type=module src="/play.js"></script>`,
        );
      if (what === "turn")
        return send("video/mp4", fs.readFileSync(agent + "/turn.mp4"));
      return send(
        "image/jpeg",
        fs.readFileSync(
          prefix + ({ left: "-0.48", right: "0.48" }[what] ?? what) + ".jpg",
        ),
      );
    } catch {
      res.writeHead(404);
      res.end("Unavailable");
    }
  }).listen(port, "127.0.0.1", () => console.log(host));
}
