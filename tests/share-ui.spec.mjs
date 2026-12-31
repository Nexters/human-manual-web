import { recordAnalytics } from "./recordAnalytics.mjs";
import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("https://api.pakit.kr/**", (route) => route.abort());
  await page.addInitScript(() => {
    sessionStorage.setItem("pakit-save-prompt-dismissed:STORYMIN", "1");
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedText = text;
        },
      },
    });
  });
});

async function seedMine(page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "pakit-result-code",
      JSON.stringify({ state: { resultCode: "STORYMIN" }, version: 0 }),
    );
  });
}

async function seedLoggedInMine(page) {
  await page.addInitScript(() => {
    sessionStorage.setItem("pakit-auth-mock-session", "1");
    localStorage.setItem("pakit-auth-mock-linked", JSON.stringify(["STORYMIN"]));
  });
}

async function expectChemiPreview(page) {
  const preview = page.getByRole("list", { name: "친구와의 케미 미리보기" });
  await expect(preview.getByRole("listitem")).toHaveText([
    "🧸우리는 환상의 장난감? 환장의 장난감?",
    "💭우리 사이에 서운함이 생기는 이유",
    "💌서로에게 꼭 필요한 한마디",
    "🤝우리가 잘 지내려면 꼭 알아야 할 것",
  ]);
}

test("결과지 코드 UI를 제거해도 결과 공유와 케미 초대 링크는 복사한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN");
  const resultShare = page.getByRole("button", { name: "↗ 내 결과지 공유", exact: true });
  const heading = page.getByRole("heading", { name: "친구와의 진짜 케미를 알아볼까요?" });
  await expect(heading).toBeVisible();
  const shareBox = await resultShare.boundingBox();
  expect(shareBox.y).toBeGreaterThan(
    (await page.getByText("언박싱 키트", { exact: true }).boundingBox()).y,
  );
  await resultShare.click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/result/STORYMIN?via=result");
  await expect(page.locator("body")).not.toContainText("코드");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expectChemiPreview(page);
  await page
    .getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true })
    .first()
    .click();
  await expect(page.getByRole("textbox", { name: "친구에게 보낼 문구" })).toHaveValue(
    /friend=STORYMIN/,
  );
  await page.getByRole("button", { name: "링크만 복사하기", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/?friend=STORYMIN");
});

test("내 결과지의 기존 케미 초대는 충전 방법 바로 아래 한 번만 표시한다", async ({ page }) => {
  await recordAnalytics(page);
  await seedMine(page);
  await page.goto("/result/STORYMIN");
  const button = page.getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true });
  await expect(button).toHaveCount(1);
  await expect(page.getByRole("button", { name: "친구에게 케미 테스트 보내기" })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "친구와의 케미 미리보기" })).toHaveCount(1);
  await expect(button).toBeVisible();
  const section = page.locator("#chemi-share");
  await expect(section.locator("xpath=preceding-sibling::*[1]")).toContainText("충전 방법");
  const share = page.getByRole("button", { name: "↗ 내 결과지 공유", exact: true });
  expect((await button.boundingBox()).y).toBeLessThan((await share.boundingBox()).y);
  const floating = page.getByRole("button", { name: "💞 친구랑 케미 보기" });
  const features = page.getByRole("heading", { name: "핵심 특징", exact: true });
  await features.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await expect(floating).toBeInViewport();
  await button.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(floating).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() => window.gaEvents.filter(([n]) => n === "result_early_invite_view").length),
    )
    .toBe(1);
  await button.click();
  await page.getByRole("button", { name: "링크만 복사하기", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/?friend=STORYMIN");
  expect(
    await page.evaluate(() =>
      window.gaEvents
        .filter(([n]) => n === "chemi_test_open" || n === "chemi_share")
        .map(([n, p]) => [n, p.event_label]),
    ),
  ).toEqual([
    ["chemi_test_open", "결과지"],
    ["chemi_share", "결과지_링크복사"],
  ]);
});

test("좁은 초대 화면에서도 시작 버튼과 친구 이름을 넣은 다섯 가지 안내를 표시한다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto("/?friend=STORYFRI");
  await expect(page.getByRole("button", { name: "테스트하고 케미 보기" })).toBeInViewport({
    ratio: 1,
  });
  const guide = page.getByRole("region", { name: "테스트하면 이런 걸 알 수 있어요" });
  const start = await guide.getByRole("button", { name: "테스트하고 케미 보기" }).boundingBox();
  expect(start.y + start.height).toBeLessThan((await guide.getByRole("heading").boundingBox()).y);
  await expect(guide.getByRole("img", { name: "케미 점수 미공개" })).toBeVisible();
  await expect(guide.getByRole("listitem").locator("span:not([aria-hidden])")).toHaveText([
    "나를 닮은 장난감과 나 사용 설명서",
    "선우님과 케미 몇 점?",
    "우리는 환상의 장난감? 환장의 장난감?",
    "우리 사이에 서운함이 생기는 이유",
    "서로에게 꼭 필요한 한마디",
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("친구 초대 링크는 미리보기와 테스트 시작으로 이어진다", async ({ page }) => {
  await recordAnalytics(page);
  await page.goto("/?friend=STORYFRI");
  await expect(page.getByText("선우님이 함께 케미를 보고 싶어 해요")).toBeVisible();
  await expect(page.getByText("약 3분 · 회원가입 없이 무료")).toBeInViewport();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "이미 테스트 했다면?" })).toBeVisible();
  await page.getByRole("button", { name: "테스트하고 케미 보기", exact: true }).click();
  await expect(page).toHaveURL(/friend=STORYFRI/);
  await expect(page.getByText("선우님이 함께 케미를 보고 싶어 해요")).toHaveCount(0);
  await expectIntroPreview(page);
  await expect(page.getByText(/선우님과의 케미까지 알려드릴게요/)).toBeVisible();
  await page.getByRole("button", { name: "내 장난감 만들기", exact: true }).click();
  await enterProfile(page);
  await expect(page).toHaveURL("/test/1?friend=STORYFRI");
  await expect
    .poll(() => page.evaluate(() => window.gaEvents.some(([name]) => name === "question_view")))
    .toBe(true);
  const events = await page.evaluate(() => window.gaEvents);
  expect(events.filter(([name]) => name !== "page_view").map(([name]) => name)).toEqual([
    "invite_landing",
    "invite_preview_view",
    "test_start",
    "intro_view",
    "name_input_view",
    "name_input_complete",
    "question_view",
  ]);
  expect(events.every(([, params]) => params.funnel_source === "invite")).toBe(true);
});

async function expectIntroPreview(page) {
  await expect(
    page.getByRole("heading", { name: "3분 뒤, 이 모든 게 도착해요!" }),
  ).toBeInViewport();
  for (const label of ["나의 장난감", "나의 포장도구", "나 사용설명서"]) {
    await expect(page.getByText(label, { exact: true })).toBeInViewport();
  }
  await expect(
    page.getByRole("listitem").filter({ hasText: "나의 포장도구" }).locator("img"),
  ).toHaveCount(2);
  await expect(page.getByRole("button", { name: "내 장난감 만들기", exact: true })).toBeInViewport({
    ratio: 1,
  });
}

async function enterProfile(page) {
  await page.getByRole("textbox").fill("민지");
  await page.getByRole("button", { name: "여자", exact: true }).click();
  await page.getByRole("button", { name: "다음", exact: true }).click();
}

test("일반 시작은 인트로 한 장과 이름 입력 후 첫 문항으로 이동한다", async ({ page }) => {
  await page.goto("/?start=1");
  await expectIntroPreview(page);
  await expect(
    page.getByText("당신을 꼭 닮은 장난감을 만들어 드릴게요!", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "내 장난감 만들기", exact: true }).click();
  await enterProfile(page);
  await expect(page).toHaveURL("/test/1");
});

