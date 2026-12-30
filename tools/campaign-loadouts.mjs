import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const root = process.env.KACZY_TEST_URL ?? "http://127.0.0.1:4218";
const browser = await chromium.launch({ executablePath: process.env.GRAPHICS_BROWSER_PATH, headless: true });
async function tapCard(button) {
  await button.evaluate(element => element.scrollIntoView({block:"center",behavior:"instant"}));
  await button.page().waitForTimeout(600);
  await button.tap();
}
try {
  for (const [width, height] of [[390,844],[320,568],[844,390]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(root + "/?panel=stats", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Konfiguracje postaci" }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1800);
    for (const bank of ["A","B"]) {
      const save = page.getByRole("button", { name: "Zapisz " + bank, exact: true });
      await tapCard(save);
      await page.getByText("Zapisano konfigurację " + bank, { exact: true }).waitFor();
    }
    await page.waitForFunction(() => {
      const saved = JSON.parse(localStorage.getItem("kaczygang.save.v1"))?.loadouts;
      return saved?.A && saved?.B;
    });
    await page.reload({waitUntil:"commit"});
    for (const bank of ["A","B"]) {
      const card = page.getByRole("region", {name: "Konfiguracja " + bank});
      await card.getByRole("button", {name:"Nadpisz"}).waitFor();
      await tapCard(card.getByRole("button", {name:"Zastosuj"}));
      await page.getByText("Wybrano konfigurację " + bank).waitFor();
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({path:"node_modules/loadouts-"+width+".png"});
    assert.deepEqual(errors,[]);
    console.log("A/B", width, height, "save, reload, apply OK");
    await page.close();
  }
} finally {
  await browser.close();
}
