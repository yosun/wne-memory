import {
  encodeDraftCall,
  argumentDigest,
} from "../.local/native/platform/server/draft-transport.mjs";
import { hash } from "../.local/native/platform/server/recipe-digest.mjs";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
// A model supplies text, never an invented checksum. Preserve the original input
// including duplicate names so native decoding can refuse ambiguous requests.
export async function sendVerified(host, name, original, expected) {
  const args = typeof original === "string" ? JSON.parse(original) : original;
  const expectedRecipeDigest = await hash(expected);
  const payload = await encodeDraftCall(name, {
    ...args,
    expectedRecipeDigest,
  });
  if (typeof original === "string") {
    const { unpackDraftCall } =
      await import("../.local/native/platform/server/draft-transport.mjs");
    await unpackDraftCall(name, {
      argumentsJson: original,
      argumentsDigest: await argumentDigest(name, args),
    });
  }
  const saved = await host.call(name, payload);
  assert.equal(saved.digest, expectedRecipeDigest);
  const pin = { id: saved.id, digest: saved.digest },
    read = await host.call("read_draft", pin);
  assert.equal(read.head, saved.digest);
  assert.equal(read.digest, saved.digest);
  const actual = host.draft(saved.id, saved.digest).recipe;
  assert.equal(await hash(actual), expectedRecipeDigest);
  assert.deepEqual(actual, JSON.parse(JSON.stringify(expected)));
  assert.deepEqual(Object.keys(actual.views), Object.keys(expected.views));
  if (read.recipe) assert.equal(await hash(read.recipe), saved.digest);
  const proof = {
    tool: name,
    argumentsDigest: payload.argumentsDigest,
    expectedRecipeDigest,
    returned: saved.digest,
    stored: await hash(actual),
    readback: read.digest,
    orderedViews: Object.keys(actual.views),
    encodedBytes: Buffer.byteLength(payload.argumentsJson),
  };
  writeFileSync(
    host.dir + saved.digest + ".transport.json",
    JSON.stringify(proof, null, 2),
    { mode: 0o600 },
  );
  return saved;
}
