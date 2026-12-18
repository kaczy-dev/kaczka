import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const root = process.env.KACZY_TEST_URL ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.GRAPHICS_BROWSER_PATH,
});
try {
  for (const [route, button] of [["/", ".btn-attack"], ["/battle", "#arena-attack"]]) {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      let seed = 43;
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.goto(root + route);
    const attack = page.locator(button);
    await attack.waitFor();
    await page.waitForFunction(() => localStorage.getItem("kaczygang.save.v1") !== null);
    const firstSave = await page.evaluate(() => JSON.parse(localStorage.getItem("kaczygang.save.v1")));
    assert.equal(firstSave.totals.roundsWon, 0);

    let attacks = 0;
    let equippedAfter = null;
    let furyCasts = 0;
    const goal = page.getByRole("button", { name: /Walcz tam/ }).first();
    const equip = page.locator('[aria-label="Lepszy łup"], .drop-overlay')
      .getByRole("button", { name: /^Załóż/ }).first();
    const fury = page.locator('button[data-skill="furia"]');

    while (attacks < 350 && !await goal.isVisible()) {
      if (await equip.isVisible()) {
        await equip.click();
        equippedAfter ??= attacks;
      }
      if (await fury.isEnabled() && await fury.isVisible()) {
        await fury.click();
        furyCasts++;
      }
      if (await goal.isVisible()) break;
      await attack.press("Enter");
      attacks++;
    }

    await goal.waitFor({ timeout: 5000 });
    assert.ok(equippedAfter !== null, "The player equipped loot in the first session");
    const beforeTravel = await page.evaluate(() => JSON.parse(localStorage.getItem("kaczygang.save.v1")));
    assert.equal(beforeTravel.totals.roundsWon, 1);
    await goal.click();
    await page.locator('.szczecin-scene[data-panorama="dworzec-niebuszewo"]').waitFor();
    const afterTravel = await page.evaluate(() => JSON.parse(localStorage.getItem("kaczygang.save.v1")));
    assert.equal(afterTravel.zoneId, 5);
    assert.equal(afterTravel.totals.roundsWon, 1);
    assert.equal(afterTravel.gold, beforeTravel.gold);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ route, attacks, equippedAfter, furyCasts, nextZone: "Dworzec Niebuszewo" }));
    await page.close();
  }
} finally {
  await browser.close();
}
