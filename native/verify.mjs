import { nativeHost } from "./host.mjs";
import {
  preflight,
  craftReview,
} from "../.local/native/platform/server/craft.mjs";
import { validate } from "../.local/native/platform/validate.mjs";
import { variation } from "../.local/native/platform/engine/variants.js";
import { reviewed } from "../.local/native/platform/engine/reviewed.js";
import { hash } from "../.local/native/platform/server/recipe-digest.mjs";
import { withReviewPlayer } from "../.local/native/platform/tools/review-player.mjs";
import { featureUsage } from "../realism.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
export async function verify(
  stage,
  { size = 1600, phase = 3.93, revision, routes, plan, variant } = {},
) {
  const h = nativeHost(stage);
  const head = JSON.parse(readFileSync(h.dir + "head.json"));
  const { id } = head,
    digest = revision ?? head.digest;
  const { recipe: source } = h.draft(id, digest);
  assert.equal(await hash(source), digest);
  await validate(source, { reviewed });
  if (variant !== undefined)
    assert.ok(
      typeof variant === "string" && Object.hasOwn(source.variants ?? {}, variant),
      "Unknown variant",
    );
  const recipe = variation(source, variant);
  const selected = plan ?? head.detailPlan;
  preflight(recipe, selected);
  const review = { ...selected, ...(routes ? { routes } : {}) };
  const report = await h.call("read_draft", { id, digest, review });
  assert.equal(report.digest, digest);
  const craft = craftReview(recipe, review);
  assert.ok(craft.meshPlacements > 0);
  assert.ok(!craft.routes || craft.routes.every((r) => r.pass));
  const dir = h.dir + digest + "/" + (variant ? "variant-" + variant + "/" : "");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const result = await withReviewPlayer("src/player.js", async (page) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 450));
    });
    const out = await page.evaluate(
      async ({ recipe, size, phase, variant }) => {
        document.body.append(document.createElement("dialog"));
        const { preparePlay } = await import("/render.js");
        const { world } = await preparePlay(
          recipe,
          new AbortController().signal,
          undefined,
          { variant },
        );
        const { c, r } = world;
        const gl = r.getContext();
        const ratio = 16 / 9;
        const height = Math.round(size / ratio);
        r.setDrawingBufferSize(size, height, 1);
        world.film?.setFullResolution?.(size, height);
        c.aspect = ratio;
        const authored = recipe.style?.framing?.[0] ?? 66;
        c.fov = Math.max(
          authored,
          (360 / Math.PI) *
            Math.atan((2 * Math.tan((authored * Math.PI) / 360)) / ratio),
        );
        c.updateProjectionMatrix();
        function draw(p, clay = false) {
          c.position.set(...p.slice(0, 3));
          c.rotation.set(p[4], p[3], 0, "YXZ");
          world.fireworks?.update(Math.max(0, phase - 3.93), !clay);
          world.draw(phase, false, clay);
          if (
            gl.getError() !== gl.NO_ERROR ||
            gl.isContextLost() ||
            r.info.programs.some((p) => p.diagnostics?.runnable === false)
          )
            throw Error("Invalid WebGL frame");
        }
        const frames = {};
        for (const [name, p] of Object.entries(recipe.views)) {
          if (!/^[a-zA-Z0-9_-]+$/.test(name)) continue;
          for (const clay of [false, true]) {
            draw(p, clay);
            frames[name + (clay ? "-clay" : "")] = r.domElement
              .toDataURL("image/jpeg", 0.98)
              .split(",")[1];
          }
        }
        const px = new Uint8Array(4),
          samples = [];
        const pose = Object.values(recipe.views)[0];
        for (let i = -5; i < 30; i++) {
          const t = performance.now();
          draw([
            ...pose.slice(0, 3),
            pose[3] + 0.34 * Math.sin((i * Math.PI) / 15),
            pose[4],
          ]);
          gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          if (i >= 0) samples.push(performance.now() - t);
        }
        samples.sort((a, b) => a - b);
        const stats = {
          resolution: [size, height],
          fov: c.fov,
          phase,
          software: world.software,
          renderer: gl.getParameter(
            gl.getExtension("WEBGL_debug_renderer_info")
              .UNMASKED_RENDERER_WEBGL,
          ),
          samples,
          median: (samples[14] + samples[15]) / 2,
          p95: samples[28],
          fogActive: !!world.film?.uniforms.fogActive?.value,
          shapes: world.details,
        };
        world.dispose();
        return { frames, stats };
      },
      { recipe, size, phase, variant },
    );
    assert.deepEqual(errors, []);
    return out;
  });
  for (const [name, b] of Object.entries(result.frames))
    writeFileSync(dir + name + ".jpg", Buffer.from(b, "base64"));
  const summary = {
    digest,
    variant,
    craft,
    features: featureUsage(recipe),
    ...result.stats,
  };
  writeFileSync(dir + "evidence.json", JSON.stringify(summary, null, 2));
  return { dir, summary };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { dir, summary } = await verify(process.argv[2], {
    size: Number(process.argv[3] ?? 1600),
    variant: process.argv[4],
  });
  console.log(
    dir,
    summary.craft,
    summary.features,
    summary.median,
    summary.p95,
  );
}
