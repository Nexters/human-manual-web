// 카카오톡·페이스북 등 링크 미리보기 봇은 JS를 실행하지 않고 index.html 의 정적
// <meta og:*> 만 읽는다. 이 미들웨어는 그 봇 요청에 한해, 공유된 결과·케미 데이터로
// og:title/description/image 를 채운 HTML을 대신 응답한다. 일반 사용자는 그대로
// React 앱(index.html)을 받는다 — 아래에서 반환값이 없으면 요청이 통과된다.
export const config = {
  matcher: ["/((?!api/|og/|assets/|favicon|_vercel).*)"],
};

const BOT_UA =
  /kakaotalk-scrap|facebookexternalhit|facebot|twitterbot|slackbot|discordbot|telegrambot|whatsapp|line-poker|skypeuripreview|embedly|redditbot|googlebot|bingbot/i;

const RESULT_CODE_LENGTH = 8;
const RESULT_CODE_PATTERN = new RegExp(`^[A-Za-z0-9_-]{${RESULT_CODE_LENGTH}}$`);

function takeResultCode(value: string | null | undefined): string | null {
  const code = value?.slice(0, RESULT_CODE_LENGTH);
  return code && RESULT_CODE_PATTERN.test(code) ? code : null;
}

async function fetchJson(pathname: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(`https://api.pakit.kr${pathname}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

// HTML 속성 안에 그대로 넣을 문자열이므로 escape 필수 (닉네임·headline 등 사용자·서버 문자열).
function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface OgMeta {
  image: string;
  // 이미지만 바꾸고 문구는 index.html 의 정적 값을 그대로 쓰고 싶을 때는 비운다.
  title?: string;
  description?: string;
}

// 랜딩 공유 카드는 시즌을 탄다. 기간 판정을 `src/lib/season.ts` 에서 가져오지 않는 이유는
// 그 모듈이 Vite 전용 `import.meta.env` 를 써서 엣지 런타임에서 깨지기 때문이다.
// 기간을 바꿀 때는 두 곳을 같이 고쳐야 한다.
const XMAS_FROM = "2026-12-01";
const XMAS_TO = "2026-12-31";

// 엣지는 UTC 로 돌지만 사용자는 한국에 있다. KST 기준 날짜로 판정해야 12/31 밤에
// 카드가 먼저 내려가거나 1/1 아침까지 남아있지 않는다.
function isXmasSeason(now: Date): boolean {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return XMAS_FROM <= kst && kst <= XMAS_TO;
}

function str(v: unknown, fallback: string): string {
  return typeof v === "string" && v.trim() ? v : fallback;
}

async function resolveOgMeta(url: URL, origin: string): Promise<OgMeta | null> {
  if (url.pathname.startsWith("/result/")) {
    const code = takeResultCode(url.pathname.split("/")[2]);
    if (!code) return null;
    const data = await fetchJson(`/api/results/${code}`);
    if (!data) return null;
    const overview = (data.overview ?? {}) as Record<string, unknown>;
    const participant = (data.participant ?? {}) as Record<string, unknown>;
    const nickname = str(participant.nickname, "친구");
    const noun = str(overview.noun, "장난감");
    const adjective = str(overview.adjective, "나를 닮은");
    return {
      image: `${origin}/api/og/result?code=${code}&v=3`,
      title: `${nickname}님의 장난감은 '${noun}'`,
      description: `${adjective} ${noun}`,
    };
  }

  if (url.pathname === "/" && url.searchParams.has("friend")) {
    const code = takeResultCode(url.searchParams.get("friend"));
    if (!code) return null;
    const data = await fetchJson(`/api/results/${code}`);
    if (!data) return null;
    const participant = (data.participant ?? {}) as Record<string, unknown>;
    const nickname = str(participant.nickname, "친구");
    return {
      // 카톡은 이미지를 URL 단위로 캐싱한다. 초대 카드 디자인을 바꾸면 v 도 올린다.
      image: `${origin}/api/og/invite?code=${code}&v=3${isXmasSeason(new Date()) ? "&theme=xmas" : ""}`,
      title: `${nickname}님이 보낸 케미 도전장`,
      description: `3분이면 나만의 장난감, ${nickname}님과의 케미까지!`,
    };
  }

  if (url.pathname === "/compatibility") {
    const mine = takeResultCode(url.searchParams.get("mine"));
    const friend = takeResultCode(url.searchParams.get("friend"));
    if (!mine || !friend) return null;
    const data = await fetchJson(`/api/compatibility?mine=${mine}&friend=${friend}`);
    if (!data) return null;
    const mineP = (data.mine ?? {}) as Record<string, unknown>;
    const friendP = (data.friend ?? {}) as Record<string, unknown>;
    const mineName = str(mineP.nickname, "나");
    const friendName = str(friendP.nickname, "친구");
    // 미들웨어는 앱 모듈 없이 독립 실행한다. 보관된 링크도 포함하며 08은 삭제됐다.
    // 링크의 mission 은 이미 보낸 주소를 살리려고 그대로 두고, 화면에서는 "질문"이라 부른다.
    const mission = url.searchParams.get("mission") ?? "";
    if (/^(0[1-79]|[1-9][0-9]|1[0-4][0-9]|15[0-3])$/.test(mission)) {
      // 점수는 이미 아는 당사자보다 단톡방에서 본 사람에게 필요한 숫자라, 그림이 아닌 설명 줄에 둔다.
      const synergy = (data.synergy ?? {}) as Record<string, unknown>;
      const score = Number.isInteger(synergy.score) ? (synergy.score as number) : null;
      return {
        // 질문은 이미지가 보여준다. 제목은 누가 누구에게 보냈는지, 설명은 눌렀을 때 할 일을 말한다.
        image: `${origin}/api/og/compat?mine=${mine}&friend=${friend}&card=mission&mission=${mission}&v=4`,
        title: `${mineName}님이 ${friendName}님에게 보낸 케미 질문`,
        description:
          (score === null ? "" : `둘의 케미 ${score}점 · `) + "나도 친구 뽑고 질문 보내기",
      };
    }
    return {
      image: `${origin}/api/og/compat?mine=${mine}&friend=${friend}&v=4`,
      title: `${mineName} × ${friendName}의 케미 결과`,
      description: [str(data.headline, ""), str(data.description, "우리 케미 자세히 보기")]
        .filter(Boolean)
        .join(" - "),
    };
  }

  // 위 어디에도 걸리지 않은 기본 랜딩. 시즌 동안에는 공유 카드만 크리스마스로 바꾸고
  // 문구는 index.html 의 정적 값을 그대로 둔다.
  if (url.pathname === "/" && isXmasSeason(new Date())) {
    return { image: `${origin}/og-main-xmas.jpg` };
  }

  return null;
}

export default async function middleware(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (!BOT_UA.test(ua)) return; // 일반 사용자 → 통과, React 앱 그대로

  const url = new URL(req.url);
  const origin = url.origin;

  const og = await resolveOgMeta(url, origin);
  if (!og) return; // 매칭 없음 · 데이터 없음(잘못된 코드 등) → 기본 정적 OG로 통과

  const res = await fetch(`${origin}/index.html`);
  if (!res.ok) return; // index.html 을 못 받으면 봇에게 깨진 HTML 대신 통과
  const html = await res.text();

  // index.html 의 <meta> 태그는 prettier 로 여러 줄에 걸쳐 있을 수 있다
  // (예: <meta\n  property="og:description"\n  content="..."\n/>).
  // 속성 순서·줄바꿈에 관계없이 그 property/name 을 가진 <meta ...> 한 개를 잡는다.
  // [^>]* 는 개행을 포함하므로 여러 줄도 매칭된다. 핵심은 `<meta` 와 속성 사이,
  // 속성들 사이의 공백을 \s+ 로 허용하는 것.
  const metaTag = (attr: string, value: string) =>
    new RegExp(`<meta\\s+[^>]*?${attr}="${value}"[^>]*?/?>`, "i");

  let patched = html
    .replace(metaTag("property", "og:image"), `<meta property="og:image" content="${og.image}" />`)
    .replace(metaTag("property", "og:image:width"), "")
    .replace(metaTag("property", "og:image:height"), "")
    .replace(
      metaTag("name", "twitter:image"),
      `<meta name="twitter:image" content="${og.image}" />`,
    )
    .replace(
      '<meta property="og:site_name"',
      `<meta property="og:url" content="${esc(req.url)}" />\n    <meta property="og:site_name"`,
    );

  if (og.title) {
    patched = patched
      .replace(
        metaTag("property", "og:title"),
        `<meta property="og:title" content="${esc(og.title)}" />`,
      )
      .replace(
        metaTag("name", "twitter:title"),
        `<meta name="twitter:title" content="${esc(og.title)}" />`,
      );
  }
  if (og.description) {
    patched = patched
      .replace(
        metaTag("property", "og:description"),
        `<meta property="og:description" content="${esc(og.description)}" />`,
      )
      .replace(
        metaTag("name", "twitter:description"),
        `<meta name="twitter:description" content="${esc(og.description)}" />`,
      );
  }

  return new Response(patched, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300, s-maxage=300",
    },
  });
}