test("저장된 내 결과로 초대 링크의 케미를 자동 조회하고 다시 초대한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/?friend=STORYFRI");
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
  await page.getByRole("button", { name: "새 친구와 케미 보기", exact: true }).click();
  await page.getByRole("button", { name: "링크만 복사하기", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/?friend=STORYMIN");
  await expect(page.locator("body")).not.toContainText("코드");
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("케미 페이지의 두 결과지는 초대 문맥 없이 각자의 기본 결과지로 이동한다", async ({ page }) => {
  await seedMine(page);
  const compatibilityUrl = "/compatibility?mine=STORYMIN&friend=STORYFRI";

  await page.goto(compatibilityUrl);
  const resultButtons = page.getByRole("button", { name: /님 결과지 보기/ });
  await expect(resultButtons).toHaveCount(2);
  await resultButtons.nth(0).click();
  await expect(page).toHaveURL("/result/STORYMIN");

  await page.goto(compatibilityUrl);
  await page
    .getByRole("button", { name: /님 결과지 보기/ })
    .nth(1)
    .click();
  await expect(page).toHaveURL("/result/STORYFRI");
});

for (const viewer of [
  { label: "로컬 결과", seed: seedMine },
  { label: "로그인 대표 결과", seed: seedLoggedInMine },
]) {
  test(`${viewer.label}가 있으면 친구 결과지는 친구 기준으로 내 결과와 케미를 연결한다`, async ({
    page,
  }) => {
    await viewer.seed(page);
    await page.goto("/result/STORYFRI");

    await expect(page.getByText("선우님", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("지은님", { exact: true }).first()).toBeVisible();
    await expectChemiPreview(page);
    await page.getByRole("button", { name: "↗ 이 결과지 공유", exact: true }).click();
    await expect
      .poll(() => page.evaluate(() => window.copiedText))
      .toBe("http://127.0.0.1:4173/result/STORYFRI?via=result");

    await expect(page.getByText("두 사람의 케미 분석이 끝났어요!")).toBeVisible();
    await expect(page.getByText("우리 얼마나 잘 맞을까요?")).toBeVisible();
    await page.getByRole("button", { name: "💞 선우님과 케미 확인하기", exact: true }).click();
    await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
  });
}

test("보관함과 구매 결과에는 코드가 노출되지 않는다", async ({ page }) => {
  await seedMine(page);
  await page.addInitScript(() => {
    sessionStorage.setItem("pakit-auth-mock-session", "1");
    localStorage.setItem("pakit-auth-mock-linked", JSON.stringify(["STORYMIN"]));
  });
  for (const path of ["/my/results", "/my/compatibilities", "/my/premium"]) {
    await page.goto(path);
    await expect(page.getByText("불러오는 중이에요.", { exact: true })).toHaveCount(0);
    if (path === "/my/premium")
      await expect(page.getByRole("list", { name: "구매한 프리미엄 결과" })).toBeVisible();
    else await expect(page.getByRole("button", { name: /친구에게.*보내기/ })).toBeVisible();
    await expect(page.locator("body")).not.toContainText("코드");
    await expect(page.locator("body")).not.toContainText("STORYMIN");
    await expect(page.getByRole("textbox")).toHaveCount(0);
  }
});

test("예전 코드 조회 주소는 보관함으로 연결한다", async ({ page }) => {
  await page.goto("/load?step=code");
  await expect(page).toHaveURL("/my/results");
  await expect(page.getByRole("button", { name: "카카오 로그인", exact: true })).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("초대 미리보기에서 친구 결과지를 구경한 뒤 테스트해도 초대 맥락을 유지한다", async ({
  page,
}) => {
  await page.goto("/?friend=STORYFRI");
  await page.getByRole("button", { name: "선우님 결과지 보기", exact: true }).click();
  await expect(page).toHaveURL("/result/STORYFRI?friend=STORYFRI");
  const start = page
    .getByRole("button", { name: "나도 테스트하고 케미 보기", exact: true })
    .first();
  await expect(start).toBeVisible();
  await expect(
    page.getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "↗ 이 결과지 공유", exact: true })).toBeVisible();
  await start.click();
  await expect(page).toHaveURL("/?friend=STORYFRI&start=1");
  await expect(page.getByText("선우님이 함께 케미를 보고 싶어 해요")).toHaveCount(0);
});

test("내 결과 없이 기본 친구 결과지를 열면 친구 기준의 케미와 결과 공유를 안내한다", async ({
  page,
}) => {
  await page.goto("/result/STORYFRI");
  await expect(page.getByText("선우님과 나의 케미를 알아볼까요?", { exact: true })).toBeVisible();
  await expectChemiPreview(page);
  await expect(
    page.getByRole("button", { name: "나도 테스트하고 케미 보기", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "↗ 이 결과지 공유", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/result/STORYFRI?via=result");
});

test("초대한 친구의 결과지에서는 저장된 내 결과와 친구의 케미를 조회한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYFRI?friend=STORYFRI");
  await page.getByRole("button", { name: "💞 선우님과 케미 확인하기", exact: true }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
});

test("내 초대 링크로 내 결과지를 보면 자기 자신과의 케미 버튼을 보여주지 않는다", async ({
  page,
}) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN?friend=STORYMIN");
  await expect(
    page.getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "지은님과 케미 보기", exact: true })).toHaveCount(
    0,
  );
});

test("초대받아 테스트를 마친 사람에게만 첫 화면부터 케미 버튼을 띄운다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN?friend=STORYFRI");
  const floating = page.getByRole("button", {
    name: "💞 선우님과 케미 결과 나왔어요",
    exact: true,
  });
  await expect(floating).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await floating.click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");

  await page.goto("/result/STORYMIN");
  await expect(page.getByRole("heading", { name: "핵심 특징" })).toBeVisible();
  await expect(page.getByRole("button", { name: "💞 친구랑 케미 보기", exact: true })).toHaveCount(
    0,
  );
});

test("초대받아 테스트를 마친 내 결과지에서는 기존 케미 확인을 유지한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN?friend=STORYFRI");
  await expect(page.getByText("두 사람의 케미 분석이 끝났어요!", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "친구에게 케미 테스트 공유하기" })).toHaveCount(0);
  await expect(page.getByText("우리 얼마나 잘 맞을까요?", { exact: true })).toBeVisible();
  await expect(page.getByRole("list", { name: "친구와의 케미 미리보기" })).toHaveCount(0);
  await page.getByRole("button", { name: "💞 선우님과 케미 확인하기", exact: true }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
});

test("내 결과가 있는 친구 결과지에는 미리보기 아래 케미 확인과 공유만 표시한다", async ({
  page,
}) => {
  await seedMine(page);
  await page.goto("/result/STORYFRI?friend=STORYFRI");
  await expectChemiPreview(page);
  await expect(page.getByRole("button", { name: "친구에게 케미 테스트 공유하기" })).toHaveCount(0);
  const section = page.locator("#chemi-share");
  const buttons = section.getByRole("button");
  await expect(buttons).toHaveText(["💞 선우님과 케미 확인하기", "↗ 이 결과지 공유"]);
  const card = await section.getByRole("list").boundingBox();
  expect(card.y + card.height).toBeLessThan((await buttons.first().boundingBox()).y);
});

test("이미 테스트했다면 로그인 후 다른 기기에 보관한 결과로 바로 케미를 연다", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("pakit-auth-mock-linked", JSON.stringify(["STORYMIN"]));
  });
  await page.goto("/?friend=STORYFRI");
  await page.getByRole("button", { name: "이미 테스트 했다면?", exact: true }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("pakit-result-code") || "null")?.state.resultCode,
      ),
    )
    .toBe("STORYMIN");
});

test("로그인해도 보관된 결과가 없으면 초대를 유지하며 테스트를 안내한다", async ({ page }) => {
  await page.goto("/?friend=STORYFRI");
  await page.getByRole("button", { name: "이미 테스트 했다면?", exact: true }).click();
  await expect(page).toHaveURL("/?friend=STORYFRI&restore=1");
  await expect(
    page.getByRole("status").filter({ hasText: "계정에 보관된 결과가 없어요." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "테스트하고 케미 보기", exact: true }).click();
  await expect(page).toHaveURL(/friend=STORYFRI/);
});

test("이미 로그인한 사용자는 로컬 결과가 없어도 계정 결과로 케미를 연다", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("pakit-auth-mock-session", "1");
    localStorage.setItem("pakit-auth-mock-linked", JSON.stringify(["STORYMIN"]));
  });
  await page.goto("/?friend=STORYFRI");
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
});

test("케미 이력이 없는 내 결과에도 빈 장난감 지도와 초대 팝업을 보여준다", async ({ page }) => {
  await recordAnalytics(page);
  await seedMine(page);
  await page.goto("/result/STORYMIN");
  await expect(
    page.getByRole("heading", { name: "지은님의 장난감 지도", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("친구와 케미를 보면 이곳에 하나씩 모여요", { exact: true }),
  ).toBeVisible();
  const map = page.getByRole("region", { name: "장난감 지도" });
  await expect(map.getByText("케미 컬렉션")).toHaveCount(0);
  await expect(map.getByText(/반년 만에 연락해도/)).toBeVisible();
  await expect(map.getByText(/이건 너한테만 말할게/)).toBeVisible();
  await expect(map.getByText(/목소리만 듣고도/)).toBeVisible();
  await expect(map.getByText(/밥만 먹고 헤어지자/)).toBeVisible();
  await expect(map.getByRole("region", { name: "나의 케미 랭킹" })).toHaveCount(0);
  await expect(map.getByText("친구를 눌러 둘의 케미를 확인해 보세요!")).toHaveCount(0);
  const invite = page.getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true });
  await expect(invite).toBeVisible();
  expect((await invite.boundingBox()).y).toBeLessThan((await map.boundingBox()).y);
  await expect(map.getByRole("button", { name: "내 장난감 지도 공유" })).toHaveCount(0);
  await expect(page.getByText("장난감 설명서 보러가기")).toHaveCount(1);
  await map.getByRole("button", { name: "내 지도에 친구 추가하기" }).click();
  await expect(page.getByRole("textbox", { name: "친구에게 보낼 문구" })).toHaveValue(
    /friend=STORYMIN&via=map/,
  );
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.gaEvents.filter(([n]) => n === "chemi_map_view").map(([, p]) => p.event_label),
      ),
    )
    .toEqual(["empty"]);
  expect(await page.evaluate(() => window.gaEvents.some(([n]) => n === "chemi_map_invite"))).toBe(
    true,
  );
});

