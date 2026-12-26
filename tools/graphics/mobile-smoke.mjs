// Run against a local preview with Playwright available.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(process.env.GRAPHICS_PLAYWRIGHT_PACKAGE ?? import.meta.url);
const { chromium } = require("playwright-core");
const base = process.env.GRAPHICS_BASE_URL ?? "http://127.0.0.1:4173";
const checkFilterMemory = process.env.GRAPHICS_CHECK_FILTER_MEMORY === "1";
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
  const profiles = [
    [320, 568, true, 0],
    [360, 720, false, 2],
    [390, 844, false, 5],
    [390, 844, false, 6],
    [390, 844, false, 7],
    [393, 852, false, 1],
    [393, 852, false, 8],
    [412, 915, false, 3],
    [412, 915, false, 9],
    [430, 932, false, 4],
  ];
  for (const [width, height, largeText, zoneId] of profiles) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));

    await page.addInitScript(({ key, largeText, zoneId }) => {
      Math.random = () => .99;
      if (localStorage.getItem(key)) return;
      localStorage.setItem("kaczygang.a11y.v2", JSON.stringify({ largeText, reduceMotion: true }));
      const sword = { id: "smoke-sword", name: "Pióropuszna Klinga", slot: "weapon", tier: "rare", itemLevel: 5, level: 0, baseStat: 12 };
      const egg = { id: "smoke-egg", name: "Złote Jajko", slot: "amulet", tier: "duck", itemLevel: 9, level: 0, baseStat: 12 };
      localStorage.setItem(key, JSON.stringify({
        version: 7, level: zoneId === 4 ? 35 : 22, gold: 75, zoneId, mobIndex: 9, mobHp: 10000, mobMaxHp: 10000,
        lastSavedTs: Date.now(), shop: [{ id: "sword", item: sword, price: 40 }, { id: "egg", item: egg, price: 250 }],
      }));
    }, { key: saveKey, largeText, zoneId });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator(".szczecin-scene").waitFor();
    if (zoneId === 1) {
      await page.locator('.szczecin-scene[data-landmark="park-kasprowicza"]').waitFor();
      const position = await page.locator(".szczecin-scene picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "58% 62%");
    }
    if (zoneId === 2) {
      await page.locator('.szczecin-scene[data-landmark="lucznicza"]').waitFor();
      await page.locator(".lucznicza-plaque").getByText("43", { exact: true }).waitFor();
      const position = await page.locator(".szczecin-scene picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "44% 66%");
      const plaque = await page.locator(".lucznicza-plaque").boundingBox();
      const portrait = await page.locator(".combat-target-pose .boss-portrait").boundingBox();
      assert.ok(plaque && portrait && plaque.x + plaque.width <= portrait.x);
      await page.getByRole("button", { name: /^Atlas stref/ }).tap();
      const atlas = page.getByRole("dialog", { name: "Atlas stref" });
      await atlas.getByText("Mapa ulicy Łuczniczej", { exact: true }).tap();
      for (const number of [43, 41, 39]) {
        const link = atlas.getByRole("link", { name: `Łucznicza ${number} w Google Maps` });
        const url = new URL(await link.getAttribute("href"));
        assert.equal(url.hostname, "www.google.com");
        assert.equal(url.searchParams.get("query"), `Łucznicza ${number}, Szczecin`);
      }
      await atlas.getByText("Brama Portowa", { exact: true }).tap();
      await atlas.getByRole("link", { name: "Otwórz w Google Maps" }).waitFor();
      await page.keyboard.press("Escape");
      await atlas.waitFor({ state: "hidden" });
    }
    if (zoneId === 3) {
      const scene = page.locator('.szczecin-scene[data-landmark="szmaragdowe"]');
      await scene.waitFor();
      const position = await scene.locator("picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "54% 72%");
      const board = await scene.boundingBox();
      const portrait = await page.locator(".combat-target-pose .boss-portrait").boundingBox();
      assert.ok(board && portrait && portrait.x + portrait.width / 2 < board.x + board.width / 2);
    }
    if (zoneId === 4) {
      const scene = page.locator('.szczecin-scene[data-landmark="quistorp"]');
      await scene.waitFor();
      const position = await scene.locator("picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "55% 28%");
      const board = await scene.boundingBox();
      const portrait = await page.locator(".combat-target-pose .boss-portrait").boundingBox();
      assert.ok(board && portrait && portrait.x + portrait.width / 2 > board.x + board.width / 2);
      assert.ok(portrait.x + portrait.width <= board.x + board.width);
    }
    if (zoneId === 5) {
      const scene = page.locator('.szczecin-scene[data-landmark="dworzec-niebuszewo"]');
      await scene.waitFor();
      const position = await scene.locator("picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "64% 38%");
      const board = await scene.boundingBox();
      const portrait = await page.locator(".combat-target-pose .boss-portrait").boundingBox();
      assert.ok(board && portrait && portrait.x >= board.x);
      assert.ok(portrait.x + portrait.width / 2 < board.x + board.width / 2);
    }
    if (zoneId === 6) {
      const scene = page.locator('.szczecin-scene[data-landmark="lasztownia"]');
      await scene.waitFor();
      const position = await scene.locator("picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "30% 20%");
      const board = await scene.boundingBox();
      const portrait = await page.locator(".combat-target-pose .boss-portrait").boundingBox();
      assert.ok(board && portrait && portrait.x + portrait.width / 2 > board.x + board.width / 2);
      assert.ok(portrait.x + portrait.width <= board.x + board.width);
    }
    if (zoneId === 7) {
      const scene = page.locator('.szczecin-scene[data-landmark="zamek"]');
      await scene.waitFor();
      const position = await scene.locator("picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "68% 22%");
      const board = await scene.boundingBox();
      const portrait = await page.locator(".combat-target-pose .boss-portrait").boundingBox();
      assert.ok(board && portrait && portrait.x >= board.x);
      assert.ok(portrait.x + portrait.width / 2 < board.x + board.width / 2);
    }
    if (zoneId === 8 || zoneId === 9) {
      const market = zoneId === 8;
      const scene = page.locator(`.szczecin-scene[data-landmark="${market ? "manhattan" : "pub-klatka-43"}"]`);
      await scene.waitFor();
      const position = await scene.locator("picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, market ? "28% 34%" : "84% 18%");
      const board = await scene.boundingBox();
      const portrait = await page.locator(".combat-target-pose .boss-portrait").boundingBox();
      assert.ok(board && portrait && portrait.x >= board.x && portrait.x + portrait.width <= board.x + board.width);
      assert.equal(portrait.x + portrait.width / 2 > board.x + board.width / 2, market);
    }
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
    const search = panel.getByRole("searchbox", { name: "Szukaj w plecaku" });
    await search.fill("pioro klinga");
    await panel.getByRole("status").getByText("Pasujące przedmioty · 1", { exact: true }).waitFor();
    if (checkFilterMemory && (width === 320 || width === 430)) {
      const rare = panel.getByRole("group", { name: "Rzadkość przedmiotu" }).getByRole("button", { name: "Rzadkie", exact: true });
      const weapon = panel.getByRole("group", { name: "Typ przedmiotu" }).getByRole("button", { name: "Broń", exact: true });
      await rare.tap();
      await weapon.tap();
      await panel.getByRole("combobox", { name: "Sortuj" }).selectOption("power-asc");
      await nav.getByRole("button", { name: /^Misje/ }).tap();
      await nav.getByRole("button", { name: "Sprzęt", exact: true }).tap();
      await page.waitForFunction(() => document.querySelector('input[type="search"]')?.value === "pioro klinga");
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator(".szczecin-scene").waitFor();
      await nav.getByRole("button", { name: "Sprzęt", exact: true }).tap();
      await page.waitForFunction(() => document.querySelector('input[type="search"]')?.value === "pioro klinga");
      assert.equal(await panel.getByRole("combobox", { name: "Sortuj" }).inputValue(), "power-asc");
      assert.equal(await rare.getAttribute("aria-pressed"), "true");
      assert.equal(await weapon.getAttribute("aria-pressed"), "true");
    }
    await panel.getByRole("group", { name: "Rzadkość przedmiotu" }).getByRole("button", { name: "Pospolite" }).tap();
    await panel.getByText("Brak pasujących przedmiotów.", { exact: true }).waitFor();
    await panel.getByRole("button", { name: "Wyczyść filtry" }).tap();
    assert.equal(await search.inputValue(), "");
    await search.fill("brakwynikow");
    await panel.getByText("Brak pasujących przedmiotów.", { exact: true }).waitFor();
    await panel.getByRole("button", { name: "Wyczyść wyszukiwanie" }).tap();
    assert.ok(await search.evaluate(el => document.activeElement === el));
    await item.getByRole("button", { name: "Rozwiń porównanie" }).tap();
    await panel.getByText("Statystyka", { exact: true }).waitFor();
    const comparison = panel.getByRole("region", { name: "Wynik porównania" });
    await comparison.getByText("Obecnie", { exact: true }).waitFor();
    await comparison.getByText("Po założeniu", { exact: true }).waitFor();
    const [before, after] = await comparison.locator("dd").allTextContents();
    assert.ok(Number(after) > Number(before));
    await comparison.getByText(`Wzrost o ${Number(after) - Number(before)}`, { exact: true }).waitFor();
    await assertFits(page, "item comparison");
    await item.getByRole("button", { name: "Załóż", exact: true }).tap();
    assert.ok(await attack.evaluate(button => button === document.activeElement));

    await page.setViewportSize({ width: 740, height: 400 });
    await assertFits(page, "landscape");
    if (zoneId === 1) {
      const position = await page.locator(".szczecin-scene picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "50% 59%");
    }
    if (zoneId === 6) {
      const position = await page.locator(".szczecin-scene picture img").evaluate(img => getComputedStyle(img).objectPosition);
      assert.equal(position, "50% 32%");
    }
    await attackOnce(page, attack);
    const fury = page.locator('button[data-skill="furia"]');
    const casts = (await readSave(page)).totals.skillCasts;
    await fury.tap();
    await fury.locator(".skill-sub").getByText(/^Trwa /).waitFor();
    assert.equal((await readSave(page)).totals.skillCasts, casts + 1);
    await page.setViewportSize({ width, height });
    await fury.locator(".skill-sub").getByText(/^Trwa /).waitFor();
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
