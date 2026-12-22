// Run against a local preview with Playwright available.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(process.env.GRAPHICS_PLAYWRIGHT_PACKAGE ?? import.meta.url);
const { chromium } = require("playwright-core");
const base = process.env.GRAPHICS_BASE_URL ?? "http://127.0.0.1:4173";
const saveKey = "kaczygang.save.v1";
const browser = await chromium.launch({
  executablePath: process.env.GRAPHICS_BROWSER_PATH,
  args: ["--enable-unsafe-swiftshader"],
});

async function assertFits(page, label) {
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(width[0] <= width[1], `${label}: page overflows (${width[0]} > ${width[1]})`);
}

async function readSave(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
}

async function attackOnce(page, attack) {
  const before = await readSave(page);
  await attack.tap();
  await page.waitForFunction(({ key, clicks }) => {
    return JSON.parse(localStorage.getItem(key))?.totals.clicks >= clicks;
  }, { key: saveKey, clicks: before.totals.clicks + 1 });
  const after = await readSave(page);
  assert.equal(after.totals.clicks, before.totals.clicks + 1);
  assert.ok(after.mobHp < before.mobHp);
}

try {
  for (const [width, height, largeText] of [[320, 568, true], [360, 720, false], [393, 852, false], [412, 915, false]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));

    await page.addInitScript(({ key, largeText }) => {
      Math.random = () => .99;
      if (localStorage.getItem(key)) return;
      localStorage.setItem("kaczygang.a11y.v2", JSON.stringify({ largeText, reduceMotion: true }));
      const sword = { id: "smoke-sword", name: "Pióropuszna Klinga", slot: "weapon", tier: "rare", itemLevel: 5, level: 0, baseStat: 12 };
      const egg = { id: "smoke-egg", name: "Złote Jajko", slot: "amulet", tier: "duck", itemLevel: 9, level: 0, baseStat: 12 };
      localStorage.setItem(key, JSON.stringify({
        version: 7, level: 12, gold: 75, zoneId: 0, mobIndex: 9, mobHp: 10000, mobMaxHp: 10000,
        lastSavedTs: Date.now(), shop: [{ id: "sword", item: sword, price: 40 }, { id: "egg", item: egg, price: 250 }],
      }));
    }, { key: saveKey, largeText });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator(".szczecin-scene").waitFor();
    if (largeText) await page.locator("html.large-text").waitFor({ state: "attached" });
    const attack = page.locator(".btn-attack");
    const nav = page.getByRole("navigation", { name: "Sekcje gry" });
    await assertFits(page, "combat");
    await attackOnce(page, attack);

    await nav.getByRole("button", { name: /Więcej/ }).tap();
    await page.getByRole("dialog", { name: "Więcej" }).getByRole("button", { name: "Sklep", exact: true }).tap();
    const panel = page.getByRole("tabpanel");
    await panel.getByRole("heading", { name: "Bagienny Sklep" }).waitFor();
    await assertFits(page, "shop");
    assert.equal(await page.getByRole("button", { name: /^Odśwież/ }).count(), 1);
    assert.ok(await panel.getByRole("button", { name: /Kup Złote Jajko/ }).isDisabled());
    await panel.getByText("Brakuje 175 złota", { exact: true }).waitFor();
    await panel.getByRole("button", { name: "Kup Pióropuszna Klinga za 40 złota" }).tap();
    await panel.getByText("Masz 35 złota", { exact: true }).waitFor();

    await nav.getByRole("button", { name: "Sprzęt", exact: true }).tap();
    const item = panel.locator(".tier-row").filter({ hasText: "Pióropuszna Klinga" });
    await item.getByRole("button", { name: "Rozwiń porównanie" }).tap();
    await panel.getByText("Statystyka", { exact: true }).waitFor();
    await assertFits(page, "item comparison");
    await item.getByRole("button", { name: "Załóż", exact: true }).tap();
    assert.ok(await attack.evaluate(button => button === document.activeElement));

    await page.setViewportSize({ width: 740, height: 400 });
    await assertFits(page, "landscape");
    await attackOnce(page, attack);
    await page.setViewportSize({ width, height });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".szczecin-scene").waitFor();
    assert.equal((await readSave(page)).equipped.weapon.id, "smoke-sword");
    assert.equal((await readSave(page)).gold, 35);
    assert.deepEqual(errors, []);
    console.log(`${width} × ${height}${largeText ? " (large text)" : ""}: combat, shop, gear, rotation and reload OK`);
    await page.close();
  }
} finally {
  await browser.close();
}
