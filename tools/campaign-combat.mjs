import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const root = process.env.KACZY_TEST_URL ?? "http://127.0.0.1:4218";
const browser = await chromium.launch({ executablePath: process.env.GRAPHICS_BROWSER_PATH, headless: true });

async function campaign(width, height, reducedMotion, zoneId = 6) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: width < 1000, reducedMotion });
  const errors = [];
  const profile = process.argv.includes("--profile");
  if (!profile) await page.clock.install();
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => {
    Math.random = () => .99;
  });
  page.on("pageerror", e => console.error(e.message));
  await page.goto(root, { waitUntil: "commit", timeout: 90000 });
  const attack = page.getByRole("button", { name: /^atakuj$/i });
  const dodge = page.locator(".boss-dodge");
  await dodge.waitFor({ timeout: 65000 });
  await page.waitForFunction(({zoneId, kind, mobHp}) => {
    if (document.querySelector('.boss-reaction-cue[data-kind=' + kind + ']')) return true;
    localStorage.setItem("kaczygang.save.v1", JSON.stringify({
      version: 7, level: 20, zoneId, mobIndex: 9, mobHp, mobMaxHp: 100000, lastSavedTs: Date.now(),
    }));
    window.dispatchEvent(new Event('kaczygang:save-replaced'));
    return false;
  }, {zoneId, kind: {1:"ripple",2:"arrow",6:"hook"}[zoneId], mobHp: {1:60001,2:55001,6:70001}[zoneId]}, { polling: 300 });
  await page.waitForTimeout(1500);
  await page.screenshot({path: 'node_modules/combat-' + width + '.png'});
  console.log(width, await dodge.boundingBox());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (profile) {
    const metrics = await page.evaluate(async () => {
      const frames = [], taps = [];
      let prev = performance.now(), hit;
      const start = prev;
      const hp = document.querySelector(".hp-bar-boss");
      const observer = new MutationObserver(() => {
        if (hit !== undefined) {
          taps.push(performance.now() - hit);
          hit = undefined;
        }
      });
      observer.observe(hp, { attributes: true, attributeFilter: ["style"] });
      while (performance.now() - start < 30000) {
        const now = await new Promise(resolve => requestAnimationFrame(resolve));
        if (now > prev) frames.push(now - prev);
        prev = now;
        if (now - start > (taps.length + 1) * 500 && hit === undefined) {
          hit = performance.now();
          document.querySelector(".btn-attack").click();
        }
      }
      observer.disconnect();
      const p95 = values => values.sort((a,b) => a-b)[Math.ceil(values.length * .95)-1];
      return { frames: frames.length, frameP95: p95(frames), attacks: taps.length, clickToHpP95: p95(taps) };
    });
    console.log(metrics);
  } else {
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 5000));
    const cdp = await page.context().newCDPSession(page);
    const box = await attack.boundingBox();
    const before = await page.locator(".hp-bar-boss").getAttribute("style");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{
      x: Math.round(box.x + box.width/2), y: Math.round(box.y + box.height/2),
    }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    assert.equal(await page.locator(".hp-bar-boss").getAttribute("style"), before);
    await attack.tap();
    await page.locator('.boss-dodge[data-ready=true]').waitFor({timeout:2000});
    const side = await dodge.getAttribute('data-dodge-target');
    console.log("warning",side);
    await page.screenshot({path: 'node_modules/warning-' + width + '.png'});
    await page.clock.fastForward(width === 390 ? 750 : 250);
    if (side && width === 390) {
      const box = await dodge.boundingBox();
      const x = Math.round(box.x + box.width/2), y = Math.round(box.y + box.height/2);
      for (const [type,touchPoints] of [['touchStart',[{x,y}]], ['touchMove',[{x:x+(side==='left'?-36:36),y}]], ['touchEnd',[]]]) {
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      }
    } else if (width > 1000) await page.keyboard.press('d');
    else await dodge.tap({timeout:1000});
    await page.clock.fastForward(200);
    await page.locator('.boss-reaction-cue[data-phase=counter]').waitFor({timeout:4000});
    const cueText = await page.locator('.boss-reaction-cue').innerText();
    console.log(cueText);
    assert.match(cueText, width === 390 ? /\+(45|70)%/ : /\+(35|60)%/);
    const camera = page.locator('.home-combat .szczecin-scene picture').last();
    if (width === 390) {
      assert.equal(await camera.evaluate(el => getComputedStyle(el).animationName), "campaign-focus");
      assert.deepEqual(await page.locator('.home-combat .btn-attack').boundingBox(), box);
    }
    if (reducedMotion === "reduce") assert.doesNotMatch(await camera.evaluate(el => getComputedStyle(el).animationName), /campaign-focus/);
    await page.screenshot({path: 'node_modules/counter-' + width + '-' + zoneId + '.png'});
    await page.getByRole("button", { name: /^kontra$/i }).tap({ timeout: 2000 });
    await attack.waitFor();
    if (width === 390) {
      await page.clock.fastForward(50);
      assert.equal(await camera.evaluate(el => getComputedStyle(el).animationName), "campaign-recoil");
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await campaign(390, 844, "no-preference");
  if (!process.argv.includes("--profile")) {
    await campaign(390, 844, "no-preference", 1);
    await campaign(390, 844, "no-preference", 2);
    await campaign(320, 568, "reduce");
    await campaign(844, 390, "no-preference");
    await campaign(1366, 768, "reduce");
  }
} finally {
  await browser.close();
}
