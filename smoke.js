import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "./.local/node_modules/playwright/index.mjs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1300, height: 940 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 250));
  });
  await p.goto("http://127.0.0.1:4318/?measure");
  for (const i of [2, 0, 1, 3]) {
    if (i !== 2) await p.locator("#tabs button").nth(i).click();
    await p.waitForFunction(
      () => document.querySelector("#status").textContent !== "Building…",
      null,
      { timeout: 12000 },
    );
    assert.match(await p.locator("#status").textContent(), /WebGL 2/);
    console.log("WebGL 2 branch", i);
    await p.screenshot({ path: `.local/view${i}.png` });
    if (i === 2) {
      await p.locator("canvas").screenshot({ path: ".local/entrance.png" });
      for (const key of ["2", "3", "w"]) {
        await p.keyboard.press(key);
        await p.locator("canvas").screenshot({ path: `.local/shot${key}.png` });
      }
      const metrics = await p.evaluate(() => window.measure());
      console.log(metrics.renderer, metrics.median, metrics.p95);
      writeFileSync(
        ".local/performance.json",
        JSON.stringify({ ...metrics, browser: browser.version() }, null, 2),
      );
    }
  }
  await p.locator("#discover").click();
  await p.getByText(/Open Lagoon \/ illumination/).waitFor({ timeout: 2000 });
} finally {
  await browser.close();
}
