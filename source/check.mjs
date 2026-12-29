import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  let errors = [];
  await page.addInitScript(() => {
    window.Audio = class extends Audio {
      constructor(...args) {
        super(...args);
        window.track = this;
      }
    };
  });
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  page.setDefaultTimeout(9000);
  await page.goto(pathToFileURL(process.argv[2] || "dist/index.html").href);
  await page.waitForTimeout(700);
  const snap = async (n) => page.screenshot({ path: n + ".jpg", quality: 90 });
  await snap("menu");
  const click = (id) => page.click('[data-id="' + id + '"]');
  await click("help");
  await click("menu");
  await click("settings");
  await page.selectOption("#quality", { index: 1 });
  await click("menu");
  await click("play");
  await page.waitForSelector("#hud:not([hidden])");
  await page.waitForFunction(
    () =>
      window.track.currentTime > 0.5 &&
      !window.track.paused &&
      window.track.loop,
  );
  await page.waitForFunction(() =>
    document.getElementById("mission").innerText.includes("RELAY"),
  );
  await snap("relay");
  await page.mouse.click(412, 400);
  await page.waitForFunction(() =>
    document.getElementById("mission").innerText.includes("STUNNED"),
  );
  await snap("unlocked");
  await page.keyboard.down("a");
  await page.waitForFunction(() =>
    document.getElementById("power").innerText.includes("MAX POWER"),
  );
  await page.keyboard.up("a");
  await snap("max");
  await page.mouse.move(850, 198);
  await page.mouse.down({ button: "right" });
  await page.mouse.click(850, 198);
  await page.waitForTimeout(850);
  await snap("arena");
  await page.mouse.up({ button: "right" });
  await page.mouse.click(850, 198);
  await page.keyboard.down("a");
  await page.keyboard.press("Space");
  await page.waitForTimeout(850);
  await page.keyboard.up("a");
  await page.keyboard.press("Escape");
  assert(await page.evaluate(() => window.track.paused));
  await click("run");
  await page.waitForFunction(() => !window.track.paused);
  console.log(await page.locator("#hud").innerText());
  assert(!errors.length);
} finally {
  await browser.close();
}
