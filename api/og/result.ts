import { createElement as h } from "react";

import { ImageResponse } from "@vercel/og";

// Vercel 빌더는 .tsx 서버리스 함수 번들에만 루트 package.json("type":"module")을
// 넣지 않는다(.ts 에는 넣는다). 그러면 ESM 으로 컴파일된 함수를 Node 가 CJS 로 읽어
// SyntaxError 로 죽는다. 그래서 이 파일은 .ts 로 두고 JSX 대신 createElement 를 쓴다.
export const config = { runtime: "nodejs" };

// 같은 코드는 결과가 바뀌지 않으므로 길게 캐시한다.
const CACHE_CONTROL = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";

// src/lib/resultCode.ts 와 동일한 규칙(OpenAPI AssessmentSubmissionOutput.result_code 제약:
// URL-safe 8자). 공유 문구가 뒤에 붙어 넘어오는 경우가 있어 앞 8자만 본다.
// api/ 는 Vercel이 함수별로 개별 컴파일하며, 파일 간 상대 import가 있으면 그 컴파일이
// 깨지는 사례가 있어 각 함수 파일에 필요한 코드를 전부 인라인한다.
const RESULT_CODE_LENGTH = 8;
const RESULT_CODE_PATTERN = new RegExp(`^[A-Za-z0-9_-]{${RESULT_CODE_LENGTH}}$`);

function takeResultCode(value: string | null | undefined): string | null {
  const code = value?.slice(0, RESULT_CODE_LENGTH);
  return code && RESULT_CODE_PATTERN.test(code) ? code : null;
}

interface KitItem {
  name: string;
  image_url: string;
}

interface ResultData {
  overview: { noun: string; image_url: string };
  unboxing_kit: { packaging: KitItem; opening_tool: KitItem };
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
    const res = await fetch(new URL(path, origin), {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

// 도구 이름의 마지막 음절에 받침이 없거나 ㄹ 받침이면 '로'를 붙인다.
function toolPhrase(name: string) {
  const final = (name.charCodeAt(name.length - 1) - 0xac00) % 28;
  return name + (final === 0 || final === 8 ? "로" : "으로");
}

function item(src: string, center: number, size: number, bottom: number) {
  return h(
    "div",
    {
      style: {
        position: "absolute",
        display: "flex",
        alignItems: "center",
        flexDirection: "column",
        width: size,
        height: size,
        left: center - size / 2,
        top: bottom - size,
      },
    },
    h("div", {
      style: {
        position: "absolute",
        bottom: -2,
        width: size * 0.76,
        height: 16,
        borderRadius: "50%",
        background: "rgba(62,51,95,0.12)",
        boxShadow: "0 0 22px 10px rgba(62,51,95,0.12)",
      },
    }),
    h("img", {
      src,
      width: size,
      height: size,
      style: { objectFit: "contain" },
    }),
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;

  const code = takeResultCode(url.searchParams.get("code"));
  if (!code) return fallbackResponse(origin);

  const data = await fetchResult(code);
  if (!data) return fallbackResponse(origin);

  const { overview, unboxing_kit: kit } = data;
  if (!kit?.packaging?.image_url || !kit.opening_tool?.image_url) return fallbackResponse(origin);
  const { packaging, opening_tool: tool } = kit;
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
          width: "100%",
          height: "100%",
          fontFamily: "Pretendard",
          fontWeight: 700,
          color: "#142847",
          backgroundColor: "#FFF9EF",
          backgroundImage: "linear-gradient(165deg, #F6EFE4 0%, #FFFCF5 47%, #F3E8D8 100%)",
          whiteSpace: "nowrap",
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            marginTop: 40,
            fontSize: 62,
            letterSpacing: -2.8,
            color: "#3C5371",
          },
        },
        packaging.name + "에 포장돼",
      ),
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            fontSize: 76,
            letterSpacing: -3.5,
          },
        },
        toolPhrase(tool.name) + " 언박싱된",
        h(
          "div",
          { style: { display: "flex", marginLeft: 20, fontSize: 88 } },
          h("div", {
            style: {
              position: "absolute",
              left: -4,
              right: -4,
              bottom: 8,
              height: 30,
              borderRadius: 8,
              background: "#FF96D1",
            },
          }),
          h("span", null, overview.noun),
        ),
      ),
      item(packaging.image_url, 236, 300, 544),
      item(tool.image_url, 964, 316, 544),
      item(overview.image_url, 600, 370, 590),
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Pretendard", data: pretendard, weight: 700, style: "normal" }],
      headers: { "Cache-Control": CACHE_CONTROL },
    },
  );
}
