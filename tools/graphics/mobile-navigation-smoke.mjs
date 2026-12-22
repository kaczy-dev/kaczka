import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(process.env.GRAPHICS_PLAYWRIGHT_PACKAGE ?? import.meta.url);
const { chromium } = require("playwright-core");
const base = process.env.GRAPHICS_BASE_URL ?? "http://127.0.0.1:4173";
const checkShop = process.env.GRAPHICS_CHECK_SHOP === "1";
const browser = await chromium.launch({ executablePath: process.env.GRAPHICS_BROWSER_PATH });

try {
  for (const [width, height] of [[320, 568], [390, 844], [740, 400]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator(".szczecin-scene").waitFor();
    const nav = page.getByRole("navigation", { name: "Sekcje gry" });
    const state = name => nav.getByRole("button", { name, pressed: true }).waitFor();
    const select = name => nav.getByRole("button", { name }).tap();
    await state("Walka");
    await select("Sprzęt");
    await state("Sprzęt");
    if (checkShop) {
      await page.getByRole("button", { name: "Przejdź do sklepu" }).tap();
      await page.getByRole("heading", { name: "Bagienny Sklep" }).waitFor();
      await state(/^Więcej/);
      const comparison = page.locator(".shop-offer-impact").first();
      await comparison.waitFor();
      assert.match(await comparison.textContent(), /Po założeniu.*\d+ → \d+/);
      await page.getByRole("group", { name: "Szybkie akcje" }).getByRole("button", { name: "Sprzęt", exact: true }).tap();
      await state("Sprzęt");
    }
    await select(/^Misje/);
    await state(/^Misje/);
    await select(/^Więcej/);
    await page.getByRole("dialog", { name: "Więcej" }).getByRole("button", { name: "Sklep", exact: true }).tap();
    await state(/^Więcej/);
    await select("Walka");
    await state("Walka");
    await page.locator(".btn-attack").tap();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log(`${width} × ${height}: mobile navigation OK${checkShop ? " · shop shortcut and comparison OK" : ""}`);
    await page.close();
  }
} finally {
  await browser.close();
}
