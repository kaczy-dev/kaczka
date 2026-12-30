import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(process.env.GRAPHICS_PLAYWRIGHT_PACKAGE ?? import.meta.url);
const { chromium } = require("playwright-core");
const base = process.env.GRAPHICS_BASE_URL ?? "http://127.0.0.1:4173";
const browser = await chromium.launch({ executablePath: process.env.GRAPHICS_BROWSER_PATH });

try {
  for (const [route, width, height] of [["/", 740, 400], ["/battle", 740, 400], ["/training?walk=lucznicza", 740, 400], ["/", 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
    await page.goto(base + route, { waitUntil: "domcontentloaded" });
    await page.locator(".szczecin-scene").waitFor();
    // Emulate device insets without relying on the operating system of the runner.
    await page.addStyleTag({ content: ":root { --mobile-safe-left: 32px; --mobile-safe-right: 20px; --mobile-safe-bottom: 22px; }" });
    const report = await page.evaluate(() => {
      const main = getComputedStyle(document.querySelector("main"));
      const nav = document.querySelector(".mobile-bottom-nav");
      const actions = nav ? Array.from(nav.querySelectorAll("button"), button => button.getBoundingClientRect()) : null;
      return {
        left: parseFloat(main.paddingLeft),
        right: parseFloat(main.paddingRight),
        barHeight: nav?.getBoundingClientRect().height,
        navSafe: actions?.every(rect => rect.left >= 32 && rect.right <= innerWidth - 20 && rect.bottom <= innerHeight - 22),
        scrollPadding: parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockEnd),
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    assert.ok(report.left > 32 && report.right > 20);
    if (route === "/") {
      assert.equal(report.barHeight, 80);
      assert.ok(report.navSafe);
      assert.equal(report.scrollPadding, 86);
    }
    assert.equal(report.overflow, false);
    console.log(`${route} · ${width} × ${height}: safe areas OK`);
    await page.close();
  }
} finally {
  await browser.close();
}
