import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const root = process.env.KACZY_TEST_URL ?? "http://127.0.0.1:4219";
const browser = await chromium.launch({ executablePath: process.env.GRAPHICS_BROWSER_PATH });
async function tap(el) {
  await el.evaluate(node => node.scrollIntoView({block:"center", behavior:"instant"}));
  await el.tap({timeout:8000});
}
try {
  for (const [width, height] of [[390,844],[320,568],[844,390]]) {
    const page = await browser.newPage({ viewport:{width,height}, hasTouch:true, isMobile:true });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => {
      if (localStorage.getItem("kaczygang.save.v1")) return;
      localStorage.setItem("kaczygang.save.v1", JSON.stringify({
        version:7, level:12, zoneId:0, mobIndex:0, mobHp:10000, mobMaxHp:10000,
        portReward:{wins:3,claimed:false}, cityStamps:["lasztownia"],
        inventory:[{id:"test",name:"Kotwica",slot:"weapon",tier:"rare",level:5,baseStat:10,itemLevel:1}],
        lastSavedTs:Date.now(),
      }));
    });
    const stats = async () => {
      await page.goto(root + "/?panel=stats", {waitUntil:"commit"});
      await page.locator(".campaign-hero").waitFor();
      await page.getByRole("heading",{name:"Postać · poziom 12"}).waitFor();
      await page.evaluate(() => document.fonts.ready);
    };
    const button = name => page.getByRole("button",{name});
    const journal = page.locator("summary").filter({hasText:"Dziennik dzielnic"});
    const select = page.getByLabel("Miejsce w dzienniku");
    await stats();
    await tap(button(/^Talenty/));
    await page.locator("#campaign-talents:focus").waitFor({timeout:5000});
    await tap(button(/^Kuźnia$/));
    await page.locator("#forge-item").selectOption("test");
    await page.locator("#forge-item").blur();
    await page.keyboard.press("4");
    await tap(button(/^Kuźnia$/));
    assert.equal(await page.locator("#forge-item").inputValue(), "test");
    await stats();
    await tap(journal);
    assert.equal(await select.locator("option").count(), 10);
    await select.selectOption("4");
    assert.ok(await button(/Dostęp od poziomu 35/).isDisabled());
    await select.selectOption("9");
    await page.getByText(/Trasa dodatkowa/).waitFor();
    await select.selectOption("6");
    await page.getByText(/Pieczątka zdobyta/).waitFor();
    await tap(button(/Odbierz część zestawu/));
    await page.locator("#portReward").waitFor();
    await stats();
    await tap(journal);
    await select.selectOption("2");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await tap(button(/Walcz w tej dzielnicy/));
    await page.locator('[data-city-arena="lucznicza"]').waitFor();
    assert.deepEqual(errors, []);
    console.log(width,height,"journal, locked zone, stamp, reward, travel, talents and forge OK");
    await page.close();
  }
} finally { await browser.close(); }