test("초대한 친구의 빈 지도에서는 그 친구와 케미를 보는 흐름으로 연결한다", async ({ page }) => {
  await page.goto("/result/STORYFRI?friend=STORYFRI");
  const map = page.getByRole("region", { name: "장난감 지도" });
  await expect(map).toBeVisible();
  await expect(map.getByText("내 지도에 친구 추가하기")).toHaveCount(0);
  await page.getByRole("button", { name: "나도 테스트하고 케미 보기", exact: true }).click();
  await expect(page).toHaveURL("/?friend=STORYFRI&start=1");
});

test("점수 아래에서 현재 보는 사람의 대표 결과로 새 친구를 초대한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/compatibility?mine=STORYFRI&friend=STORYMIN");
  await expect(page.getByText("82점 넘을 것 같은 친구 있어?")).toBeVisible();
  await page.getByRole("button", { name: /다른 친구와도 케미 보기/ }).click();
  await expect(page.getByRole("textbox", { name: "친구에게 보낼 문구" })).toHaveValue(
    /\p{Extended_Pictographic}\nhttp:\/\/127\.0\.0\.1:4173\/\?friend=STORYMIN$/u,
  );
});

test("내 결과가 없으면 점수 아래에 재초대 버튼이 없다", async ({ page }) => {
  await page.goto("/compatibility?mine=STORYMIN&friend=STORYFRI");
  await expect(page.getByText("나도 테스트하고 케미 보기", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /다른 친구와도 케미 보기/ })).toHaveCount(0);
});

test("친구 초대 문항은 진행률과 이전 문항 이동에 맞춰 안내한다", async ({ page }) => {
  await seedQuestions(page);
  await page.goto("/test/1?friend=STORYFRI");
  const start = page.getByText("선우님과의 케미를 알아보는 중");
  await expect(start).toBeVisible();
  await page.getByRole("button", { name: "답변 건너뛰기" }).click();
  const end = "선우님과의 케미 공개까지 조금만!";
  await expect(page.getByText(end)).toBeVisible();
  const half = "벌써 절반! 선우님과 닮았을까?";
  const quarter = "선우님과 나의 성향 비교 중";
  for (const [order, text] of [
    [16, end],
    [15, half],
    [11, half],
    [10, quarter],
    [6, quarter],
    [5, "선우님과의 케미를 알아보는 중"],
  ]) {
    await page.goto(`/test/${order}?friend=STORYFRI`);
    await expect(page.getByText(`${order}/21`, { exact: true })).toBeVisible();
    await expect(page.getByText(text)).toBeVisible();
  }
  await page.goto("/test/1");
  await expect(page.getByRole("slider", { name: "문항 이동" })).toBeVisible();
  await expect(start).toHaveCount(0);
});

async function seedQuestions(page, answers = {}) {
  const { assessment_version } = JSON.parse(
    readFileSync(
      new URL("../src/constants/assessment-identifiers.v1.json", import.meta.url),
      "utf8",
    ),
  );
  await page.addInitScript(
    ({ version, answers }) => {
      if (localStorage.getItem(`pakit-test-${version}`)) return;
      localStorage.setItem(
        `pakit-test-${version}`,
        JSON.stringify({
          state: { nickname: "지은", answers, mbti: {} },
          version: 0,
        }),
      );
    },
    { version: assessment_version, answers },
  );
}

test("단일 선택은 자동 진행하고 돌아가서 같은 답을 다시 누를 수 있다", async ({ page }) => {
  await seedQuestions(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/test/1?friend=STORYFRI");
  const first = page.getByRole("button", { name: "고민 없이 바로 보낸다" });
  await expect(page.getByRole("button", { name: "다음", exact: true })).toHaveCount(0);
  await first.click();
  await expect(page).toHaveURL("/test/2?friend=STORYFRI");
  await expect(page.getByRole("listitem").last()).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "이전 문항으로" }).click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await first.click();
  await expect(page).toHaveURL("/test/2?friend=STORYFRI");
  await page.getByRole("button", { name: "기상 직후" }).click();
  await expect(page).toHaveURL("/test/3?friend=STORYFRI");
});

test("바뀐 순서의 21개 화면을 거쳐도 원래 질문 ID와 값으로 제출한다", async ({ page }) => {
  await recordAnalytics(page);
  await page.goto("/?start=1&utm_medium=paid_social");
  await page.getByRole("button", { name: "내 장난감 만들기" }).click();
  await enterProfile(page);
  const click = (name) => page.getByRole("button", { name }).click();
  await click(/AI랑 몇번이고 상담한다/);
  await click(/기상 직후/);
  await click(/개꿀/);
  await click(/이 토키로 결정/);
  await click(/SNS 염탐형/);
  await click(/낮 12시 기상/);
  await click(/버튼 누르기/);
  await click(/^다음$/);
  await click(/감성은 필수/);
  await click(/천천히 들어줄게/);
  await click(/원래 계속 먹던/);
  const distance = page.getByRole("slider", { name: "각자 시간 ~ 늘 함께" });
  await expect(page).toHaveURL("/test/11");
  const next = page.getByRole("button", { name: "다음", exact: true });
  await expect(distance).toHaveValue("50");
  await expect(next).toBeDisabled();
  const savedDistance = () =>
    page.evaluate(async () => {
      const { useTestStore } = await import("/src/stores/testStore.ts");
      return useTestStore.getState().answers["step2.q04"];
    });
  expect(await savedDistance()).toBeUndefined();
  await distance.click();
  await expect(next).toBeEnabled();
  expect(await savedDistance()).toBe(50);
  await distance.press("Home");
  await expect(next).toBeEnabled();
  expect(await savedDistance()).toBe(0);
  await expect(distance).toHaveValue("0");
  await distance.press("End");
  await expect(distance).toHaveValue("100");
  await click(/^다음$/);
  await click(/곱씹어본다/);
  await click(/결정이 필요할 때/);
  await click(/오늘 뭐 먹었는지/);
  await click(/재촉하기/);
  await page.getByRole("textbox").fill("247");
  await click(/^다음$/);
  await click(/고구마형/);
  await click(/궁금한 새 장소/);
  await click(/늘 시키던 맛집/);
  await click(/폭풍 리액션/);
  await expect(page).toHaveURL("/test/21");
  for (const letter of "ENFP") await click(new RegExp("^" + letter));
  // 모킹된 서버 응답 대신 실제 Axios 요청 직전의 제출 본문을 확인한다.
  await page.evaluate(async () => {
    const { apiClient } = await import("/src/api/client.ts");
    apiClient.interceptors.request.use((config) => {
      if (config.url === "/api/tests/submissions") window.testSubmission = config.data;
      return config;
    });
  });
  await click(/장난감 배송하기/);
  await expect(page).toHaveURL("/unboxing");
  const recorded = await page.evaluate(() => window.gaEvents);
  expect(recorded.every(([, params]) => params.funnel_source === "paid")).toBe(true);
  expect(recorded.map(([name]) => name)).toContain("test_submit_complete");
  const events = recorded.filter(([name]) => name.startsWith("question_"));
  const ids = await page.evaluate(async () => {
    const { QUESTIONS } = await import("/src/constants/questions.ts");
    return QUESTIONS.map((q) => q.questionId ?? "mbti");
  });
  expect(ids[0]).toBe("step2.q03");
  expect(events).toEqual(
    ids.flatMap((id, index) =>
      ["question_view", "question_complete"].map((event) => [
        event,
        expect.objectContaining({
          question_id: id,
          question_order: index + 1,
          question_order_version: "v2",
          entry_type: "standard",
        }),
      ]),
    ),
  );
  const input = await page.evaluate(() => window.testSubmission);
  expect(input.mbti).toBe("ENFP");
  expect(input.assessment_version).toBe("2026-08-20.1");
  expect(input.answers).toEqual(
    [
      ["step1.q01", "decision"],
      ["step1.q05", "after_waking"],
      ["step1.q06", "rush"],
      ["step1.q07", "sleep_until_noon"],
      ["step1.q08", "go_to_bed"],
      ["step1.q12", "listen_to_me"],
      ["step1.q11", "curiosity"],
      ["step1.q02", "care_for_others"],
      ["step2.q01", "inspect_profile"],
      ["step2.q02", "hint_and_wait"],
      ["step2.q03", "rehearse_with_ai"],
      ["step2.q04", 100],
      ["step2.q05", "share_everything"],
      ["step2.q06", 247],
      ["step2.q10", "order_familiar_menu"],
      ["step2.q07", "decorate_for_mood"],
      ["step2.q08", "express_with_words"],
      ["step2.q09", "ruminate"],
      ["step2.q11", "order_familiar_stores"],
      ["step2.q12", "press"],
    ].map(([question_id, value]) => ({ question_id, value })),
  );
});

