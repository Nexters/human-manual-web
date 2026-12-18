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

async function missionQuestion(origin: string, id: string | null): Promise<string | null> {
  if (!id || !/^\d{2,3}$/.test(id)) return null;
  try {
    const res = await fetch(new URL("/og/missions.json", origin), {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const question = (await res.json())[id];
    return typeof question === "string" ? question : null;
  } catch {
    return null;
  }
}

// 질문은 와구리로 그린다. 폭 계수는 와구리의 실제 글자 폭(한글 0.94em, 자간 -0.03em)보다
// 조금 넉넉하게 잡아, 어절 단위로 나눈 줄이 말풍선 밖으로 나가지 않게 한다.
function questionLines(text: string) {
  const width = (line: string) =>
    Array.from(line).reduce(
      (n, c) => n + (c === " " ? 0.26 : c.charCodeAt(0) < 128 ? 0.68 : 0.93),
      0,
    );
  for (const size of [104, 96, 88, 80, 74, 68, 62, 58, 54, 50]) {
    const lines = [""];
    for (const word of text.split(" ")) {
      const i = lines.length - 1;
      const next = (lines[i] + " " + word).trim();
      if (lines[i] && width(next) * size > 990) lines.push(word);
      else lines[i] = next;
    }
    if (lines.length * size * 1.24 > 316 || lines.some((line) => width(line) * size > 990))
      continue;
    // 마지막 줄에 한두 어절만 남지 않게 윗줄에서 당겨 온다.
    for (let i = lines.length - 1; i > 0; i--) {
      const words = lines[i - 1].split(" ");
      while (words.length > 1) {
        const next = words.at(-1) + " " + lines[i];
        if (width(next) > width(words.slice(0, -1).join(" "))) break;
        lines[i] = next;
        words.pop();
        lines[i - 1] = words.join(" ");
      }
    }
    return { size, lines };
  }
  return { size: 46, lines: [text] };
}

// 점수 구간 순서는 chemiGacha/tiers.ts 의 zone 과 같다. 등급은 배경색(뽑기통 칸 색 계열)만으로
// 알리고, theme 은 질문이나 글꼴을 못 불러왔을 때 쓰는 예비 그림 이름이다.
const tiers = [
  { from: "#FFDCE8", to: "#F9B4CC", theme: "stars" },
  { from: "#DCE9FF", to: "#A9C8F7", theme: "bubbles" },
  { from: "#D5F3EB", to: "#9BDACB", theme: "manual" },
  { from: "#E7DFFF", to: "#C2B1F3", theme: "capsule" },
];

function namePill(person: CompatibilityPerson, background: string, color: string) {
  return h(
    "div",
    {
      style: {
        display: "flex",
        padding: "6px 26px 10px",
        borderRadius: 48,
        backgroundColor: background,
        color,
        fontSize: 46,
        letterSpacing: -1.5,
      },
    },
    Array.from(person.nickname.trim()).slice(0, 6).join(""),
  );
}

// 묻는 사람의 장난감이 말풍선으로 질문하는 카드. 그림에는 질문과 두 사람 이름만 두고,
// 점수는 미들웨어가 카드 아래 설명 줄에 적는다.
function missionCard(
  data: CompatibilityData,
  question: string,
  fonts: { pretendard: ArrayBuffer; waguri: ArrayBuffer | null },
  tier: (typeof tiers)[number],
) {
  const { size, lines } = questionLines(question);
  const ink = "#142847";
  return new ImageResponse(
    h(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "column",
          width: 1200,
          height: 630,
          padding: "36px 46px 0",
          backgroundImage: `linear-gradient(165deg, ${tier.from}, ${tier.to})`,
          fontFamily: "Pretendard",
          fontWeight: 700,
          color: ink,
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            height: 400,
            padding: "0 58px",
            borderRadius: 60,
            backgroundColor: "white",
            boxShadow: "0 14px 36px rgba(62,51,95,0.14)",
          },
        },
        ...lines.map((line) =>
          h(
            "div",
            {
              style: {
                fontFamily: fonts.waguri ? "Waguri" : "Pretendard",
                fontSize: size,
                lineHeight: 1.24,
                letterSpacing: -size * 0.03,
                whiteSpace: "nowrap",
              },
            },
            line,
          ),
        ),
      ),
      h("div", {
        style: {
          position: "absolute",
          left: 150,
          top: 404,
          width: 60,
          height: 60,
          backgroundColor: "white",
          transform: "rotate(45deg)",
          borderRadius: 10,
        },
      }),
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 194,
          },
        },
        h(
          "div",
          { style: { display: "flex", alignItems: "center" } },
          h("div", {
            style: {
              position: "absolute",
              left: 22,
              bottom: 14,
              width: 170,
              height: 26,
              borderRadius: 100,
              backgroundColor: "rgba(62,51,95,0.13)",
            },
          }),
          h("img", {
            src: data.mine.image_url,
            width: 214,
            height: 214,
            style: { objectFit: "contain", marginTop: 6 },
          }),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", marginLeft: 10, marginTop: 34 } },
            namePill(data.mine, "#FAD7D1", "#633636"),
            h("div", { style: { fontSize: 44, margin: "0 12px", opacity: 0.7 } }, "→"),
            namePill(data.friend, "#DBE6FF", "#263C65"),
          ),
        ),
      ),
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Pretendard", data: fonts.pretendard, weight: 700, style: "normal" },
        ...(fonts.waguri
          ? [{ name: "Waguri", data: fonts.waguri, weight: 700 as const, style: "normal" as const }]
          : []),
      ],
      headers: { "Cache-Control": CACHE_CONTROL },
    },
  );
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
    // 질문이나 글꼴을 못 불러오면 예비 캡슐 그림을 쓴다. 와구리만 없으면 프리텐다드로 그린다.
    const id = url.searchParams.get("mission");
    const [question, pretendard, waguri] = id
      ? await Promise.all([
          missionQuestion(origin, id),
          fetchFont(origin, "/og/fonts/pretendard-bold.woff"),
          fetchFont(origin, "/og/fonts/waguri.ttf"),
        ])
      : [null, null, null];
    // 서버리스 함수는 독립 빌드하므로 chemiGacha/tiers.ts와 경계값을 테스트로 대조한다.
    const tier = tiers[score >= 88 ? 0 : score >= 76 ? 1 : score >= 64 ? 2 : 3];
    const theme = tier.theme;
    if (question && pretendard) return missionCard(data, question, { pretendard, waguri }, tier);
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
      {
        width: 1200,
        height: 630,
        headers: { "Cache-Control": id ? "no-store" : CACHE_CONTROL },
      },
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
