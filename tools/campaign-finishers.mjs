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
    const [path,slot,name,title] = width === 390 ? ["wave","armor","Płaszcz znad Rusałki","Przełom Odry"]
      : width === 320 ? ["rhythm","helmet","Kaszkiet spod 43","Bis Niebuszewa"]
      : ["counter","weapon","Hak Dźwigozaura","Hak portowy"];
    if (width === 320) await page.emulateMedia({reducedMotion:"reduce"});
    await page.addInitScript(({path,slot,name}) => {
      if (localStorage.getItem("kaczygang.save.v1")) return;
      localStorage.setItem("kaczygang.save.v1",JSON.stringify({
        version:7,campaignPath:path,mastery:{wave:3,rhythm:10,counter:2},level:20,totals:{bossKills:9},
        zoneId:6,mobIndex:9,mobHp:100000,mobMaxHp:100000,encounterCounters:1,
        stats:{strength:10,dexterity:0,vitality:1},lastSavedTs:Date.now(),
        equipped:{[slot]:{slot,id:slot,name,tier:"duck",level:5,itemLevel:1,baseStat:0}}
      }));
    },{path,slot,name});
    await page.goto(root+"/",{waitUntil:"commit"});
    const skill = id => page.locator(".home-combat button[data-skill="+id+"]");
    await skill("wir").getByText("Gotowe",{exact:true}).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await tap(skill("wir"));
    await tap(skill("furia"));
    const wave = skill("fala");
    assert.equal(await wave.getAttribute("data-ultimate"),path);
    const label = await wave.getAttribute("aria-label");
    assert.ok(label.includes(title));
    const damage = Number(label.match(/Teraz: (\d+)/)[1]);
    await tap(wave);
    const impact = page.locator(".campaign-finisher");
    await impact.waitFor({timeout:2000});
    assert.equal(await impact.textContent(),title);
    assert.equal(await impact.evaluate(el=>getComputedStyle(el).pointerEvents),"none");
    if (width===320) assert.equal(await impact.locator("i").first().evaluate(el=>el.getAnimations().length),0);
    await impact.waitFor({state:"hidden",timeout:4000});
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).skills?.fala?.finisher);
    const hp = await page.evaluate(()=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).mobHp);
    assert.equal(100000-hp,damage);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log(width,height,title,damage,"OK");
    await page.close();
  }
} finally { await browser.close(); }
