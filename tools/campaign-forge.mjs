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
    const helmet = width !== 320;
    const slot = helmet ? "helmet" : "weapon";
    const name = helmet ? "Czapka licytatora" : "Otwieracz bramkarza";
    await page.addInitScript(({slot,name}) => {
      if (localStorage.getItem("kaczygang.save.v1")) return;
      const item = {id:"forge",name,slot,tier:"rare",level:2,itemLevel:1,baseStat:5};
      localStorage.setItem("kaczygang.save.v1",JSON.stringify({
        version:7,level:20,gold:100000,zoneId:6,mobIndex:9,mobHp:100000,mobMaxHp:100000,
        campaignPath:"wave", mastery:{wave:3}, rusalkaReward:{wins:3,claimed:true},
        equipped:{[slot]:item,amulet:{...item,id:"legend",slot:"amulet",name:"Medalion Rusałki",level:5,imprint:"tempo"}},lastSavedTs:Date.now()
      }));
    },{slot,name});
    await page.goto(root+"/",{waitUntil:"commit"});
    const forge = page.locator("#campaign-forge");
    await tap(forge.locator("summary"));
    await forge.locator("select").selectOption("forge");
    await forge.getByText(/Łącznie do/).waitFor();
    await forge.getByText(/Do odblokowania/).waitFor();
    await tap(forge.locator("summary").filter({hasText:"Ulepsz od razu"}));
    await tap(forge.getByRole("button",{name:/^Potwierdź/}));
    await forge.getByText(/Cecha .*Założono/).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.waitForFunction(slot=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).equipped[slot].level===5,slot);
    await forge.locator("select").selectOption("legend");
    await tap(forge.locator("summary").filter({hasText:"Przekuj w legendę"}));
    await tap(forge.getByRole("button",{name:"Potwierdź przekucie"}));
    await forge.getByText(/Legendarny przedmiot/).waitFor();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).equipped.amulet.tier==="duck");
    await page.reload({waitUntil:"commit"});
    const skill = id => page.locator(".home-combat button[data-skill="+id+"]");
    const id = helmet ? "wir" : "furia";
    await skill("wir").getByText("Gotowe", {exact:true}).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await tap(skill(helmet ? "furia" : "wir"));
    assert.ok((await skill(id).getAttribute("aria-label")).includes(name));
    await skill(id).getByText(helmet ? "Gotowe −4 s" : "Gotowe −2 s").waitFor({timeout:4000});
    await tap(skill(id));
    assert.match(await skill("fala").getAttribute("aria-label"),/Falownik II \+15%/);
    await page.waitForFunction(id=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).skills[id].cdUntil>0,id);
    const rt = await page.evaluate(id=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).skills[id],id);
    assert.equal(rt.cdUntil-rt.activeUntil,helmet ? 48000 : 13000);
    assert.deepEqual(errors,[]);
    console.log(width,height,name,"+5, reload, chain OK");
    await page.close();
  }
} finally { await browser.close(); }
