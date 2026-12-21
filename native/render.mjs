import { readFileSync } from "node:fs";
import schema from "../.local/native/platform/public/schema.json" with { type: "json" };
import { hash } from "../.local/native/platform/server/recipe-digest.mjs";
import { craftReview } from "../.local/native/platform/server/craft.mjs";
import { validate } from "../.local/native/platform/validate.mjs";
import { reviewed } from "../.local/native/platform/engine/reviewed.js";
import { variation } from "../.local/native/platform/engine/variants.js";

const pin = { type: "string", pattern: "^[a-f0-9]{64}$" };
const studies = ["lighting", "local", "isolate", "clay"];
export const renderTool = {
  name: "render_draft",
  description:
    "Inspect a pinned local draft with WNE's player. Returns images in order plus light reach, shadows, materials, geometry and motion diagnostics. " +
    "The opening is automatic. Use clay for paired finished and matte views, lighting for two alternative rigs. " +
    "Use before for a matched comparison, local for finish edits on fixed geometry, isolate for global lighting on final geometry. " +
    "These are author diagnostics. Keep the report and labels out of blind reviews.",
  annotations: { readOnlyHint: true, openWorldHint: false },
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["id", "digest"],
    properties: {
      id: pin,
      digest: pin,
      before: {
        ...pin,
        description: "Another saved revision of this same draft.",
      },
      variant: schema.properties.variants.propertyNames,
      study: { type: "string", enum: studies },
      names: {
        type: "array",
        maxItems: 3,
        uniqueItems: true,
        items: { type: "string", minLength: 1, maxLength: 64 },
        description:
          "Up to three camera names from the baseline. Use [] for the opening alone.",
      },
    },
  },
};

// Only explicit author-facing messages cross the MCP boundary. Browser and
// filesystem errors can include paths, code fragments or host details.
class RenderRequestError extends Error {}

export function renderFailure(error) {
  if (error instanceof RenderRequestError) return error.message;
  if (error?.message?.includes("Local comparisons require"))
    return "Local comparisons require a fixed layout. Use matched frames for geometry edits.";
  return "Local render failed. Check the saved revision, browser and pinned renderer.";
}

function installedStack() {
  try {
    const { app, kit } = JSON.parse(
      readFileSync(
        new URL("../.local/native/platform/stack.json", import.meta.url),
      ),
    );
    if (
      [app, kit].every(
        (pin) => typeof pin === "string" && /^[0-9a-f]{40}$/.test(pin),
      )
    )
      return { app, kit };
  } catch {
    // Missing or invalid provenance requires a fresh local install.
  }
  throw new RenderRequestError(
    "The renderer needs its pinned installation. Run sh native/setup.sh in Memory.",
  );
}

const isPin = (value) =>
  typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
function checkRequest(input) {
  const fields = renderTool.inputSchema.properties;
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some((key) => !Object.hasOwn(fields, key)) ||
    !isPin(input.id) ||
    !isPin(input.digest)
  )
    throw new RenderRequestError(
      "Supply the local draft ID and its exact saved digest. Unknown fields are refused.",
    );
  const { digest, before, names, study, variant } = input;
  if (before !== undefined && (!isPin(before) || before === digest))
    throw new RenderRequestError(
      "Choose a distinct earlier digest of this draft.",
    );
  if (study !== undefined && !studies.includes(study))
    throw new RenderRequestError("Choose lighting, local, isolate or clay.");
  if ((study === "lighting" || study === "clay") && before)
    throw new RenderRequestError("Use a single digest for lighting or clay.");
  if ((study === "local" || study === "isolate") && !before)
    throw new RenderRequestError("Supply before for a local or isolate study.");
  if (
    variant !== undefined &&
    (typeof variant !== "string" ||
      !new RegExp(fields.variant.pattern).test(variant))
  )
    throw new RenderRequestError("Invalid variant name.");
  if (
    names !== undefined &&
    (!Array.isArray(names) ||
      names.length > 3 ||
      new Set(names).size !== names.length ||
      names.some(
        (name) => typeof name !== "string" || !name.length || name.length > 64,
      ))
  )
    throw new RenderRequestError("Choose up to three distinct named views.");
}

// These advisories do not change the recipe or score a deliberate style choice.
function authoringSignals(recipe) {
  const { placements, stockPlacements, meshPlacements, findings } =
    craftReview(recipe);
  const keys = new Set();
  for (const [shape, material] of recipe.objects)
    for (const key of recipe.slots?.[shape] ?? [material]) keys.add(key);
  const plainBumpMaterials = [...keys].filter((key) => {
    const surface = recipe.surfaces?.[key];
    return surface?.kind === "plain" && surface.bump > 0;
  });
  if (plainBumpMaterials.length)
    findings.push(
      "Plain surfaces have no base bump map. Inspect the assigned finish or model the relief.",
    );
  return {
    placements,
    stockPlacements,
    meshPlacements,
    plainBump: plainBumpMaterials.length,
    plainBumpMaterials,
    findings,
  };
}

// Stage identity comes from the host. No browser, file, recipe or credential
// can be supplied by a caller. Both experiment arms use this exact path.
export function draftRenderer({ authorize, draft }) {
  let busy = false;
  return async function render(input) {
    checkRequest(input);
    if (busy)
      throw new RenderRequestError("Wait for the current render to finish.");
    busy = true;
    try {
      const { id, digest, before, names, study, variant } = input;
      async function load(pin) {
        const access = await authorize({ id, digest: pin, field: "views" });
        if (access?.id !== id || access.digest !== pin)
          throw new RenderRequestError(
            "Draft revision unavailable in this stage.",
          );
        const { recipe } = draft(id, pin);
        if ((await hash(recipe)) !== pin)
          throw new RenderRequestError("Draft digest mismatch.");
        await validate(recipe, { reviewed });
        if (
          variant !== undefined &&
          !Object.hasOwn(recipe.variants ?? {}, variant)
        )
          throw new RenderRequestError(
            "Unknown variant on a selected revision.",
          );
        return variation(recipe, variant);
      }
      const after = await load(digest);
      const baseline = before ? await load(before) : null;
      if (
        names?.some((name) => !Object.hasOwn((baseline ?? after).views, name))
      )
        throw new RenderRequestError("Unknown camera on the baseline.");
      const stack = installedStack();
      const { playerFrames } = await import("./player-frames.mjs");
      const { frames, order, capture } = await playerFrames({
        before: baseline,
        after,
        names,
        study,
        variant,
      });
      // Access to a revision can change during the browser run.
      await load(digest);
      if (before) await load(before);
      const data = {
        id,
        digest,
        ...(before && { before }),
        ...(variant && { variant }),
        stack,
        order,
        capture,
        authoring: authoringSignals(after),
      };
      return {
        structuredContent: data,
        content: [{ type: "text", text: JSON.stringify(data) }, ...frames],
      };
    } finally {
      busy = false;
    }
  };
}
