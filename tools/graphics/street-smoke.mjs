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
    await street.getByRole("button", { name: "Sprawdź dzwonek" }).tap();
    await count(1).waitFor();
    await next();
    await heading(41).waitFor();
    await street.getByRole("button", { name: "Zobacz, co niesie przechodzień" }).tap();
    await count(2).waitFor();

    await page.reload({ waitUntil: "domcontentloaded" });
    await heading(41).waitFor();
    await count(2).waitFor();
    await street.getByRole("button", { name: "Powtórz scenkę" }).tap();
    const prop = street.locator(".street-walk-prop");
    await prop.waitFor();
    assert.equal(await prop.evaluate(el => getComputedStyle(el).animationName),
      reducedMotion === "reduce" ? "none" : "street-discovery");
    await count(2).waitFor();
    await next();
    await heading(39).waitFor();
    await street.getByRole("button", { name: "Sprawdź strzałę" }).tap();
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
} finally {
  await browser.close();
}
