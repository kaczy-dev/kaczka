import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(process.env.GRAPHICS_PLAYWRIGHT_PACKAGE ?? import.meta.url);
const { chromium } = require("playwright-core");
const base = process.env.GRAPHICS_BASE_URL ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({ executablePath: process.env.GRAPHICS_BROWSER_PATH });

try {
  for (const [width, height, reducedMotion] of [[320, 568, "reduce"], [390, 844, "no-preference"]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, reducedMotion });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator(".szczecin-scene").waitFor();
    await page.getByRole("button", { name: /^Atlas stref/ }).tap();
    const atlas = page.getByRole("dialog", { name: "Atlas stref" });
    await atlas.getByText("Mapa ulicy Łuczniczej", { exact: true }).tap();
    await atlas.getByRole("link", { name: "Zagraj w spacer po Łuczniczej" }).tap();
    await page.waitForURL(/training.*walk=lucznicza/);

    const street = page.getByRole("region", { name: "Spacer po Łuczniczej" });
    const heading = address => street.getByRole("heading", { name: `Łucznicza ${address}`, exact: true });
    const count = total => street.getByText(`Odkrycia ${total}/3`, { exact: true });
    const next = () => street.getByRole("button", { name: "W prawo →" }).tap();
    await heading(43).waitFor();
    const pigeon = street.locator(".street-walk-pigeon");
    const patrol = reducedMotion === "reduce" ? "none" : "street-patrol, street-pigeon-step";
    assert.equal(await pigeon.evaluate(el => getComputedStyle(el).animationName), patrol);
    const doorbell = street.getByRole("button", { name: "Łucznicza 43 · Sprawdź dzwonek", exact: true });
    const doorbellBox = await doorbell.boundingBox();
    assert.ok(doorbellBox && doorbellBox.width >= 44 && doorbellBox.height >= 44);
    await doorbell.press("Enter");
    await count(1).waitFor();
    await next();
    await heading(41).waitFor();
    await street.getByRole("button", { name: "Łucznicza 41 · Zobacz, co niesie przechodzień", exact: true }).tap();
    await count(2).waitFor();
    if (reducedMotion !== "reduce") {
      assert.equal(await pigeon.evaluate(el => getComputedStyle(el).animationPlayState), "paused");
    }

    await page.reload({ waitUntil: "domcontentloaded" });
    await heading(41).waitFor();
    await count(2).waitFor();
    await street.getByRole("button", { name: "Powtórz scenkę", exact: true }).tap();
    const prop = street.locator(".street-walk-prop");
    await prop.waitFor();
    assert.equal(await prop.evaluate(el => getComputedStyle(el).animationName),
      reducedMotion === "reduce" ? "none" : "street-discovery");
    await count(2).waitFor();
    await next();
    await heading(39).waitFor();
    await street.getByRole("button", { name: "Sprawdź strzałę", exact: true }).tap();
    await count(3).waitFor();

    await street.getByRole("button", { name: "Stań do walki z Łucznikiem" }).tap();
    const attack = page.locator(".training-attack");
    await attack.waitFor();
    const hp = await page.locator(".enemy-hp-value").textContent();
    await attack.tap();
    await page.waitForFunction(before => document.querySelector(".enemy-hp-value")?.textContent !== before, hp);
    await page.getByRole("button", { name: "Wróć na Łuczniczą" }).tap();
    await heading(39).waitFor();
    await count(3).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log(`${width} × ${height}: Łucznicza 43, 41, 39, reload and duel OK`);
    await page.close();
  }
  for (const [route, from, label] of [
    ["/", "campaign", "Wróć do kampanii"],
    ["/battle", "arena", "Wróć na Arenę"],
    ["/training", "training", "Trening bossów"],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" });
    await page.addInitScript(() => {
      if (!localStorage.getItem("kaczygang.save.v1")) {
        localStorage.setItem("kaczygang.save.v1", JSON.stringify({
          version: 7, level: 12, zoneId: 2, mobIndex: 9, mobHp: 10000, mobMaxHp: 10000, lastSavedTs: Date.now(),
        }));
      }
    });
    await page.goto(base + route, { waitUntil: "domcontentloaded" });
    await page.locator(".szczecin-scene").waitFor();
    if (from === "training") await page.locator("#training-arena").selectOption("2");
    const shortcut = page.getByRole("link", { name: "Spacer po Łuczniczej", exact: true });
    await shortcut.waitFor();
    assert.ok((await shortcut.boundingBox()).height >= 44);
    await shortcut.tap();
    await page.waitForURL(url => url.searchParams.get("walk") === "lucznicza" && url.searchParams.get("from") === from);
    await page.getByRole("heading", { name: "Łucznicza 43", exact: true }).waitFor();
    await page.getByRole("link", { name: label, exact: true }).tap();
    await page.waitForURL(url => url.pathname === route &&
      (from === "training" ? url.searchParams.get("arena") === "lucznicza" : !url.search));
    if (from === "training") assert.equal(await page.locator("#training-arena").inputValue(), "2");
    else await page.locator('.szczecin-scene[data-landmark="lucznicza"]').waitFor();
    console.log(`${from}: direct walk entry and return OK`);
    await page.close();
  }
} finally {
  await browser.close();
}
