// Run against an already running local preview in a fresh browser context.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium, webkit, firefox } = createRequire(import.meta.url)("playwright-core");
const type = process.argv[2] ?? "chromium";
const browserType = { chromium, firefox, webkit }[type];
assert.ok(browserType, "Expected chromium, firefox or webkit");
const port = Number(process.env.PORT ?? 4173);
const browser = await browserType.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, hasTouch: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const stage = page.locator(".szczecin-scene");
  const canvas = stage.locator("canvas.city-gpu");
  const root = "http://127.0.0.1:" + port;
  const seed = async (zoneId, mobIndex) => {
    await page.evaluate(
      ({ zoneId, mobIndex }) => {
        localStorage.setItem(
          "kaczygang.save.v1",
          JSON.stringify({
            version: 7,
            level: 40,
            zoneId,
            mobIndex,
            mobHp: 10000,
            mobMaxHp: 10000,
            lastSavedTs: Date.now(),
          }),
        );
        window.dispatchEvent(new Event("kaczygang:save-replaced"));
      },
      { zoneId, mobIndex },
    );
  };
  const landmarks = [
    "waly-chrobrego",
    "park-kasprowicza",
    "lucznicza",
    "szmaragdowe",
    "quistorp",
    "dworzec-niebuszewo",
    "lasztownia",
    "zamek",
    "manhattan",
    "pub-klatka-43",
  ];
  for (const route of ["/", "/battle", "/training"]) {
    await page.goto(root + route, { waitUntil: "domcontentloaded" });
    await stage.waitFor();
    await canvas.waitFor();
    if (route !== "/training") {
      const portraits = new Set();
      for (const [index, id] of landmarks.entries()) {
        for (const mobIndex of [0, 1, 9]) {
          const old = await page.locator(".combat-target-pose img").first().getAttribute("src");
          await seed(index, mobIndex);
          await page.locator('.szczecin-scene[data-landmark="' + id + '"]').waitFor();
          if (index || mobIndex)
            await page.waitForFunction(
              (old) =>
                document.querySelector(".combat-target-pose img")?.getAttribute("src") !== old,
              old,
            );
          const img = page.locator(".combat-target-pose img");
          portraits.add(
            await img.evaluate(async (i) => {
              await i.decode();
              return i.src;
            }),
          );
          assert.equal(await canvas.count(), 1);
        }
      }
      assert.equal(portraits.size, 30);
      await seed(5, 1);
      await page.locator(".city-discovery-trigger button").tap();
      await page.locator(".city-discovery-point button").tap();
      if (await page.locator(".secret-duck").isEnabled()) await page.locator(".secret-duck").tap();
      await page.locator(".secret-duck:disabled").waitFor();
      await page.keyboard.press("Escape");
    }
    await page.locator("button[data-skill=furia]").first().tap();
    await page.locator(".city-gpu[data-effect=furia]").waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await canvas.waitFor({ state: "detached" });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await canvas.waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(type, "OK");
} finally {
  await browser.close();
}
