import { createElement as h, type ReactNode } from "react";

import { ImageResponse } from "@vercel/og";

// Vercel 빌더는 .tsx 서버리스 함수 번들에만 루트 package.json("type":"module")을
// 넣지 않는다(.ts 에는 넣는다). 그러면 ESM 으로 컴파일된 함수를 Node 가 CJS 로 읽어
// SyntaxError 로 죽는다. 그래서 이 파일은 .ts 로 두고 JSX 대신 createElement 를 쓴다.
export const config = { runtime: "nodejs" };

const CACHE_CONTROL = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";

// src/lib/resultCode.ts 와 동일한 규칙. api/ 는 Vercel이 함수별로 개별 컴파일하며
// 파일 간 상대 import가 있으면 그 컴파일이 깨지는 사례가 있어 필요한 코드를 인라인한다.
const RESULT_CODE_LENGTH = 8;
const RESULT_CODE_PATTERN = new RegExp(`^[A-Za-z0-9_-]{${RESULT_CODE_LENGTH}}$`);

function takeResultCode(value: string | null | undefined): string | null {
  const code = value?.slice(0, RESULT_CODE_LENGTH);
  return code && RESULT_CODE_PATTERN.test(code) ? code : null;
}

interface ResultData {
  participant: { nickname: string };
  overview: { image_url: string };
}