test("이전 순서에서 저장한 답은 같은 번호가 아닌 같은 문항에 복원된다", async ({ page }) => {
  await seedQuestions(page, { "step1.q01": "decision", "step1.q05": "after_waking" });
  await page.goto("/test/3?friend=STORYFRI");
  await expect(page).toHaveURL("/test/1?friend=STORYFRI");
  const first = page.getByRole("button", { name: "고민 없이 바로 보낸다" });
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await first.click();
  await expect(page.getByRole("button", { name: "기상 직후" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.reload();
  await expect(page.getByRole("button", { name: "기상 직후" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "이전 문항으로" }).click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
});

test("성향 분석은 양쪽 이름으로 같은 설명을 열고 닫는다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN");
  for (const [left, right] of [
    ["독립형", "친밀형"],
    ["신중", "돌직구"],
    ["도파민", "안정지향"],
    ["테토", "에겐"],
  ]) {
    const first = page.getByRole("button", { name: left, exact: true });
    const second = page.getByRole("button", { name: right, exact: true });
    const details = first.locator("../..").getByRole("list");
    await second.click();
    await expect(first).toHaveAttribute("aria-expanded", "true");
    await expect(details).toContainText(left);
    await expect(details).toContainText(right);
    await first.click();
    await expect(details).toHaveCount(0);
    await first.click();
    await expect(second).toHaveAttribute("aria-expanded", "true");
    await second.click();
    await expect(details).toHaveCount(0);
  }
});

test("성향 분석은 친밀 점수 50부터 오른쪽을 강조한다", async ({ page }) => {
  await seedMine(page);
  for (const [score, label, side, width] of [
    [13, "독립형", "left", 87],
    [49, "독립형", "left", 51],
    [50, "친밀형", "right", 50],
    [100, "친밀형", "right", 100],
  ]) {
    await page.route(
      "**/src/mocks/assessmentResult.ts*",
      async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(/attachment: \d+/, `attachment: ${score}`);
        await route.fulfill({ response, body });
      },
      { times: 1 },
    );
    await page.goto("/result/STORYMIN");
    const row = page.getByRole("button", { name: "독립형", exact: true }).locator("../..");
    const bar = row.locator("div.absolute.top-0").first();
    await expect(bar).toHaveAttribute("style", new RegExp(side + ": 0px"));
    await expect(bar).toHaveAttribute("style", new RegExp("width: " + width + "%"));
    await expect(row.getByText(label, { exact: true })).toHaveClass(
      side === "left" ? /text-sub-4/ : /text-main/,
    );
  }
});

test("케미 초대는 고정 문구와 초대 링크를 그대로 공유한다", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await recordAnalytics(page);
  await seedMine(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data) => {
        window.sharedData = data;
      },
    });
  });
  await page.goto("/result/STORYMIN");
  await page.getByRole("button", { name: "친구에게 케미 테스트 공유하기" }).first().click();
  const preview = page.getByRole("textbox", { name: "친구에게 보낼 문구" });
  await expect(page.getByRole("dialog", { name: "케미 테스트", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "멘트 바꾸기" })).toHaveCount(0);
  const selected =
    "진짜 신박한 테스트 찾았다. 케미 80점 넘으면 치킨 콜? 🍗\nhttp://127.0.0.1:4173/?friend=STORYMIN";
  await expect(preview).toHaveValue(selected);
  await page.getByRole("button", { name: "복사 후 친구에게 공유" }).click();
  await expect.poll(() => page.evaluate(() => window.sharedData)).toEqual({ text: selected });
  expect(await page.evaluate(() => window.copiedText)).toBe(selected);
  const events = await page.evaluate(() => window.gaEvents);
  expect(events.filter(([name]) => name === "chemi_message_change")).toHaveLength(0);
  expect(events.filter(([name]) => name === "chemi_share")).toEqual([
    [
      "chemi_share",
      expect.objectContaining({
        message_variant: "chicken",
        share_method: "system",
        funnel_source: "standard",
      }),
    ],
  ]);
});

test("일반 유입 GA는 fbclid만으로 광고로 분류하지 않고 케미 조회도 초대로 세지 않는다", async ({
  page,
}) => {
  await recordAnalytics(page);
  await page.goto("/?fbclid=test");
  await page.getByRole("button", { name: "테스트 시작하기", exact: true }).click();
  await expectIntroPreview(page);
  const events = await page.evaluate(() => window.gaEvents);
  expect(events.filter(([name]) => name !== "page_view").map(([name]) => name)).toEqual([
    "home_view",
    "test_start",
    "intro_view",
  ]);
  expect(events.every(([, params]) => params.funnel_source === "standard")).toBe(true);
  await page.goto("/compatibility?mine=STORYMIN&friend=STORYFRI");
  await expect
    .poll(() =>
      page.evaluate(
        () => window.gaEvents.find(([name]) => name === "compatibility_view")?.[1].funnel_source,
      ),
    )
    .toBe("standard");
});

// 장난감 지도. friends 는 [점수, 구역] 목록이다.
async function openMap(page, friends, own = true) {
  if (own) await seedMine(page);
  await page.addInitScript((friends) => {
    const rankings = friends.map(([score, area], i) => ({
      result_code: i === 0 ? "STORYFRI" : "FRI" + String(i).padStart(5, "0"),
      nickname: i === 0 ? "선우" : "친구" + i,
      score,
      rank: i + 1,
      noun: "팽이",
      result_name: "장난감",
      character_id: "spinning-top",
      image_url: "/src/assets/img/compatibility-spinning-top.png",
      tested_at: "2026-01-01T00:00:00Z",
      best_area: area,
      ...(area === null ? { headline: null, preview: null } : {}),
    }));
    localStorage.setItem("pakit-auth-mock-ranking:STORYMIN", JSON.stringify(rankings));
  }, friends);
  await page.goto("/result/STORYMIN");
  const map = page.getByRole("region", { name: "장난감 지도" });
  await map.scrollIntoViewIfNeeded();
  return map;
}

test("내 장난감 지도의 빈 구역 배경과 잠금 표시에서 케미 초대 팝업이 열린다", async ({ page }) => {
  await recordAnalytics(page);
  const map = await openMap(page, []);
  await expect(map.getByRole("button", { name: /친구 초대하기$/ })).toHaveCount(4);
  const zone = map.locator('[data-area="distance"]');
  const box = await zone.boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await expect(page.getByRole("textbox", { name: "친구에게 보낼 문구" })).toHaveValue(
    /friend=STORYMIN&via=map/,
  );
  expect(
    await page.evaluate(() =>
      window.gaEvents.filter(([n]) => n === "chemi_map_empty_invite").map(([, p]) => p.event_label),
    ),
  ).toEqual(["distance"]);
  await page.reload();
  const next = map.locator('[data-area="care"]');
  await next.scrollIntoViewIfNeeded();
  const corner = await next.boundingBox();
  await page.mouse.click(corner.x + corner.width * 0.85, corner.y + corner.height * 0.3);
  await expect(page.getByRole("textbox", { name: "친구에게 보낼 문구" })).toBeVisible();
});

for (const count of [0, 1, 2]) {
  test(`친구 ${count}명일 때 상단 공유 문구와 친구 라벨을 유지한다`, async ({ page }) => {
    await openMap(
      page,
      Array.from({ length: count }, () => [92, "care"]),
    );
    const header = page.locator("#chemi-share");
    await expect(header).toContainText("친구와의 진짜 케미를 알아볼까요?");
    await expect(header).toContainText("여기까지 했는데, 나만 보기 아깝잖아요");
    await expect(header.getByRole("list", { name: "친구와의 케미 미리보기" })).toBeVisible();
    await expect(header.getByText("친구", { exact: true })).toBeVisible();
  });
}

test("장난감 지도에서 빈 구역에만 질문을 표시하고 다음 친구를 초대한다", async ({ page }) => {
  const map = await openMap(page, [[92, "care"]]);
  const header = page.locator("#chemi-share");
  await expect(map.getByRole("button", { name: /친구 초대하기$/ })).toHaveCount(3);
  await expect(header.getByText("친구", { exact: true })).toBeVisible();
  await expect(header).not.toContainText(/선우님|92점|순위/);
  await expect(map.getByText(/목소리만 듣고도/)).toHaveCount(0);
  await expect(map.getByText(/반년 만에 연락해도/)).toBeVisible();
  await expect(map).not.toContainText(/케미 컬렉션|TOP 3|랭킹/);
});

test("장난감 지도는 이전 서버의 빈 구역과 알 수 없는 구역도 지도 안에 배치한다", async ({
  page,
}) => {
  const map = await openMap(page, [
    [72, null],
    [63, "unknown"],
  ]);
  await expect(map.getByRole("button", { name: /, 안전지대$/ })).toHaveCount(2);
  await expect(map.getByText("친구 2명")).toBeVisible();
  await expect(map.getByText(/구역을 정할 수 없는/)).toHaveCount(0);
  await map.getByRole("button", { name: "선우, 안전지대" }).click();
  await expect(page.getByText(/마지막 점수는 72점/)).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "내 장난감 지도 · 친구 2명" })).toBeVisible();
});

