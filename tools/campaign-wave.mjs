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
      const names = {weapon:"Klucz spod 43", helmet:"Kaszkiet spod 43", armor:"Płaszcz znad Rusałki", amulet:"Medalion Rusałki"};
      const equipped = Object.fromEntries(Object.entries(names).map(([slot,name]) =>
        [slot,{id:slot,slot,name,tier:"rare",level:5,itemLevel:1,baseStat:0}]));
      Object.assign(equipped.weapon,{level:7,tier:"duck"});
      localStorage.setItem("kaczygang.save.v1",JSON.stringify({
        version:7,campaignPath:"wave",mastery:{wave:3},level:20,totals:{bossKills:9},zoneId:6,mobIndex:9,mobHp:100000,mobMaxHp:100000,
        stats:{strength:10,dexterity:0,vitality:1},equipped,lastSavedTs:Date.now()
      }));
    });
    await page.goto(root+"/?panel=stats",{waitUntil:"commit"});
    const style = page.locator("label").filter({hasText:"Pod prąd"});
    await style.waitFor();
    await page.getByText("✓ Sztorm na Odrze",{exact:true}).waitFor();
    await tap(page.getByRole("button",{name:/Powrotna fala/}));
    await tap(page.getByRole("button",{name:/Grzywa Odry/}));
    await tap(style);
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).waveStyle==="vortex");
    await page.goto(root+"/",{waitUntil:"commit"});
    const forge = page.locator("#campaign-forge");
    await tap(forge.locator("summary"));
    await forge.locator("select").selectOption("weapon");
    await tap(forge.getByRole("button",{name:/Szmaragd · Wir/}));
    await tap(forge.getByRole("button",{name:/Bursztyn · Furia/}));
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).equipped.weapon.gem==="amber");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.reload({waitUntil:"commit"});
    const skill = id => page.locator(".home-combat button[data-skill="+id+"]");
    await skill("wir").getByText("Gotowe",{exact:true}).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const furyFirst = width === 320;
    const second = skill(furyFirst ? "wir" : "furia");
    await tap(skill(furyFirst ? "furia" : "wir"));
    await second.getByText(furyFirst ? "Furia +1 s" : "Wir +1 s",{exact:true}).waitFor({timeout:3500});
    await tap(second);
    await skill("fala").getByText("Sztorm!",{exact:true}).waitFor({timeout:3500});
    const label = await skill("fala").getAttribute("aria-label");
    console.log(width,label);
    for(const text of ["Sztorm na Odrze · Wir −5 s","Grzywa Odry +5%","Bursztyn · Furia +1 s","Falownik +10%","Klucz +5%","Medalion −1 s","Pod prąd +15%","Rusałka −3 s","Furia +1 s"]) assert.ok(label.includes(text));
    const damage = Number(label.match(/Teraz: (\d+)/)[1]);
    await tap(skill("fala"));
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).skills?.fala?.cdUntil>0);
    const save = await page.evaluate(()=>JSON.parse(localStorage.getItem("kaczygang.save.v1")));
    assert.equal(100000-save.mobHp,damage);
    assert.equal(save.skills.furia.cdUntil-save.skills.furia.activeUntil,furyFirst ? 12000 : 13000);
    assert.equal(save.skills.wir.cdUntil-save.skills.wir.activeUntil,furyFirst ? 47000 : 46000);
    await page.evaluate(()=>{
      const key="kaczygang.save.v1";
      const save=JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key,JSON.stringify({...save,zoneId:1,mobHp:800,mobMaxHp:1000,skills:{}}));
      window.dispatchEvent(new Event("kaczygang:save-replaced"));
    });
    await skill("fala").getByText("→ 64% HP").waitFor({timeout:6000});
    assert.match(await skill("fala").getAttribute("aria-label"),/Po trafieniu zostanie 640 HP/);
    await tap(skill("fala"));
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kaczygang.save.v1")).mobHp===640);
    await page.evaluate(()=>{
      const key="kaczygang.save.v1";
      const save=JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key,JSON.stringify({...save,mobHp:150,mobMaxHp:200,skills:{}}));
      window.dispatchEvent(new Event("kaczygang:save-replaced"));
    });
    await skill("fala").getByText("Dobij!").waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(width,height,"OK");
  }
} finally { await browser.close(); }
