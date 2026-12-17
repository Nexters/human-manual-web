import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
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
      expect(html).toContain('property="og:title" content="오늘의 미션이 도착했어요!"');
      expect(html).toContain(
        'property="og:description" content="캡슐을 열어 미션을 확인해 보세요"',
      );
      expect(html).toContain("friend=STORYFRI&card=mission");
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