test("장난감 지도는 친구를 가장 잘 맞는 구역에 모으고 한 번 누르면 바로 케미로 이동한다", async ({
  page,
}) => {
  await recordAnalytics(page);
  const map = await openMap(page, [
    [88, "distance"],
    [80, "distance"],
    [76, "pace"],
    [70, null],
  ]);
  await expect(
    map.getByRole("heading", { name: "지은님의 장난감 지도", exact: true }),
  ).toBeVisible();
  await expect(map.getByText("친구 4명")).toBeVisible();
  await expect(map.getByRole("button", { name: "친구3, 안전지대" })).toBeVisible();
  await expect(map.getByText("친구를 눌러 둘의 케미를 확인해 보세요!")).toBeVisible();
  await expect(map.getByText("가까울수록, 선이 굵을수록 케미가 좋아요")).toBeVisible();
  await expect(map.getByRole("button", { name: /, 안전지대$/ })).toHaveCount(3);
  await expect(map.getByRole("button", { name: "친구2, 도파민 메이트" })).toBeVisible();
  await map.getByRole("button", { name: "선우, 안전지대" }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.gaEvents
          .filter(([n]) =>
            ["chemi_map_friend_open", "chemi_map_friend_click", "compatibility_view"].includes(n),
          )
          .map(([n, p]) => [n, p.event_label]),
      ),
    )
    .toEqual([
      ["chemi_map_friend_click", "capsule"],
      ["compatibility_view", "결과지_관계진열장"],
    ]);
});

test("장난감 지도 구역 목록에서 친구를 눌러도 케미로 바로 이동한다", async ({ page }) => {
  await recordAnalytics(page);
  const map = await openMap(page, [[62, "conflict"]]);
  await map.getByRole("button", { name: "대나무숲 1명 모두 보기" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /선우/ }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      window.gaEvents.filter(([n]) => n === "chemi_map_friend_click").map(([, p]) => p.event_label),
    ),
  ).toEqual(["area_list"]);
});

test("장난감 지도 한 구역에 몰린 친구도 모두 올리고, 고른 스티커를 맨 앞으로 꺼낸다", async ({
  page,
}) => {
  const map = await openMap(
    page,
    Array.from({ length: 12 }, () => [90, "care"]),
  );
  await expect(map.getByRole("button", { name: "내 편 12명 모두 보기" })).toHaveText("내 편");
  const capsules = map.getByRole("button", { name: /, 내 편$/ });
  await expect(capsules).toHaveCount(12);
  const last = map.getByRole("button", { name: "친구11, 내 편" });
  await last.focus();
  await expect(last).toHaveCSS("transform", /^matrix\(/);
  await last.press("Enter");
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=FRI00011");
});

test("스티커가 40개를 넘어도 구역 목록에서 모든 친구를 볼 수 있다", async ({ page }) => {
  const map = await openMap(
    page,
    Array.from({ length: 41 }, () => [80, "care"]),
  );
  await expect(map.getByRole("button", { name: /, 내 편$/ })).toHaveCount(40);
  await map.getByRole("button", { name: "내 편 41명 모두 보기" }).click();
  await expect(page.getByRole("dialog").getByText("친구40", { exact: true })).toHaveCount(1);
});

test("내 스티커북은 새 친구만 붙이고 지도 이미지를 저장한다", async ({ page }) => {
  await recordAnalytics(page);
  await page.addInitScript(() => {
    localStorage.setItem("pakit:stickers:STORYMIN", JSON.stringify(["STORYFRI"]));
    Object.defineProperty(navigator, "canShare", { value: undefined });
  });
  const map = await openMap(page, [
    [91, "distance"],
    [81, "care"],
  ]);
  await expect(
    map.getByRole("button", { name: "친구1, 내 편" }).locator(":scope > span"),
  ).not.toHaveCSS("animation-name", "none");
  await expect(
    map.getByRole("button", { name: "선우, 안전지대" }).locator(":scope > span"),
  ).toHaveCSS("animation-name", "none");
  const download = page.waitForEvent("download");
  await map.getByRole("button", { name: "장난감 지도 이미지로 저장" }).click();
  expect((await download).suggestedFilename()).toBe("pakit-stickerbook.png");
  await expect
    .poll(() =>
      page.evaluate(() => window.gaEvents.filter(([n]) => n === "chemi_map_image_save").length),
    )
    .toBe(1);
});

test("저장한 지도와 사용설명서 PNG에 장난감이 들어간다", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: async ({ files }) => {
        const png = new Image();
        png.src = URL.createObjectURL(files[0]);
        await png.decode();
        URL.revokeObjectURL(png.src);
        const canvas = document.createElement("canvas");
        canvas.width = png.width;
        canvas.height = png.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(png, 0, 0);
        const frame =
          files[0].name === "pakit-stickerbook.png"
            ? document.querySelector("#chemi-map [data-saving]")
            : document.querySelector('[aria-label="사용설명서 이미지로 저장"]').closest("section")
                .firstElementChild;
        const bounds = frame.getBoundingClientRect();
        const ratio = png.width / bounds.width;
        // 연한 바탕과 구분되는 색이 각 장난감과 로고 자리에 있어야 한다.
        window.savedPixels = Array.from(frame.querySelectorAll("img[data-capture-draw]"), (img) => {
          const rect = img.getBoundingClientRect();
          const { data } = ctx.getImageData(
            (rect.left - bounds.left) * ratio,
            (rect.top - bounds.top) * ratio,
            rect.width * ratio,
            rect.height * ratio,
          );
          return data.some((value, i) => i % 4 !== 3 && value < 140);
        });
      },
    });
  });
  await openMap(page, [
    [91, "distance"],
    [81, "care"],
  ]);
  for (const [name, count] of [
    ["장난감 지도", 4],
    ["사용설명서", 3],
  ]) {
    await page.evaluate(() => {
      window.savedPixels = null;
    });
    await page.getByRole("button", { name: name + " 이미지로 저장" }).click();
    await expect
      .poll(() => page.evaluate(() => window.savedPixels))
      .toEqual(Array(count).fill(true));
  }
});

test("스티커북 파일 공유 취소는 저장으로 집계하지 않는다", async ({ page }) => {
  await recordAnalytics(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: async ({ files }) => {
        window.sharedFile = files[0].name;
        throw new DOMException("취소", "AbortError");
      },
    });
  });
  const map = await openMap(page, [[91, "distance"]]);
  const save = map.getByRole("button", { name: "장난감 지도 이미지로 저장" });
  await save.click();
  await expect.poll(() => page.evaluate(() => window.sharedFile)).toBe("pakit-stickerbook.png");
  await expect(save).toBeEnabled();
  expect(
    await page.evaluate(() => window.gaEvents.some(([name]) => name === "chemi_map_image_save")),
  ).toBe(false);
});

test("남의 장난감 지도에도 친구 이름을 보여주고 데려오기·공유 버튼은 두지 않는다", async ({
  page,
}) => {
  const map = await openMap(page, [[82, "conflict"]], false);
  await expect(map.getByRole("button", { name: /친구 초대하기$/ })).toHaveCount(0);
  await expect(map.getByRole("button", { name: "장난감 지도 이미지로 저장" })).toHaveCount(0);
  await expect(map.getByRole("button", { name: "선우, 대나무숲" })).toBeVisible();
  await expect(map.getByText("가까울수록, 선이 굵을수록 케미가 좋아요")).toBeVisible();
  await expect(map.getByRole("button", { name: "내 지도에 친구 추가하기" })).toHaveCount(0);
  await expect(map.getByRole("button", { name: "내 장난감 지도 공유" })).toHaveCount(0);
});

test("친구가 있는 내 결과지는 첫 화면 아래 화살표가 장난감 지도로 바로 데려간다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openMap(page, [
    [90, "pace"],
    [70, null],
  ]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByText("장난감 설명서 보러가기")).toHaveCount(0);
  await page.getByRole("button", { name: "내 장난감 지도 · 친구 2명" }).click();
  await expect(
    page.getByRole("heading", { name: "지은님의 장난감 지도", exact: true }),
  ).toBeInViewport();
});

test("남의 결과지는 친구가 있어도 첫 화면 아래 화살표가 장난감 설명서로 내려간다", async ({
  page,
}) => {
  await openMap(page, [[90, "pace"]], false);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole("button", { name: /장난감 설명서 보러가기/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^내 장난감 지도 · 친구/ })).toHaveCount(0);
});

test("장난감 지도 공유 링크는 받은 사람을 지도 위치로 보낸다", async ({ page }) => {
  await recordAnalytics(page);
  const map = await openMap(page, [[90, "pace"]]);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true }),
  );
  await map.getByRole("button", { name: "내 장난감 지도 공유" }).click();
  const url = await page.evaluate(() => window.copiedText);
  expect(url).toBe(new URL("/result/STORYMIN?via=map#chemi-map", page.url()).href);

  await expect
    .poll(() =>
      page.evaluate(() =>
        window.gaEvents
          .filter(([n]) => n.startsWith("chemi_map_") || n.startsWith("gacha_"))
          .map(([n, p]) => [n, p.map_owner])
          .sort(),
      ),
    )
    .toEqual([
      ["chemi_map_share", "own"],
      ["chemi_map_view", "own"],
    ]);
  const receiver = await page.context().newPage();
  await receiver.setViewportSize({ width: 375, height: 667 });
  await receiver.goto(url);
  const title = receiver.getByRole("heading", { name: "지은님의 장난감 지도", exact: true });
  await expect(title).toBeInViewport();
  await receiver.close();
});

