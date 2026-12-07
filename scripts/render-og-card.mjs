// 공유 카드(OG 이미지)를 HTML 에서 2400x1200 으로 찍는다.
//
//   node scripts/render-og-card.mjs scripts/og-xmas-card.html public/og-main-xmas.jpg
//
// 카카오톡은 HTML 과 이미지를 따로 캐싱하므로, 카드를 고쳤으면 반드시 새 파일명으로
// 저장하고 index.html·middleware.ts 의 경로도 같이 올려야 한다.
import { chromium } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { resolve } from "node:path";

const run = promisify(execFile);
const [src, dest] = process.argv.slice(2);
if (!src || !dest) {
  console.error("usage: node scripts/render-og-card.mjs <card.html> <out.jpg>");
  process.exit(1);
}

const work = await mkdtemp(join(tmpdir(), "og-card-"));
const png = join(work, "card.png");

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1200, height: 600 },
  deviceScaleFactor: 2,
});
await page.goto("file://" + resolve(src));
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(700);
await page.screenshot({ path: png });
await browser.close();

// 기존 카드(og-main-v2.jpg)와 같은 수준으로 맞춘 품질.
await run("sips", [
  "-s",
  "format",
  "jpeg",
  "-s",
  "formatOptions",
  "80",
  png,
  "--out",
  resolve(dest),
]);
await rm(work, { recursive: true, force: true });
console.log("saved", dest);
