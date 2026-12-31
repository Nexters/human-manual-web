import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { GET } from "../api/og/compat.ts";
import { zone } from "../src/components/result/chemiGacha/tiers.ts";
import middleware from "../middleware.ts";

test("미션 링크만 캡슐 미리보기를 사용하고 기존 케미 링크는 유지한다", async () => {
  const fetch = globalThis.fetch;
  globalThis.fetch = async (url) =>
    String(url).endsWith("/index.html")
      ? new Response(readFileSync("index.html"))
      : Response.json({
          mine: { nickname: "지은" },
          friend: { nickname: "선우" },
          headline: "찰떡궁합",
          synergy: { score: 82 },
        });
  try {
    const base = "https://pakit.kr/compatibility?mine=STORYMIN&friend=STORYFRI";
    const render = async (suffix) => {
      const res = await middleware(
        new Request(base + suffix, { headers: { "user-agent": "kakaotalk-scrap" } }),
      );
      return res.text();
    };
    for (const id of ["147", "09", "104"]) {
      const html = await render("&mission=" + id);
      expect(html).toContain('property="og:title" content="지은님이 선우님에게 보낸 케미 질문"');
      expect(html).toContain(
        'property="og:description" content="둘의 케미 82점 · 나도 친구 뽑고 질문 보내기"',
      );
      expect(html).toContain(`friend=STORYFRI&card=mission&mission=${id}&v=4`);
      expect(html).not.toContain("찰떡궁합");
    }
    for (const suffix of ["", "&mission=08", "&mission=999"]) {
      const html = await render(suffix);
      expect(html).toContain("지은 × 선우의 케미 결과");
      expect(html).not.toContain("card=mission");
    }
    expect(await middleware(new Request(base + "&mission=147"))).toBeUndefined();
  } finally {
    globalThis.fetch = fetch;
  }
});

test("미션 OG 배경은 뽑기통과 동일한 점수 구간으로 선택한다", async () => {
  const original = globalThis.fetch;
  const themes = ["stars", "bubbles", "manual", "capsule"];
  const toy = "data:image/png;base64," + readFileSync("public/og/bear.png").toString("base64");
  try {
    for (const score of [-1, 0, 63, 64, 75, 76, 87, 88, 100, 101]) {
      const origin = "https://preview-" + score + ".example";
      let background;
      globalThis.fetch = async (url, init) => {
        const { hostname, pathname } = new URL(url);
        if (hostname === "api.pakit.kr") {
          return Response.json({ synergy: { score }, friend: { image_url: toy } });
        }
        if (String(url).startsWith(origin + "/og/")) {
          background = pathname;
          return new Response(readFileSync("public" + pathname), {
            headers: { "Content-Type": "image/jpeg" },
          });
        }
        return original(url, init);
      };
      const response = await GET(
        new Request(origin + "/api/og/compat?mine=STORYMIN&friend=STORYFRI&card=mission"),
      );
      if (score < 0 || score > 100) {
        expect(response.status).toBe(302);
        continue;
      }
      await response.arrayBuffer();
      expect(background).toBe("/og/mission-" + themes[zone(score)] + ".jpg");
    }
  } finally {
    globalThis.fetch = original;
  }
});

test("같은 두 사람의 미션 이미지에 질문과 두 닉네임이 각각 반영된다", async () => {
  const original = globalThis.fetch;
  const toy = "data:image/png;base64," + readFileSync("public/og/bear.png").toString("base64");
  let mine = "해서니";
  let friend = "지은";
  globalThis.fetch = async (url) => {
    const { hostname, pathname } = new URL(url);
    if (hostname === "api.pakit.kr")
      return Response.json({
        mine: { nickname: mine, image_url: toy },
        friend: { nickname: friend, image_url: toy },
        synergy: { score: 70 },
      });
    if (pathname === "/og/missions.json")
      return Response.json({
        11: "우리 둘이 가게를 차린다면?",
        "01": "너 솔직히 나 없으면 심심하지?",
      });
    return new Response(readFileSync("public" + pathname), {
      headers: { "Content-Type": pathname.endsWith(".jpg") ? "image/jpeg" : "font/woff" },
    });
  };
  try {
    async function render(id) {
      const response = await GET(
        new Request(
          "https://example.test/api/og/compat?mine=STORYMIN&friend=STORYFRI&card=mission&mission=" +
            id,
        ),
      );
      expect(response.headers.get("content-type")).toContain("image/png");
      return Buffer.from(await response.arrayBuffer());
    }
    const first = await render("11");
    expect(first.equals(await render("01"))).toBe(false);
    mine = "유진";
    const second = await render("11");
    expect(first.equals(second)).toBe(false);
    friend = "수연";
    expect(second.equals(await render("11"))).toBe(false);
  } finally {
    globalThis.fetch = original;
  }
});

test("일반 초대 링크와 지도 초대 링크는 같은 친구 부탁 문구와 새 썸네일을 쓴다", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url) =>
      String(url).endsWith("/index.html")
        ? new Response(readFileSync("index.html"))
        : Response.json({ participant: { nickname: "지은" } });
    for (const suffix of ["", "&via=map", "&via=friend_chat"]) {
      const response = await middleware(
        new Request("https://pakit.kr/?friend=STORYMIN" + suffix, {
          headers: { "user-agent": "kakaotalk-scrap" },
        }),
      );
      const html = await response.text();
      expect(html).toContain('property="og:title" content="나랑 케미 한 번 봐줄래?"');
      expect(html).toContain("3분이면 지은님과의 케미 점수를 알 수 있어요.");
      expect(html).toContain("/api/og/invite?code=STORYMIN&v=4");
    }
  } finally {
    globalThis.fetch = original;
  }
});
