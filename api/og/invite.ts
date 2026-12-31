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

// 카톡의 2:1 크롭에서도 제목과 두 이름표가 보이도록 여백을 둔다.
const WIDTH = 1200;
const HEIGHT = 630;
const CIRCLE = 336;
const BADGE = 194;
const RING_STROKE = 12;
const RING_RADIUS = BADGE / 2 - RING_STROKE / 2 - 12;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const SHADOW = "0 12px 32px rgba(130,74,60,0.08)";

function profile(side: "sender" | "receiver", nickname: string, ...children: ReactNode[]) {
  const receiver = side === "receiver";
  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", alignItems: "center", width: 390 } },
    h(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: CIRCLE,
          height: CIRCLE,
          borderRadius: CIRCLE / 2,
          background: "#FFFCF9",
          boxShadow: SHADOW,
        },
      },
      ...children,
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginTop: -54,
          borderRadius: 50,
          background: receiver ? "#DBE6FF" : "#FAD7D1",
          color: receiver ? "#263C65" : "#633636",
          minWidth: 188,
          padding: "6px 30px 9px",
          fontSize: Array.from(nickname).length > 5 ? 48 : 54,
          letterSpacing: -2,
          whiteSpace: "nowrap",
        },
      },
      nickname,
    ),
  );
}

function ring(color: string, props: Record<string, unknown>) {
  return h("circle", {
    cx: BADGE / 2,
    cy: BADGE / 2,
    r: RING_RADIUS,
    fill: "none",
    stroke: color,
    strokeWidth: RING_STROKE,
    ...props,
  });
}

// Vercel Node 함수에서 Web Response 를 반환하려면 default export 가 아니라
// named HTTP 메서드(GET)로 내보내야 한다. 이 시그니처의 request 는 웹 표준 Request.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const xmas = url.searchParams.get("theme") === "xmas";
  const accent = xmas ? "#BC3645" : "#0131FF";

  const code = takeResultCode(url.searchParams.get("code"));
  if (!code) return fallbackResponse(origin);

  const data = await fetchResult(code);
  if (!data) return fallbackResponse(origin);

  const { overview, participant } = data;
  const nickname = participant.nickname.trim();
  const name = Array.from(nickname);
  const sender = name.length > 6 ? name.slice(0, 5).join("") + "…" : nickname;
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
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Pretendard",
          fontWeight: 700,
          color: xmas ? "#FFFFFF" : "#10294A",
          paddingTop: xmas ? 32 : 0,
          ...(xmas
            ? { backgroundColor: "#06412B" }
            : {
                backgroundColor: "#FFF9EF",
                backgroundImage: "linear-gradient(155deg, #FAF3E9 0%, #FFF9F5 48%, #FCE3DF 100%)",
              }),
        },
      },
      xmas &&
        h("img", {
          src: `${origin}/og/invite-xmas-bg.jpg`,
          width: WIDTH,
          height: HEIGHT,
          style: { position: "absolute", left: 0, top: 0 },
        }),
      xmas &&
        h("img", {
          src: `${origin}/og/santa-rabbit.png`,
          width: 218,
          height: 219,
          style: { position: "absolute", right: 0, bottom: 24 },
        }),
      h(
        "div",
        {
          style: {
            fontSize: name.length > 4 ? 60 : 68,
            letterSpacing: -3,
            marginBottom: 26,
            whiteSpace: "nowrap",
          },
        },
        sender ? `${sender}님이 케미를 보고 싶어 해요` : "친구가 케미를 보고 싶어 해요",
      ),
      h(
        "div",
        { style: { display: "flex", alignItems: "center" } },
        profile(
          "sender",
          sender || "친구",
          h("img", {
            src: overview.image_url,
            width: 268,
            height: 268,
            style: { objectFit: "contain", marginBottom: 24 },
          }),
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              position: "relative",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: BADGE,
              height: BADGE,
              borderRadius: BADGE / 2,
              marginBottom: 48,
              background: "#FFFFFF",
              boxShadow: SHADOW,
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
            ring(accent, { strokeOpacity: 0.15 }),
            ring(accent, {
              strokeLinecap: "round",
              strokeDasharray: `${RING_LENGTH * 0.25} ${RING_LENGTH}`,
              transform: `rotate(-90 ${BADGE / 2} ${BADGE / 2})`,
            }),
          ),
          h(
            "div",
            { style: { display: "flex", fontSize: 36, lineHeight: 1, color: "#52647B" } },
            "케미",
          ),
          h(
            "div",
            {
              style: { display: "flex", marginTop: 4, fontSize: 70, lineHeight: 1, color: accent },
            },
            "??",
          ),
        ),
        profile(
          "receiver",
          "나",
          h("img", {
            src: `${origin}/og/bear.png`,
            width: 268,
            height: 268,
            style: { marginBottom: 24 },
          }),
          h(
            "div",
            {
              style: {
                position: "absolute",
                top: 80,
                fontSize: 122,
                lineHeight: 1,
                color: "#39527A",
              },
            },
            "?",
          ),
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