async function fetchResult(code: string): Promise<ResultData | null> {
  try {
    const res = await fetch(`https://api.pakit.kr/api/results/${code}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as ResultData;
  } catch {
    return null;
  }
}

function fallbackResponse(origin: string): Response {
  return Response.redirect(new URL("/og-main-v2.jpg", origin), 302);
}

async function fetchFont(origin: string, path: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

// 케미 페이지 상단(MatchupProfileCard + ChemiScoreBadge)을 키운 카드다. 링크를 누르면 보게 될
// 화면에서 점수와 상대만 비워 두고, 위에 멘트 한 줄을 얹는다. 치수는 앱의 px 값에 K 를 곱한 것.
// 카톡은 카드를 2:1 로 잘라 위아래 15px 이 사라지므로 중요한 요소는 그 안쪽에 둔다.
const WIDTH = 1200;
const HEIGHT = 630;
const K = 2.3;

const MAIN = "#0131FF";
const GRAY_06 = "#6B7684";

const CIRCLE = 134 * K;
const TOY = 108 * K;
const BADGE = 76 * K;
const BADGE_OVERLAP = 16 * K;
const CIRCLE_TOP = 196;
const COLUMN_DX = (CIRCLE + BADGE) / 2 - BADGE_OVERLAP;
const COLUMN_WIDTH = 400;

const RING_STROKE = 5 * K;
const RING_RADIUS = BADGE / 2 - RING_STROKE / 2 - 4 * K;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const NAME_FONT = 40;
const NAME_MAX_WIDTH = 340;

// 시즌 테마는 middleware 가 기간을 보고 theme 쿼리로 넘긴다. 이미지 URL 이 테마마다 달라야
// 카톡 캐시가 섞이지 않는다.
interface Theme {
  hook: [string, string];
  background: (origin: string) => ReactNode;
  hookColor: string;
  accent: string;
  hookShadow: string;
  pillBackground: string;
  pillColor: string;
  circleShadow: string;
  decor?: (origin: string) => ReactNode;
}

const THEMES = {
  default: {
    hook: ["우리,", "몇 점 나올까?"],
    background: () => fill("#F2F4F6"),
    hookColor: "#191F28",
    accent: "#FF3AB4",
    hookShadow: "none",
    pillBackground: "#FFFFFF",
    pillColor: "#191F28",
    circleShadow: "0 12px 40px rgba(0,0,0,0.09)",
  },
  xmas: {
    hook: ["산타도 궁금한", "우리 케미"],
    // 배경은 scripts/render-invite-xmas-bg.mjs 로 찍는다(가랜드·눈송이·눈밭).
    background: (origin) =>
      h("img", {
        src: `${origin}/og/invite-xmas-bg.jpg`,
        width: WIDTH,
        height: HEIGHT,
        style: { position: "absolute", left: 0, top: 0 },
      }),
    hookColor: "#FFFFFF",
    accent: "#FFC94D",
    hookShadow: "0 3px 12px rgba(0,0,0,0.25)",
    pillBackground: "#D5323B",
    pillColor: "#FFFFFF",
    circleShadow: "0 14px 40px rgba(0,0,0,0.28)",
    // 오른쪽 아래 눈밭에 앉은 산타 토끼. 왼쪽 블록은 프로필 원 뒤로 살짝 숨는다.
    decor: (origin) =>
      h("img", {
        src: `${origin}/og/santa-rabbit.png`,
        width: 330,
        height: 331,
        style: { position: "absolute", left: 893, top: 282 },
      }),
  },
} satisfies Record<string, Theme>;

type ThemeName = keyof typeof THEMES;

function themeFrom(value: string | null): Theme {
  return value && value in THEMES ? THEMES[value as ThemeName] : THEMES.default;
}

function fill(color: string) {
  return h("div", {
    style: {
      position: "absolute",
      left: 0,
      top: 0,
      width: WIDTH,
      height: HEIGHT,
      background: color,
      display: "flex",
    },
  });
}

// 앱 입력창은 6자까지지만 서버는 20자까지 받는다. 긴 이름은 글자를 줄여 한 줄에 맞춘다.
function nameFontSize(name: string): number {
  return Math.min(NAME_FONT, Math.floor(NAME_MAX_WIDTH / ([...name].length * 0.92)));
}

function profile(theme: Theme, centerX: number, name: string, ...children: ReactNode[]) {
  return h(
    "div",
    {
      style: {
        position: "absolute",
        left: centerX - COLUMN_WIDTH / 2,
        top: CIRCLE_TOP,
        width: COLUMN_WIDTH,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      },
    },
    h(
      "div",
      {
        style: {
          position: "relative",
          width: CIRCLE,
          height: CIRCLE,
          borderRadius: CIRCLE / 2,
          background: "#FFFFFF",
          boxShadow: theme.circleShadow,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
      },
      ...children,
    ),
    h(
      "div",
      {
        style: {
          marginTop: 12,
          height: 60,
          padding: "0 26px",
          borderRadius: 30,
          background: theme.pillBackground,
          color: theme.pillColor,
          display: "flex",
          alignItems: "center",
          fontSize: nameFontSize(name),
          letterSpacing: "-0.04em",
          whiteSpace: "nowrap",
        },
      },
      name,
    ),
  );
}

function ring(props: Record<string, unknown>) {
  return h("circle", {
    cx: BADGE / 2,
    cy: BADGE / 2,
    r: RING_RADIUS,
    fill: "none",
    stroke: MAIN,
    strokeWidth: RING_STROKE,
    ...props,
  });
}

// Vercel Node 함수에서 Web Response 를 반환하려면 default export 가 아니라
// named HTTP 메서드(GET)로 내보내야 한다. 이 시그니처의 request 는 웹 표준 Request.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const theme = themeFrom(url.searchParams.get("theme"));

  const code = takeResultCode(url.searchParams.get("code"));
  if (!code) return fallbackResponse(origin);

  const data = await fetchResult(code);
  if (!data) return fallbackResponse(origin);

  const { overview, participant } = data;
  const pretendard = await fetchFont(origin, "/og/fonts/pretendard-bold.woff");
  if (!pretendard) return fallbackResponse(origin);

  return new ImageResponse(
    h(
      "div",
      {
        style: {
          display: "flex",
          width: "100%",
          height: "100%",
          position: "relative",
          fontFamily: "Pretendard",
          fontWeight: 700,
        },
      },
      theme.background(origin),
      // 멘트
      h(
        "div",
        {
          style: {
            position: "absolute",
            left: 0,
            top: 78,
            width: WIDTH,
            height: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 80,
            letterSpacing: "-0.045em",
            color: theme.hookColor,
            textShadow: theme.hookShadow,
            whiteSpace: "nowrap",
          },
        },
        h("span", {}, theme.hook[0]),
        h("span", { style: { marginLeft: 20, color: theme.accent } }, theme.hook[1]),
      ),
      theme.decor?.(origin) ?? null,
      profile(
        theme,
        WIDTH / 2 - COLUMN_DX,
        `${participant.nickname}님`,
        h("img", {
          src: overview.image_url,
          width: TOY,
          height: TOY,
          style: { objectFit: "contain" },
        }),
      ),
      // 아직 모르는 상대: 곰돌이 실루엣 + 물음표
      profile(
        theme,
        WIDTH / 2 + COLUMN_DX,
        "나",
        h("img", { src: `${origin}/og/bear.png`, width: CIRCLE * 0.92, height: CIRCLE * 0.92 }),
        h(
          "div",
          {
            style: {
              position: "absolute",
              top: 0,
              left: 0,
              width: CIRCLE,
              height: CIRCLE,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 120,
              lineHeight: 1,
              color: MAIN,
            },
          },
          "?",
        ),
      ),
      // 점수 배지. 점수를 모르니 링은 1/4 만 채운다.
      h(
        "div",
        {
          style: {
            position: "absolute",
            left: (WIDTH - BADGE) / 2,
            top: CIRCLE_TOP + (CIRCLE - BADGE) / 2,
            width: BADGE,
            height: BADGE,
            borderRadius: BADGE / 2,
            background: "#FFFFFF",
            boxShadow: theme.circleShadow,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          },
        },
        h(
          "svg",
          {
            width: BADGE,
            height: BADGE,
            viewBox: `0 0 ${BADGE} ${BADGE}`,
            style: { position: "absolute", top: 0, left: 0 },
          },
          ring({ strokeOpacity: 0.15 }),
          ring({
            strokeLinecap: "round",
            strokeDasharray: `${RING_LENGTH * 0.25} ${RING_LENGTH}`,
            transform: `rotate(-90 ${BADGE / 2} ${BADGE / 2})`,
          }),
        ),
        h(
          "div",
          { style: { display: "flex", fontSize: 27, lineHeight: 1, color: GRAY_06 } },
          "케미",
        ),
        h(
          "div",
          { style: { display: "flex", marginTop: 4, fontSize: 66, lineHeight: 1, color: MAIN } },
          "??",
        ),
      ),
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      fonts: [{ name: "Pretendard", data: pretendard, weight: 700, style: "normal" }],
      headers: { "Cache-Control": CACHE_CONTROL },
    },
  );
}