// 뽑기통은 지금 서비스에서 빠져 있다(코드는 남겨 둠). 다시 붙이면 아래 skip 을 푼다.
async function openGacha(page, scores, own = true) {
  if (own) await seedMine(page);
  await page.addInitScript((scores) => {
    const rankings = scores.map((score, i) => ({
      result_code: i === 0 ? "STORYFRI" : "FRI" + String(i).padStart(5, "0"),
      nickname: i === 0 ? "선우" : "친구" + i,
      score,
      rank: scores.indexOf(score) + 1,
      noun: "팽이",
      result_name: "장난감",
      character_id: "spinning-top",
      image_url: "/src/assets/img/compatibility-spinning-top.png",
      tested_at: "2026-01-01T00:00:00Z",
    }));
    localStorage.setItem("pakit-auth-mock-ranking:STORYMIN", JSON.stringify(rankings));
  }, scores);
  await page.goto("/result/STORYMIN");
  const machine = page.getByRole("region", { name: "케미 뽑기" });
  await machine.scrollIntoViewIfNeeded();
  return machine;
}

test.skip("케미 뽑기 점수 경계와 동점 순위를 유지하고 선택한 친구 결과로 이동한다", async ({
  page,
}) => {
  const machine = await openGacha(page, [88, 88, 87, 76, 75, 64, 63]);
  const hint = machine.getByText("뽑기통 안의 캡슐을 누르면 친구와의 케미를 볼 수 있어요");
  await expect(hint).toBeVisible();
  expect((await hint.boundingBox()).x + (await hint.boundingBox()).width).toBeLessThan(
    (await machine.getByText("전체 순위").boundingBox()).x,
  );
  for (const name of [
    "환상의 조합 · 2명",
    "찰떡궁합 · 2명",
    "설명서 필독 · 2명",
    "환장의 조합 · 1명",
  ]) {
    await expect(machine.getByRole("button", { name })).toBeVisible();
  }
  await machine.getByText("전체 순위").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("1위", { exact: true })).toHaveCount(2);
  await expect(dialog.getByText("3위", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "닫기" }).click();
  await machine.getByRole("button", { name: "선우 88점" }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
});

test.skip("케미 뽑기 손잡이를 돌린 뒤에만 점수와 순위를 보여준다", async ({ page }) => {
  const machine = await openGacha(page, [82]);
  const heading = page.getByText("친구와의 진짜 케미를 알아볼까요?", { exact: true });
  await expect(heading).toBeVisible();
  const share = page.getByRole("button", { name: /내 결과지 공유/ });
  await expect(share).toBeVisible();
  const box = await share.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual((await machine.boundingBox()).y);
  await machine.getByRole("button", { name: "랜덤 케미 뽑기" }).click();
  const result = page.getByRole("dialog", { name: "케미 뽑기 결과" });
  await expect(result.getByRole("meter", { name: "케미 점수" })).not.toBeVisible();
  await result.getByRole("button", { name: /캡슐을 톡/ }).click();
  await expect(result.getByRole("meter", { name: "케미 점수" })).toHaveAttribute(
    "aria-valuenow",
    "82",
  );
  await expect(result.getByRole("img", { name: "케미 1위 왕관" })).toHaveCount(0);
  await expect(result.getByText("1위")).toBeVisible();
  await result.getByText("케미 자세히 보기").click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
});

test.skip("케미 뽑기 한 칸에 몰린 친구 전체를 조회하고 뽑기통 위치를 공유한다", async ({
  page,
}) => {
  const machine = await openGacha(page, Array(25).fill(90));
  await machine.getByRole("button", { name: "환상의 조합 · 25명" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("1위", { exact: true })).toHaveCount(25);
  await dialog.getByRole("button", { name: "닫기" }).click();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true }),
  );
  await machine.getByRole("button", { name: "뽑기통 공유" }).click();
  const url = await page.evaluate(() => window.copiedText);
  expect(url).toBe(new URL("/result/STORYMIN?via=gacha#chemi-gacha", page.url()).href);

  const receiver = await page.context().newPage();
  await receiver.setViewportSize({ width: 375, height: 667 });
  await receiver.goto(url);
  const title = receiver.getByText("지은님의 케미 뽑기통", { exact: true });
  await expect(title).toBeInViewport();
  await expect.poll(async () => (await title.boundingBox()).y).toBeGreaterThanOrEqual(124);
  await expect.poll(async () => (await title.boundingBox()).y).toBeLessThan(200);
  await expect(receiver.getByText("손잡이를 돌려 오늘의 친구를 뽑아보세요!")).toBeInViewport();
  await receiver.close();

  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data) => {
        window.sharedUrl = data.url;
      },
    }),
  );
  await machine.getByRole("button", { name: "뽑기통 공유" }).click();
  expect(await page.evaluate(() => window.sharedUrl)).toBe(url);
});

test.skip("케미 뽑기 동점은 공동 순위로 표시하고 다시 뽑으면 다른 친구를 보여준다", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const machine = await openGacha(page, [90, 90]);
  const result = page.getByRole("dialog", { name: "케미 뽑기 결과" });
  await machine.getByRole("button", { name: "랜덤 케미 뽑기" }).click();
  await result.getByRole("button", { name: /캡슐을 톡/ }).click();
  await expect(result.getByText("공동 1위")).toBeVisible();
  await expect(result.getByRole("img", { name: "케미 1위 왕관" })).toBeVisible();
  const first = await result.getByRole("heading").innerText();
  await result.getByText("다시 뽑기").click();
  await result.getByRole("button", { name: /캡슐을 톡/ }).click();
  await expect(result.getByRole("heading")).not.toHaveText(first);
  await result.getByRole("button", { name: "닫기" }).click();
  await expect(result).not.toBeVisible();
});

for (const [score, title, stamp] of [
  [88, "환상의 조합", "한정판"],
  [76, "찰떡궁합", "품질보증"],
  [64, "설명서 필독", "조립필요"],
  [63, "환장의 조합", "취급주의"],
]) {
  test.skip("케미 뽑기 연출 " + title, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const machine = await openGacha(page, [score]);
    await machine.getByRole("button", { name: "랜덤 케미 뽑기" }).click();
    const result = page.getByRole("dialog", { name: "케미 뽑기 결과" });
    await result.getByRole("button", { name: /캡슐을 톡/ }).click();
    await expect(result.getByText(title, { exact: true })).toBeVisible();
    await expect(result.getByText(stamp, { exact: true })).toBeVisible();
    await expect(result.getByRole("meter", { name: "케미 점수" })).toHaveAttribute(
      "aria-valuenow",
      String(score),
    );
    await expect(result.getByText(String(score), { exact: true })).toBeVisible();
    await expect(result.getByRole("button", { name: "케미 자세히 보기" })).toBeInViewport();
  });
}

test.skip("케미 뽑기 왕관은 개봉한 전체 1위에게만 보여준다", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const machine = await openGacha(page, [99, 95]);
  const result = page.getByRole("dialog", { name: "케미 뽑기 결과" });
  const crown = result.getByRole("img", { name: "케미 1위 왕관" });
  await machine.getByRole("button", { name: "랜덤 케미 뽑기" }).click();
  for (let i = 0; i < 2; i++) {
    if (i) await result.getByText("다시 뽑기").click();
    const open = result.getByRole("button", { name: /캡슐을 톡/ });
    await expect(open).toBeVisible();
    await expect(crown).toHaveCount(0);
    await open.click();
    await expect(result.getByRole("heading")).toBeVisible();
    const meter = result.getByRole("meter", { name: "케미 점수" });
    if ((await meter.getAttribute("aria-valuenow")) === "99") {
      await expect(crown).toBeVisible();
    } else {
      await expect(meter).toHaveAttribute("aria-valuenow", "95");
      await expect(crown).toHaveCount(0);
    }
  }
});

