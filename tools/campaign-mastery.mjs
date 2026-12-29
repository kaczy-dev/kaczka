import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const root = process.env.KACZY_TEST_URL ?? "http://127.0.0.1:4219";
const browser = await chromium.launch({ executablePath: process.env.GRAPHICS_BROWSER_PATH, headless: true });

async function tap(locator) {
  await locator.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await locator.tap({ timeout: 8000 });
}

try {
  for (const [width, height] of [[390,844],[320,568],[844,390]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      if (localStorage.getItem("kaczygang.save.v1")) return;
      const weapon = { id:"forge-test", slot:"weapon", tier:"rare", baseStat:15, itemLevel:1, level:4, name:"Kotwica" };
      localStorage.setItem("kaczygang.save.v1", JSON.stringify({
        version:7, level:20, gold:100000, zoneId:6, mobIndex:9, mobHp:100000, mobMaxHp:100000,
        mastery:{wave:3,counter:2},
        stats:{strength:1, dexterity:0, vitality:0}, equipped:{ weapon }, lastSavedTs:Date.now(),
      }));
    });
    const button = name => page.getByRole("button", { name });
    await page.goto(root + "/?panel=stats", { waitUntil:"commit" });
    await button(/Rytmik/).waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const name of [/Kontrujący/, /Falownik/, /Rytmik/]) {
      await tap(button(name));
      assert.equal(await button(name).getAttribute("aria-pressed"), "true");
      if (name.test("Kontrujący")) await tap(button(/^Zapisz C$/));
      if (name.test("Falownik")) await tap(button(/^Zapisz A$/));
      if (name.test("Rytmik")) await tap(button(/^Zapisz B$/));
    }
    const table = page.getByRole("table", { name:"Porównanie A/B/C" });
    await table.waitFor();
    assert.deepEqual(await table.locator("tbody strong").allTextContents(), ["Korzystniej 1600","Korzystniej 32"]);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("kaczygang.save.v1")).campaignPath === "rhythm");
    await page.goto(root + "/", { waitUntil:"commit" });
    await tap(page.locator("summary").filter({hasText:"Kuźnia"}));
    await page.locator("#forge-item").selectOption("forge-test");
    await tap(button(/^Ulepsz za/).first());
    await tap(button(/Prąd ·/));
    await tap(button(/Rytm · combo/));
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("kaczygang.save.v1")).equipped.weapon.imprint === "tempo");
    const hit = page.locator(".home-combat .btn-attack");
    await hit.evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
    const b = await hit.boundingBox();
    for (let i=0; i<10; i++) await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("kaczygang.save.v1")).mastery?.rhythm === 10);
    await page.goto(root + "/?panel=stats", { waitUntil:"commit" });
    await page.getByText(/★ Metronom Niebuszewa/).waitFor();
    await page.getByText(/Trofeum zdobyte!/).waitFor();
    await table.waitFor();
    assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem("kaczygang.save.v1")).achievements.includes("campaign_trident")));
    await tap(button(/Falownik/));
    await page.getByText(/Po walce · Falownik/).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log(width, height, "paths + forge + mastery + reload + queue OK");
    await page.close();
  }
} finally {
  await browser.close();
}
