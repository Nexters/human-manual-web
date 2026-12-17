import { createElement as h } from "react";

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

interface CompatibilityPerson {
  nickname: string;
  image_url: string;
}

interface CompatibilityData {
  mine: CompatibilityPerson;
  friend: CompatibilityPerson;
  headline: string;
  synergy: { score: number };
}

async function fetchCompatibility(mine: string, friend: string): Promise<CompatibilityData | null> {
  try {
    const res = await fetch(
      `https://api.pakit.kr/api/compatibility?mine=${mine}&friend=${friend}`,
      {
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as CompatibilityData;
  } catch {
    return null;
  }
}

function fallbackResponse(origin: string): Response {
  return Response.redirect(new URL("/og-main-v2.jpg", origin), 302);
}

async function fetchFont(origin: string, path: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(new URL(path, origin), {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

// 일반 입력은 6자까지. 긴 기존 이름도 상대 이름을 가리지 않도록 제한한다.
function CharacterColumn(person: CompatibilityPerson) {
  const chars = Array.from(person.nickname.trim());
  const name = chars.length > 6 ? chars.slice(0, 5).join("") + "…" : chars.join("");
  return h(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: 440,
      },
    },
    h(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 330,
          height: 330,
          borderRadius: "50%",
          background: "#FFFCF9",
          boxShadow: "0 12px 32px rgba(130,74,60,0.08)",
        },
      },
      h("img", {
        src: person.image_url,
        width: 256,
        height: 256,
        style: { objectFit: "contain", marginBottom: 22 },
      }),
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginTop: -54,
          borderRadius: 48,
          background: "#FAD7D1",
          color: "#633636",
          fontSize: chars.length > 5 ? 48 : 54,
          letterSpacing: -1.5,
          minWidth: 200,
          padding: "5px 28px 8px",
          whiteSpace: "nowrap",
        },
      },
      name,
    ),
  );
}

// Vercel Node 함수에서 Web Response 를 반환하려면 default export 가 아니라
// named HTTP 메서드(GET)로 내보내야 한다. 이 시그니처의 request 는 웹 표준 Request.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;

  const mine = takeResultCode(url.searchParams.get("mine"));
  const friend = takeResultCode(url.searchParams.get("friend"));
  if (!mine || !friend) return fallbackResponse(origin);

  const data = await fetchCompatibility(mine, friend);
  if (!data) return fallbackResponse(origin);

  const score = data.synergy?.score;
  if (!Number.isInteger(score) || score < 0 || score > 100) return fallbackResponse(origin);

  if (url.searchParams.get("card") === "mission") {
    // 미션을 보낼 때 뽑힌 상대는 friend다. 질문과 점수는 카드에 노출하지 않는다.
    // 서버리스 함수는 독립 빌드하므로 chemiGacha/tiers.ts와 경계값을 테스트로 대조한다.
    const theme =
      score >= 88 ? "stars" : score >= 76 ? "bubbles" : score >= 64 ? "manual" : "capsule";
    return new ImageResponse(
      h(
        "div",
        { style: { display: "flex", width: 1200, height: 630 } },
        h("img", { src: `${origin}/og/mission-${theme}.jpg`, width: 1200, height: 630 }),
        h("img", {
          src: data.friend.image_url,
          width: 332,
          height: 332,
          style: { position: "absolute", left: 684, top: 88, objectFit: "contain" },
        }),
      ),
      { width: 1200, height: 630, headers: { "Cache-Control": CACHE_CONTROL } },
    );
  }

  const pretendard = await fetchFont(origin, "/og/fonts/pretendard-bold.woff");
  if (!pretendard) return fallbackResponse(origin);

  return new ImageResponse(
    h(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          fontFamily: "Pretendard",
          fontWeight: 700,
          color: "#10294A",
          backgroundColor: "#FFF9EF",
          backgroundImage: "linear-gradient(155deg, #FAF3E9 0%, #FFF9F5 48%, #FCE3DF 100%)",
        },
      },

      h(
        "div",
        {
          style: {
            display: "flex",
            fontSize: 82,
            letterSpacing: -4,
            marginBottom: 16,
            whiteSpace: "nowrap",
          },
        },
        data.headline,
      ),
      h(
        "div",
        { style: { display: "flex", alignItems: "center" } },
        CharacterColumn(data.mine),
        h(
          "div",
          {
            style: {
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: 164,
              marginBottom: 56,
            },
          },
          h(
            "span",
            { style: { fontSize: 76, lineHeight: 1, color: "#304965", marginBottom: 6 } },
            "×",
          ),
          h(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "baseline",
                fontSize: 96,
                letterSpacing: -4,
                lineHeight: 1,
                whiteSpace: "nowrap",
              },
            },
            String(score),
            h(
              "span",
              {
                style: {
                  fontSize: 58,
                  marginLeft: 5,
                  letterSpacing: -2,
                  transform: "translateY(-8px)",
                },
              },
              "점",
            ),
          ),
        ),
        CharacterColumn(data.friend),
      ),
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Pretendard", data: pretendard, weight: 700, style: "normal" }],
      headers: { "Cache-Control": CACHE_CONTROL },
    },
  );
}