test.skip("케미 뽑기 미션 링크는 선택한 질문을 캡슐 안에서만 공개한다", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const machine = await openGacha(page, [73]);
  await machine.getByRole("button", { name: "랜덤 케미 뽑기" }).click();
  const result = page.getByRole("dialog", { name: "케미 뽑기 결과" });
  const open = result.getByRole("button", { name: /캡슐을 톡/ });
  await expect(open).toBeVisible();
  await expect(result.getByText(/물어볼 질문/)).toHaveCount(0);
  await open.click();
  const question = result.getByText(/\?/);
  const first = await question.innerText();
  const next = result.getByRole("button", { name: "다른 질문" });
  await next.click();
  await expect(question).not.toHaveText(first);
  const chosen = await question.innerText();
  await result.getByRole("button", { name: "닫기" }).click();
  await machine.getByRole("button", { name: "선우 뽑기 결과 다시 보기" }).click();
  await expect(question).toHaveText(chosen);
  await expect(result.getByRole("heading")).toHaveText("선우님과의 케미");
  await expect(result.getByRole("meter")).toHaveAttribute("aria-valuenow", "73");
  const send = result.getByRole("button", { name: /질문 보내기/ });
  await send.click();
  const link = "http://127.0.0.1:4173/compatibility?mine=STORYMIN&friend=STORYFRI";
  await expect.poll(() => page.evaluate(() => window.copiedText)).toContain(link + "&mission=");
  const text = await page.evaluate(() => window.copiedText);
  expect(text).not.toContain(chosen);
  expect(text).toContain("나 케미 뽑기 돌렸는데 너 나옴ㅋㅋㅋ\n이거 답해줘 👇");
  await next.click();
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await send.click();
  await expect(result.getByRole("textbox")).toHaveValue(
    /STORYMIN&friend=STORYFRI&mission=\d{2,3}$/,
  );
  await page.goto(text.split("\n").at(-1));
  const received = page.getByRole("dialog", { name: "받은 케미 질문" });
  const pickedToy = received.getByRole("img", { name: "곰인형" });
  await expect(pickedToy).toHaveAttribute("src", /compatibility-bear-large/);
  await expect(received.getByText(chosen)).toHaveCount(0);
  await received.getByRole("button", { name: /지은님이 나를 뽑았어요/ }).click();
  await expect(pickedToy).toHaveAttribute("src", /compatibility-bear-large/);
  await expect(received.getByText(chosen)).toBeVisible();
  await expect(received.getByText(/지은님의 친구 1명 중/)).toBeVisible();
  await expect(
    received.getByRole("button", { name: /다른 질문|다시 뽑기|질문 보내기/ }),
  ).toHaveCount(0);
  await received.getByText("우리 케미 자세히 보기").click();
  await expect(received).not.toBeVisible();
  await expect(page.getByRole("main").getByText("친구와의 케미", { exact: true })).toBeVisible();
});

const missionPage = "/compatibility?mine=STORYMIN&friend=STORYFRI&mission=09";
test("받은 케미 미션에서 내 장난감 지도로 이동한다", async ({ page }) => {
  await seedMine(page);
  await page.goto(missionPage);
  await page.getByRole("button", { name: /캡슐을 톡/ }).click();
  await page.getByText("나도 친구 뽑으러 가기 →").click();
  await expect(page).toHaveURL("/result/STORYMIN#chemi-gacha");
  await expect(page.getByRole("region", { name: "장난감 지도" })).toBeInViewport();
});
test("받은 케미 미션에서 내 결과가 없으면 초대 테스트를 시작한다", async ({ page }) => {
  await page.goto(missionPage);
  await page.getByRole("button", { name: /캡슐을 톡/ }).click();
  await expect(page.getByText("우리 둘만 아는 제일 웃긴 기억은 뭐야?")).toBeVisible();
  await page.getByText("나도 친구 뽑으러 가기 →").click();
  await expect(page.getByRole("button", { name: "내 장난감 만들기" })).toBeVisible();
});
test("일반 링크와 잘못된 케미 미션 번호는 상세 페이지만 표시한다", async ({ page }) => {
  for (const suffix of ["", "&mission=08", "&mission=999"]) {
    await page.goto("/compatibility?mine=STORYMIN&friend=STORYFRI" + suffix);
    await expect(page.getByRole("main").getByText("친구와의 케미", { exact: true })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "받은 케미 질문" })).toHaveCount(0);
  }
});

test.skip("케미 뽑기 질문 100개를 중복 없이 뽑고 다음 회차로 넘어간다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const machine = await openGacha(page, [73]);
  await machine.getByRole("button", { name: "랜덤 케미 뽑기" }).click();
  const result = page.getByRole("dialog", { name: "케미 뽑기 결과" });
  await result.getByRole("button", { name: /캡슐을 톡/ }).click();
  const question = result.getByText(/\?/);
  const next = result.getByRole("button", { name: "다른 질문" });
  const seen = new Set();
  for (let i = 0; i < 100; i++) {
    const text = await question.innerText();
    expect(seen.has(text)).toBe(false);
    seen.add(text);
    await next.click();
    await expect(question).not.toHaveText(text);
  }
  expect(seen.has(await question.innerText())).toBe(true);
});

test("교체 전 케미 미션 링크와 새 밸런스 게임의 번호를 구분한다", async ({ page }) => {
  for (const [id, question] of [
    ["13", "나랑 공짜 해외여행인데"],
    ["102", "무인도에서 일주일 버티기!"],
    ["104", "우리 카톡이 가족 단톡방에"],
    ["148", "우리 카톡 전 국민한테"],
  ]) {
    await page.goto("/compatibility?mine=STORYMIN&friend=STORYFRI&mission=" + id);
    const dialog = page.getByRole("dialog", { name: "받은 케미 질문" });
    await dialog.getByRole("button", { name: /캡슐을 톡/ }).click();
    await expect(dialog.getByText(question)).toBeVisible();
  }
});

test.skip("뽑기 GA는 실제 노출, 개봉, 미션 변경, 복사 및 수신을 분리한다", async ({ page }) => {
  await recordAnalytics(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const machine = await openGacha(page, [73]);
  const events = () => page.evaluate(() => window.gaEvents);
  await expect
    .poll(async () => (await events()).filter(([n]) => n === "gacha_view").length)
    .toBe(1);
  await machine.getByRole("button", { name: "랜덤 케미 뽑기" }).click();
  const dialog = page.getByRole("dialog", { name: "케미 뽑기 결과" });
  const open = dialog.getByRole("button", { name: /캡슐을 톡/ });
  await expect(open).toBeVisible();
  expect((await events()).some(([n]) => n === "mission_view")).toBe(false);
  await open.click();
  await dialog.getByRole("button", { name: "다른 질문" }).click();
  await dialog.getByRole("button", { name: /질문 보내기/ }).click();
  const url = new URL((await page.evaluate(() => window.copiedText)).split("\n").at(-1));
  const id = url.searchParams.get("mission");
  const actions = (await events()).filter(([n]) => /^(gacha_|mission_|share_copy)/.test(n));
  expect(actions.map(([n]) => n)).toEqual([
    "gacha_view",
    "gacha_draw",
    "gacha_open",
    "mission_view",
    "mission_change",
    "mission_view",
    "mission_share",
    "share_copy_success",
  ]);
  expect(actions.every(([, p]) => p.gacha_owner === "own")).toBe(true);
  expect(actions.slice(-3).every(([, p]) => p.mission_id === id)).toBe(true);
  expect(actions[4][1].mission_id).not.toBe(id);
  await page.goto(url.href);
  await page.getByRole("button", { name: /캡슐을 톡/ }).click();
  await page.getByText("우리 케미 자세히 보기").click();
  const received = (await events()).filter(([n]) => n.startsWith("mission_"));
  expect(received.map(([n]) => n)).toEqual([
    "mission_landing",
    "mission_open",
    "mission_detail_click",
  ]);
  expect(
    received.every(([, p]) => p.source_detail === "mission_share" && p.mission_id === id),
  ).toBe(true);
});

test("공유 GA는 장난감 지도 초대 위치와 시스템 공유 취소를 분리한다", async ({ page }) => {
  await recordAnalytics(page);
  const machine = await openMap(page, [[81, "care"]]);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async () => {
        throw new DOMException("cancel", "AbortError");
      },
    }),
  );
  await machine.getByRole("button", { name: "내 장난감 지도 공유" }).click();
  await machine.getByRole("button", { name: "내 지도에 친구 추가하기" }).click();
  await page.getByRole("button", { name: "링크만 복사하기" }).click();
  const events = await page.evaluate(() => window.gaEvents);
  expect(events.map(([n]) => n)).toContain("share_system_cancel");
  expect(events.map(([n]) => n)).not.toContain("share_system_complete");
  expect(events.find(([n]) => n === "chemi_test_open")[1].event_label).toBe("케미지도");
  const receiver = await page.context().newPage();
  await page.evaluate(() => localStorage.removeItem("pakit-result-code"));
  await recordAnalytics(receiver);
  await receiver.goto(await page.evaluate(() => window.copiedText));
  await expect
    .poll(() =>
      receiver.evaluate(
        () => window.gaEvents.find(([n]) => n === "invite_landing")?.[1].source_detail,
      ),
    )
    .toBe("map_invite");
  await receiver.close();
});

test("공유 GA는 새 링크의 출처를 구분하고 새로고침과 내부 이동을 중복 집계하지 않는다", async ({
  page,
}) => {
  await recordAnalytics(page);
  for (const [path, event, detail] of [
    ["/result/STORYMIN?via=result", "result_share_landing", "result_share"],
    [
      "/compatibility?mine=STORYMIN&friend=STORYFRI&via=compatibility",
      "compatibility_share_landing",
      "compatibility_share",
    ],
    ["/result/STORYMIN?via=map#chemi-map", "chemi_map_landing", "map_share"],
    ["/?friend=STORYMIN&via=map", "chemi_map_invite_landing", "map_invite"],
    ["/result/STORYMIN?via=gacha#chemi-gacha", "gacha_landing", "gacha_share"],
  ]) {
    await page.goto(path);
    await expect
      .poll(() =>
        page.evaluate(
          (event) => window.gaEvents.filter(([n]) => n === event).map(([, p]) => p.source_detail),
          event,
        ),
      )
      .toEqual([detail]);
  }
  await page.reload();
  await expect(page.getByRole("region", { name: "장난감 지도" })).toBeVisible();
  expect(await page.evaluate(() => window.gaEvents.some(([n]) => n === "gacha_landing"))).toBe(
    false,
  );
});

