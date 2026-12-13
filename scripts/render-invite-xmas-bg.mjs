// 친구 초대 썸네일(api/og/invite.ts)의 크리스마스 배경을 1200x630 PNG 로 찍는다.
// 랜딩 장식(src/components/season/XmasDecor.tsx)과 같은 작도법·팔레트를 카드 크기에 맞게 키웠다.
//
//   node scripts/render-invite-xmas-bg.mjs /tmp/bg.png
//   sips -s format jpeg -s formatOptions 88 /tmp/bg.png --out public/og/invite-xmas-bg.jpg
//
// 카카오톡은 이미지를 URL 단위로 캐싱한다. 배경을 바꿨으면 middleware.ts 의 초대 이미지
// 주소에 붙는 v 도 올릴 것.
import { writeFileSync } from "node:fs";
import { createElement as h } from "react";
import { ImageResponse } from "@vercel/og";

const out = process.argv[2];
if (!out) {
  console.error("usage: node scripts/render-invite-xmas-bg.mjs <out.png>");
  process.exit(1);
}

const W = 1200;
const H = 630;
const GOLD = "#ffc94d";
const BERRY = "#e0243c";
const BERRY_DARK = "#a7152a";
const NEEDLE = ["#1e7a4b", "#2c9460", "#3fae74", "#57c78c"];

/** 다시 찍어도 같은 그림이 나오도록 고정 시드 난수를 쓴다. */
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// 가랜드: 처지는 줄기 세 칸에 솔잎을 사방으로 뻗고, 전구와 열매를 번갈아 건다.
const random = seeded(1225);
const SWAGS = 3;
const SAG = 34;
const TOP = 4;
const SAMPLES = 330;
const period = W / SWAGS;
const stem = Array.from({ length: SAMPLES + 1 }, (_, index) => {
  const x = (W * index) / SAMPLES;
  return { x, y: TOP + SAG * Math.sin((Math.PI * (x % period)) / period) };
});

const garland = [];
for (const { x, y } of stem) {
  for (let leaf = 0; leaf < 3; leaf++) {
    const angle = random() * Math.PI * 2;
    const length = 10 + random() * 15;
    garland.push(
      h("line", {
        x1: x,
        y1: y,
        x2: x + length * Math.cos(angle),
        y2: y + length * Math.sin(angle),
        stroke: NEEDLE[Math.floor(random() * NEEDLE.length)],
        strokeWidth: 1.8 + random() * 1.4,
        strokeLinecap: "round",
      }),
    );
  }
}
stem.forEach(({ x, y }, index) => {
  if (index % 15 !== 0) return;
  if ((index / 15) % 3 === 2) {
    garland.push(
      h("circle", { cx: x, cy: y + 8, r: 5.5, fill: BERRY }),
      h("circle", { cx: x + 11, cy: y + 3, r: 4.5, fill: BERRY_DARK }),
    );
    return;
  }
  garland.push(
    h("line", {
      x1: x,
      y1: y,
      x2: x,
      y2: y + 11,
      stroke: "#eafff4",
      strokeOpacity: 0.4,
      strokeWidth: 1.6,
    }),
    h("circle", { cx: x, cy: y + 18, r: 11, fill: GOLD, fillOpacity: 0.25 }),
    h("circle", { cx: x, cy: y + 18, r: 6.6, fill: GOLD }),
  );
});

// 줄기가 묶이는 자리마다 리본.
const bow = (x) =>
  h(
    "g",
    { transform: `translate(${x - 45} 0) scale(0.9)` },
    h("path", { d: "M46 32C46 32 28 7 15 13 2 19 8 41 27 41 36 41 46 32 46 32Z", fill: BERRY }),
    h("path", { d: "M54 32C54 32 72 7 85 13 98 19 92 41 73 41 64 41 54 32 54 32Z", fill: BERRY }),
    h("path", { d: "M44 38 29 72 45 63Z", fill: BERRY_DARK }),
    h("path", { d: "M56 38 71 72 55 63Z", fill: BERRY_DARK }),
    h("ellipse", { cx: 50, cy: 34, rx: 10, ry: 9, fill: BERRY_DARK }),
  );
for (let swag = 1; swag < SWAGS; swag++) garland.push(bow(period * swag));

// 육각 눈송이. 흰 동그라미는 눈이 아니라 보케로 읽힌다. 제목·프로필·토끼 자리는 비운다.
const FLAKE = [
  "M12 1.5V22.5M3.1 6.75 20.9 17.25M3.1 17.25 20.9 6.75",
  "M12 4.8 9.2 3M12 4.8 14.8 3M12 19.2 9.2 21M12 19.2 14.8 21",
  "M5.9 8.4 5.6 5.1M5.9 8.4 2.9 9.7M18.1 15.6 18.4 18.9M18.1 15.6 21.1 14.3",
  "M5.9 15.6 2.9 14.3M5.9 15.6 5.6 18.9M18.1 8.4 21.1 9.7M18.1 8.4 18.4 5.1",
];
const FLAKES = [
  [40, 120, 30],
  [150, 200, 20],
  [70, 300, 36],
  [30, 420, 22],
  [170, 380, 18],
  [120, 470, 26],
  [1120, 110, 34],
  [1040, 190, 20],
  [1150, 290, 24],
  [1150, 250, 16],
];
const flakes = FLAKES.map(([x, y, size], index) =>
  h(
    "g",
    {
      transform: `translate(${x} ${y}) scale(${size / 24})`,
      stroke: "#fff",
      strokeOpacity: 0.6 + ((index * 37) % 40) / 100,
      strokeWidth: (24 / size) * 1.6,
      strokeLinecap: "round",
      fill: "none",
    },
    ...FLAKE.map((d) => h("path", { d })),
  ),
);

const image = new ImageResponse(
  h(
    "div",
    {
      style: {
        display: "flex",
        width: W,
        height: H,
        position: "relative",
        background: "linear-gradient(180deg,#06351f 0%,#0c5234 42%,#1e7a4b 100%)",
      },
    },
    // 프로필 뒤를 살짝 밝힌다. 짙은 초록 위에서 흰 원이 붕 떠 보이지 않게.
    h("div", {
      style: {
        position: "absolute",
        left: 300,
        top: 170,
        width: 600,
        height: 440,
        display: "flex",
        background:
          "radial-gradient(ellipse at center, rgba(87,199,140,0.35) 0%, rgba(87,199,140,0) 70%)",
      },
    }),
    h(
      "svg",
      {
        width: W,
        height: H,
        viewBox: `0 0 ${W} ${H}`,
        style: { position: "absolute", left: 0, top: 0 },
      },
      // 쌓인 눈
      h("path", {
        d: "M0 530C190 488 380 548 600 524 820 500 1010 540 1200 506V630H0Z",
        fill: "#d7e6dc",
      }),
      h("path", {
        d: "M0 552C176 512 362 572 566 552 802 530 1006 568 1200 534V630H0Z",
        fill: "#fff",
      }),
      ...garland,
      ...flakes,
    ),
  ),
  { width: W, height: H },
);
writeFileSync(out, Buffer.from(await image.arrayBuffer()));
