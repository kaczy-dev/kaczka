import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const root = process.env.KACZY_TEST_URL ?? "http://127.0.0.1:4219";
const browser = await chromium.launch({ executablePath: process.env.GRAPHICS_BROWSER_PATH, headless: true });

try {
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem("kaczygang.save.v1", JSON.stringify({ version: 7, level: 20, zoneId: 2, mobIndex: 0, mobHp: 100000, mobMaxHp: 100000, lastSavedTs: Date.now() }));
    });
    await page.goto(root, { waitUntil: "domcontentloaded" });
    const picker = page.getByRole("button", { name: "Wybierz technikę ataku" });
    const sheet = page.getByRole("dialog", { name: "Techniki ataku" });
    const attack = page.locator(".home-combat .btn-attack");
    const cycle = page.locator(".technique-cycle");
    await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => undefined);
    await picker.tap({ timeout: 30000 });
    await sheet.waitFor({ timeout: 5000 });
    assert.equal(await sheet.getByRole("button").count(), 9);
    const bounds = await sheet.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
    assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= height + 1);
    await sheet.getByRole("button", { name: "Soccer kick", exact: true }).tap();
    assert.equal(await attack.locator("small").textContent(), "Soccer kick");
    await sheet.waitFor({ state: "hidden" });
    await attack.focus();
    await page.keyboard.press("e");
    await attack.getByText("Z bańki", { exact: true }).waitFor({ timeout: 4000 });
    assert.equal(await attack.locator("small").textContent(), "Z bańki");
    await attack.click({ button: "right" });
    assert.equal(await attack.locator("small").textContent(), "Podbródkowy");
    await cycle.tap();
    assert.match(await cycle.getAttribute("aria-label"), /Combo/);
    await attack.tap();
    await attack.tap();
    await attack.tap();
    await page.getByText("Trójka! +10%", { exact: true }).waitFor({ timeout: 3000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log(width, height, "OK");
    await page.close();
  }
} finally {
  await browser.close();
}