test.skip("방문자의 뽑기와 미션 공유 GA는 남의 뽑기통으로 구분한다", async ({ page }) => {
  await recordAnalytics(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const machine = await openGacha(page, [82], false);
  await machine.getByRole("button", { name: "랜덤 케미 뽑기" }).click();
  const dialog = page.getByRole("dialog", { name: "케미 뽑기 결과" });
  await dialog.getByRole("button", { name: /캡슐을 톡/ }).click();
  await dialog.getByRole("button", { name: /질문 보내기/ }).click();
  expect(await page.evaluate(() => window.copiedText)).toContain(
    "mine=STORYMIN&friend=STORYFRI&mission=",
  );
  const events = await page.evaluate(() => window.gaEvents);
  for (const action of [
    "gacha_view",
    "gacha_draw",
    "gacha_open",
    "mission_view",
    "mission_share",
    "share_copy_success",
  ]) {
    expect(events.find(([n]) => n === action)?.[1].gacha_owner, action).toBe("other");
  }
});

test("단톡방은 카카오 전송 확인 전에는 잠기고 서버에서 공개한 만큼만 열린다", async ({ page }) => {
  await seedMine(page);
  await recordAnalytics(page);
  await page.addInitScript(() => {
    window.sends = [];
    window.Kakao = {
      init: (key) => (window.key = key),
      isInitialized: () => !!window.key,
      Share: { sendDefault: (options) => window.sends.push(options) },
    };
  });
  await page.goto("/result/STORYMIN");
  const chat = page.locator("#friend-chat");
  const title = chat.getByRole("heading", { name: /지은님 없는 단톡방,\s*친구들은 뭐라고 할까\?/ });
  await expect(title).toBeVisible();
  await expect(chat.locator("xpath=preceding-sibling::*[1]")).toContainText("내 결과지 공유");
  await expect(page.locator("#friend-chat + #personal-offer")).toBeVisible();
  expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const button = chat.getByRole("button", { name: /카카오톡으로 공유/ });
  await expect(chat.getByRole("img")).toHaveCount(3);
  await button.click();
  await button.click();
  const calls = await page.evaluate(() => window.sends);
  expect(calls[0].serverCallbackArgs.pakit_result).toBe("STORYMIN");
  expect(calls[0].serverCallbackArgs.pakit_share).not.toBe(calls[1].serverCallbackArgs.pakit_share);
  const url = "http://127.0.0.1:4173/?friend=STORYMIN&via=friend_chat";
  const link = { webUrl: url, mobileWebUrl: url };
  expect(calls[0]).toMatchObject({
    objectType: "feed",
    content: {
      title: "나랑 케미 한 번 봐줄래?",
      description: "3분이면 지은님과의 케미 점수를 알 수 있어요.",
      imageUrl: expect.stringMatching(
        /^http:\/\/127\.0\.0\.1:4173\/api\/og\/invite\?code=STORYMIN&v=4(&theme=xmas)?$/,
      ),
      imageWidth: 1200,
      imageHeight: 630,
      link,
    },
    buttons: [{ title: "우리 케미 확인하기", link }],
  });
  await expect(chat.getByRole("img")).toHaveCount(3);
  for (let count = 1; count <= 3; count++) {
    if (count > 1) await button.click();
    await page.evaluate((n) => {
      localStorage.setItem(
        "mock-credited:" + window.sends.at(-1).serverCallbackArgs.pakit_share,
        "1",
      );
      localStorage.setItem("mock-chat:/api/results/STORYMIN/friend-chat", String(n));
    }, count);
    if (count > 1) await chat.getByText("공유 결과 다시 확인").click();
    await expect(chat.locator("li p")).toHaveCount(count + 1);
  }
  const names = await page.evaluate(() => window.gaEvents.map(([n]) => n));
  expect(names.filter((n) => n === "friend_chat_view")).toHaveLength(1);
  expect(names.filter((n) => n === "friend_chat_kakao_attempt")).toHaveLength(4);
  expect(names.filter((n) => n === "friend_chat_kakao_success")).toHaveLength(3);
  expect(names.filter((n) => n === "share")).toHaveLength(3);
  expect(names.filter((n) => n === "friend_chat_complete")).toHaveLength(1);
  await page.reload();
  await expect(chat.locator("li p")).toHaveCount(4);
  await expect(chat.getByRole("button")).toHaveCount(0);
  expect(
    await page.evaluate(() => window.gaEvents.some(([n]) => n === "friend_chat_kakao_success")),
  ).toBe(false);
});

test("단톡방 미리보기에서 공유 취소 후에는 그대로, 전송 확인 후 한 줄만 공개", async ({ page }) => {
  await seedMine(page);
  await recordAnalytics(page);
  await page.goto("/result/STORYMIN");
  const chat = page.locator("#friend-chat");
  const button = chat.getByRole("button", { name: /카카오톡으로 공유/ });
  page.once("dialog", (d) => d.dismiss());
  await button.click();
  await chat.getByText("공유 결과 다시 확인").click();
  await expect(chat.getByRole("img")).toHaveCount(3);
  expect(
    await page.evaluate(() => window.gaEvents.some(([n]) => n === "friend_chat_kakao_success")),
  ).toBe(false);
  page.once("dialog", (d) => d.accept());
  await button.click();
  await expect(chat.getByRole("img")).toHaveCount(2);
});

test("다른 사람의 결과에는 단톡방을 표시하지 않는다", async ({ page }) => {
  await openMap(page, [[90, "care"]], false);
  await expect(page.locator("#friend-chat")).toHaveCount(0);
});

test("카카오 단톡방 GA는 초대 유입과 시작을 구분하고 로그인 복귀에도 유지한다", async ({
  page,
}) => {
  await recordAnalytics(page);
  await page.goto("/?friend=STORYFRI&via=friend_chat");
  await page.getByRole("button", { name: "테스트하고 케미 보기", exact: true }).click();
  await expectIntroPreview(page);
  const events = await page.evaluate(() => window.gaEvents);
  for (const event of ["invite_landing", "friend_chat_invite_landing", "test_start"]) {
    expect(events.filter(([n]) => n === event)).toEqual([
      [
        event,
        expect.objectContaining({ funnel_source: "invite", source_detail: "friend_chat_invite" }),
      ],
    ]);
  }
  expect(JSON.stringify(events)).not.toContain("STORYFRI");
  await page.evaluate(async () => {
    const { trackEvent } = await import("/src/lib/google-analytics/index.ts");
    const { GA_EVENTS } = await import("/src/lib/google-analytics/event.ts");
    trackEvent(GA_EVENTS.QUESTION.SUBMIT_COMPLETE);
  });
  expect(
    await page.evaluate(() => window.gaEvents.filter(([n]) => n === "friend_chat_invite_complete")),
  ).toHaveLength(1);
  await page.goto("/?friend=STORYFRI&restore=1");
  await expect
    .poll(() =>
      page.evaluate(() => window.gaEvents.find(([n]) => n === "page_view")?.[1].source_detail),
    )
    .toBe("friend_chat_invite");
  expect(
    await page.evaluate(() => window.gaEvents.some(([n]) => n === "friend_chat_invite_landing")),
  ).toBe(false);
});

test("카카오 단톡방 GA는 앱 전환 후 재접속 시 서버가 인정한 해제만 한 번 센다", async ({
  page,
}) => {
  await seedMine(page);
  await recordAnalytics(page);
  await page.goto("/result/STORYMIN");
  const chat = page.locator("#friend-chat");
  page.once("dialog", (d) => d.dismiss());
  await chat.getByRole("button", { name: /카카오톡으로 공유/ }).click();
  await page.evaluate(() =>
    localStorage.setItem("mock-chat:/api/results/STORYMIN/friend-chat", "1"),
  );
  await page.reload();
  await expect(chat.getByRole("img")).toHaveCount(2);
  expect(
    await page.evaluate(() => window.gaEvents.some(([n]) => n === "friend_chat_kakao_success")),
  ).toBe(false);
  await page.evaluate(() => {
    const id = localStorage.getItem("pakit:chat-pending:STORYMIN").split(":")[1];
    localStorage.setItem("mock-credited:" + id, "1");
  });
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.gaEvents
          .filter(([n]) => n === "friend_chat_kakao_success")
          .map(([, p]) => p.event_label),
      ),
    )
    .toEqual(["1"]);
  await page.reload();
  await expect(chat.getByRole("img")).toHaveCount(2);
  expect(
    await page.evaluate(() => window.gaEvents.some(([n]) => n === "friend_chat_kakao_success")),
  ).toBe(false);
});
