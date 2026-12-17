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

test("결과지 코드 UI를 제거해도 결과 공유와 케미 초대 링크는 복사한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN");
  await page.getByRole("button", { name: "↗ 내 결과지 공유", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/result/STORYMIN");
  await expect(page.locator("body")).not.toContainText("코드");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "친구에게 보낼 문구" })).toHaveValue(
    /friend=STORYMIN/,
  );
  await page.getByRole("button", { name: "링크만 복사하기", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/?friend=STORYMIN");
});

test("친구 초대 링크는 미리보기와 테스트 시작으로 이어진다", async ({ page }) => {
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
  const resultButtons = page.getByRole("button", { name: "결과지 보기", exact: true });
  await expect(resultButtons).toHaveCount(2);
  await resultButtons.nth(0).click();
  await expect(page).toHaveURL("/result/STORYMIN");

  await page.goto(compatibilityUrl);
  await page.getByRole("button", { name: "결과지 보기", exact: true }).nth(1).click();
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
    await page.getByRole("button", { name: "↗ 이 결과지 공유", exact: true }).click();
    await expect
      .poll(() => page.evaluate(() => window.copiedText))
      .toBe("http://127.0.0.1:4173/result/STORYFRI");

    await page.getByRole("button", { name: "선우님과 내 케미 보기", exact: true }).click();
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
  const start = page.getByRole("button", { name: "선우님과 케미 보기", exact: true });
  await expect(start).toBeVisible();
  await expect(
    page.getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "↗ 이 결과지 공유", exact: true })).toBeVisible();
  await start.click();
  await expect(page.getByRole("button", { name: "카카오 로그인", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "새로 테스트하기", exact: true }).click();
  await expect(page).toHaveURL("/?friend=STORYFRI&start=1");
  await expect(page.getByText("선우님이 함께 케미를 보고 싶어 해요")).toHaveCount(0);
});

test("내 결과 없이 기본 친구 결과지를 열면 친구 기준의 케미와 결과 공유를 안내한다", async ({
  page,
}) => {
  await page.goto("/result/STORYFRI");
  await expect(page.getByText("선우님과 나의 케미를 알아볼까요?", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "선우님과 케미 보기", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "↗ 이 결과지 공유", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/result/STORYFRI");
});

test("초대한 친구의 결과지에서는 저장된 내 결과와 친구의 케미를 조회한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYFRI?friend=STORYFRI");
  await page.getByRole("button", { name: "선우님과 내 케미 보기", exact: true }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
});

test("내 초대 링크로 내 결과지를 보면 자기 자신과의 케미 버튼을 보여주지 않는다", async ({
  page,
}) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN?friend=STORYMIN");
  await expect(
    page.getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "지은님과 케미 보기", exact: true })).toHaveCount(
    0,
  );
});

test("초대받아 테스트를 마친 내 결과지에서는 기존 케미 확인을 유지한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN?friend=STORYFRI");
  await expect(page.getByText("선우님과 나의 케미를 확인해볼까요?", { exact: true })).toBeVisible();
  await expect(page.getByText("두 사람의 결과가 모두 준비됐어요.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "선우님과 케미 바로 확인", exact: true }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
});

test("초대받아 테스트를 마친 결과지에서 다시 테스트하면 초대를 유지하고 새 테스트를 시작한다", async ({
  page,
}) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN?friend=STORYFRI");
  await page.getByRole("button", { name: "테스트 하기", exact: true }).click();
  await expect(page).toHaveURL("/?start=1&friend=STORYFRI");
  await expect(
    page.getByText("안녕하세요! 저는 당신만의 장난감을", { exact: false }),
  ).toBeVisible();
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

test("친구 결과지의 케미 보기 팝업에서 로그인해 보관한 결과로 바로 본다", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("pakit-auth-mock-linked", JSON.stringify(["STORYMIN"]));
  });
  await page.goto("/result/STORYFRI?friend=STORYFRI");
  await page.getByRole("button", { name: "선우님과 내 케미 보기", exact: true }).click();
  await page.getByRole("button", { name: "카카오 로그인", exact: true }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYMIN&friend=STORYFRI");
});

test("케미 이력이 없는 내 결과에도 빈 관계 진열장과 초대 팝업을 보여준다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/result/STORYMIN");
  await expect(page.getByText("지은님의 관계 진열장", { exact: true })).toBeVisible();
  await expect(
    page.getByText("친구와 케미를 보면 이곳에 하나씩 모여요", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "친구에게 케미 테스트 공유하기", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "친구에게 보낼 문구" })).toHaveValue(
    /friend=STORYMIN/,
  );
});

test("초대한 친구의 빈 진열장에서는 그 친구와 케미를 보는 흐름으로 연결한다", async ({ page }) => {
  await page.goto("/result/STORYFRI?friend=STORYFRI");
  await page.getByRole("button", { name: "선우님과 케미 보기", exact: true }).click();
  await expect(page.getByRole("button", { name: "새로 테스트하기", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "카카오 로그인", exact: true })).toBeVisible();
});

test("점수 아래에서 현재 보는 사람의 대표 결과로 새 친구를 초대한다", async ({ page }) => {
  await seedMine(page);
  await page.goto("/compatibility?mine=STORYFRI&friend=STORYMIN");
  await expect(page.getByText("82점 넘을 것 같은 친구 있어?")).toBeVisible();
  await page.getByRole("button", { name: /케미 도전장 보내기/ }).click();
  await expect(page.getByRole("textbox", { name: "친구에게 보낼 문구" })).toHaveValue(
    /누가 1등인지 궁금함 👀\nhttp:\/\/127\.0\.0\.1:4173\/\?friend=STORYMIN$/,
  );
});

test("내 결과가 없으면 점수 아래에 재초대 버튼이 없다", async ({ page }) => {
  await page.goto("/compatibility?mine=STORYMIN&friend=STORYFRI");
  await expect(page.getByText("나도 테스트하고 케미 보기", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /케미 도전장 보내기/ })).toHaveCount(0);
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

async function seedQuestions(page) {
  const { assessment_version } = JSON.parse(
    readFileSync(
      new URL("../src/constants/assessment-identifiers.v1.json", import.meta.url),
      "utf8",
    ),
  );
  await page.addInitScript((version) => {
    if (localStorage.getItem(`pakit-test-${version}`)) return;
    localStorage.setItem(
      `pakit-test-${version}`,
      JSON.stringify({
        state: { nickname: "지은", answers: {}, mbti: {} },
        version: 0,
      }),
    );
  }, assessment_version);
}

test("단일 선택은 자동 진행하고 돌아가서 같은 답을 다시 누를 수 있다", async ({ page }) => {
  await seedQuestions(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/test/1?friend=STORYFRI");
  const first = page.getByRole("button", { name: "결정이 필요할 때" });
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
