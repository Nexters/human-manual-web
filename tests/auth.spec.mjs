import { recordAnalytics } from "./recordAnalytics.mjs";
import { test, expect } from "@playwright/test";

async function seed(page, { codes = [], scenario = "", loggedIn = false } = {}) {
  await page.addInitScript(
    ({ codes, scenario, loggedIn }) => {
      if (sessionStorage.getItem("auth-test-seeded")) return;
      sessionStorage.setItem("auth-test-seeded", "1");
      if (scenario) sessionStorage.setItem("pakit-auth-mock-scenario", scenario);
      if (loggedIn) sessionStorage.setItem("pakit-auth-mock-session", "1");
      codes.forEach((code, index) => {
        localStorage.setItem(
          index === 0 ? "pakit-result-code" : `pakit-test-e2e-${index}`,
          JSON.stringify({ state: { resultCode: code }, version: 0 }),
        );
      });
    },
    { codes, scenario, loggedIn },
  );
}
// 로그인 상태와 로그아웃 버튼은 전체 메뉴 안의 계정 영역에 있다.
async function openMenu(page) {
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  return page.getByRole("dialog");
}
async function closeMenu(page) {
  await page.getByRole("button", { name: "메뉴 닫기" }).click();
}
async function expectLoggedIn(page) {
  const menu = await openMenu(page);
  await expect(menu.getByRole("button", { name: "로그아웃", exact: true })).toBeVisible();
  await closeMenu(page);
}
async function login(page) {
  await page.getByRole("button", { name: "카카오 로그인", exact: true }).click();
  // 목업 로그인도 /auth/complete 를 거쳐 원래 화면으로 다시 불러온다. 돌아온 뒤에 메뉴를 연다.
  await page.waitForURL(/\/auth\/complete$/);
  await page.waitForURL((url) => url.pathname !== "/auth/complete");
  await expectLoggedIn(page);
}
async function logout(page) {
  const menu = await openMenu(page);
  await menu.getByRole("button", { name: "로그아웃", exact: true }).click();
  await expect(menu.getByRole("button", { name: "카카오 로그인", exact: true })).toBeVisible();
  await closeMenu(page);
}
async function linked(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("pakit-auth-mock-linked") || "[]"));
}

test.beforeEach(async ({ page }) => {
  const productionRequests = [];
  page.on("request", (request) => {
    if (request.url().startsWith("https://api.pakit.kr/")) productionRequests.push(request.url());
  });
  await page.route("https://api.pakit.kr/**", (route) => route.abort());
  page.on("close", () => expect(productionRequests).toEqual([]));
});

test("비로그인 목록은 안내하며 기존 결과는 로그인 없이 조회한다", async ({ page }) => {
  await page.goto("/my/results");
  await expect(page.getByRole("heading", { name: "보관된 결과가 없어요" })).toBeVisible();
  await expect(page.getByText("로그인하면 결과와 친구 케미를")).toBeVisible();
  await expect(page.getByRole("button", { name: "카카오 로그인", exact: true })).toBeVisible();
  await page.goto("/my/compatibilities");
  await expect(page.getByRole("heading", { name: "먼저 내 장난감이 필요해요" })).toBeVisible();
  await expect(page.getByRole("button", { name: "카카오 로그인", exact: true })).toBeVisible();
  await page.goto("/result/STORYMIN");
  await expect(page.getByText("결과를 불러오지 못했어요")).toHaveCount(0);
  await expect(page.getByText("지은", { exact: false }).first()).toBeVisible();
});

test("로그인 → 모든 로컬 코드 중복 제거/거절 → 원래 URL 복귀 → 목록 매핑", async ({ page }) => {
  await seed(page, { codes: ["STORYMIN", "STORYMIN", "STORYFRI", "BADCODE1"] });
  // 내 케미는 대표 결과를 기준으로 짝을 보여준다. 연결 순서에 기대지 않게 대표를 정해둔다.
  await page.addInitScript(() => localStorage.setItem("pakit-auth-mock-primary", "STORYMIN"));
  await page.goto("/my/results?source=local#saved");
  await login(page);
  await expect(page).toHaveURL(/\/my\/results\?source=local#saved$/);
  expect((await linked(page)).sort()).toEqual(["STORYFRI", "STORYMIN"]);
  expect(await page.evaluate(() => sessionStorage.getItem("auth_return_to"))).toBeNull();
  // 대표 결과는 크게, 나머지는 "다른 결과도 보기" 안에 접혀 있다. 카드를 누르면 그 결과로 간다.
  const openCard = async (name) => {
    if (!(await page.locator("details[open]").count())) {
      await page.getByText("다른 결과도 보기").click();
    }
    await page.getByRole("article", { name }).getByRole("button").first().click();
  };
  await openCard(/지은/);
  await expect(page).toHaveURL(/\/result\/STORYMIN$/);
  await page.goBack();
  await openCard(/선우/);
  await expect(page).toHaveURL(/\/result\/STORYFRI$/);
  await page.goBack();
  await page.getByRole("tab", { name: "내 케미", exact: true }).click();
  await page.getByRole("button", { name: /선우님.*82/ }).click();
  await expect(page).toHaveURL(/\/compatibility\?mine=STORYMIN&friend=STORYFRI$/);
  await page.goBack();
  await page.screenshot({
    path: "test-results/auth-my-compatibilities.png",
    animations: "disabled",
  });
});

test("보관 모달의 나중에 선택은 비로그인을 유지하고 카카오 버튼은 결과로 복귀한다", async ({
  page,
}) => {
  await seed(page, { codes: ["STORYMIN"] });
  await page.goto("/result/STORYMIN?source=modal#save");
  const save = page.getByRole("button", { name: "계정에 결과 보관하기", exact: true });
  await expect(page.getByRole("dialog", { name: "이 결과를 계정에 보관할까요?" })).toBeVisible();
  await page.screenshot({ path: "test-results/auth-save-modal.png", animations: "disabled" });
  await page.getByRole("button", { name: "나중에 할게요" }).click();
  expect(await linked(page)).toEqual([]);
  await save.click();
  await page.getByRole("button", { name: "카카오 로그인" }).click();
  await expect(page).toHaveURL(/\/result\/STORYMIN\?source=modal#save$/);
  await expect(save).toHaveCount(0);
  expect(await linked(page)).toEqual(["STORYMIN"]);
});

test("로그아웃은 목록과 인증을 초기화하며 로컬 결과 코드와 진행 정보는 보존한다", async ({
  page,
}) => {
  await seed(page, { codes: ["STORYMIN", "STORYFRI"] });
  await page.goto("/my/results");
  await login(page);
  // 대표가 아닌 결과는 "다른 결과도 보기" 안에 접혀 있다.
  await page.getByText("다른 결과도 보기").click();
  await expect(page.getByRole("article", { name: /지은/ })).toBeVisible();
  await expect(page.getByRole("article", { name: /선우/ })).toBeVisible();
  const before = await page.evaluate(() => ({
    result: localStorage.getItem("pakit-result-code"),
    test: localStorage.getItem("pakit-test-e2e-1"),
  }));
  await logout(page);
  // 계정 목록은 사라지고, 이 브라우저에 남은 결과 하나만 로그인 안내와 함께 보인다.
  await expect(page.getByRole("button", { name: "카카오 로그인", exact: true })).toBeVisible();
  await expect(page.getByRole("article", { name: /선우/ })).toHaveCount(0);
  await expect(page.getByRole("article", { name: /지은/ })).toBeVisible();
  await expect(
    page.getByText("로그인하지 않으면 브라우저 기록과 함께 결과가 사라질 수 있어요."),
  ).toBeVisible();
  const after = await page.evaluate(() => ({
    result: localStorage.getItem("pakit-result-code"),
    test: localStorage.getItem("pakit-test-e2e-1"),
  }));
  expect(after).toEqual(before);
  await page.reload();
  await expect(page.getByRole("button", { name: "카카오 로그인", exact: true })).toBeVisible();
  await login(page);
  expect((await linked(page)).sort()).toEqual(["STORYFRI", "STORYMIN"]);
});

test("저장된 결과가 없으면 로그인 후 빈 목록을 표시한다", async ({ page }) => {
  await page.goto("/my/results");
  await login(page);
  expect(await linked(page)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("pakit-auth-mock-linked"))).toBeNull();
  await expect(page.getByRole("heading", { name: "보관된 결과가 없어요" })).toBeVisible();
  await expect(page.getByText("테스트를 완료하면 결과가")).toBeVisible();
  await expect(page.getByRole("button", { name: "테스트 시작하기", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "카카오 로그인", exact: true })).toHaveCount(0);
});

test("결제 내역은 로그인 후 복귀하고 최신 결제와 한국 날짜를 표시한다", async ({ page }) => {
  await page.goto("/my/payments");
  await expect(page.getByText("로그인하면 결제 내역을 확인할 수 있어요.")).toBeVisible();
  await expect(page.getByRole("list", { name: "결제 완료 주문" })).toHaveCount(0);
  await page.getByRole("button", { name: "카카오 로그인", exact: true }).click();
  await expect(page).toHaveURL(/\/my\/payments$/);
  const orders = page.getByRole("list", { name: "결제 완료 주문" }).getByRole("listitem");
  await expect(orders).toHaveCount(2);
  await expect(orders.nth(0)).toContainText("PKT-1019-87MS");
  await expect(orders.nth(0)).toContainText("2026. 10. 19.");
  await expect(orders.nth(0)).toContainText("₩990");
  await expect(orders.nth(1)).toContainText("PKT-1012-42AB");
  await expect(page.getByRole("link", { name: "결제 내역", exact: true }).first()).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.screenshot({ path: "test-results/payment-history.png", animations: "disabled" });
  await page.getByRole("button", { name: "메뉴 열기" }).click();
  await page.getByRole("button", { name: "로그아웃", exact: true }).click();
  await page.getByRole("button", { name: "메뉴 닫기" }).click();
  await expect(orders).toHaveCount(0);
  await expect(page.getByText("로그인하면 결제 내역을 확인할 수 있어요.")).toBeVisible();
});

test("결제 내역의 빈 상태, 오류 재시도, 세션 만료를 처리한다", async ({ page }) => {
  await seed(page, { loggedIn: true, scenario: "payments-empty" });
  await page.goto("/my/payments");
  await expect(page.getByText("아직 결제 내역이 없어요.")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "테스트 시작하기", exact: true }).first(),
  ).toHaveAttribute("href", "/?start=1");
  await page.evaluate(() => sessionStorage.setItem("pakit-auth-mock-scenario", "payments-failure"));
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("결제 내역을 불러오지 못했어요.");
  await page.evaluate(() => sessionStorage.removeItem("pakit-auth-mock-scenario"));
  await page.getByRole("button", { name: "다시 시도" }).click();
  await expect(
    page.getByRole("list", { name: "결제 완료 주문" }).getByRole("listitem"),
  ).toHaveCount(2);
  await page.evaluate(() => sessionStorage.setItem("pakit-auth-mock-scenario", "payments-expired"));
  await page.reload();
  await expect(page.getByText("로그인하면 결제 내역을 확인할 수 있어요.")).toBeVisible();
  await expect(page.getByRole("list", { name: "결제 완료 주문" })).toHaveCount(0);
});

test("프리미엄 결과는 로그인 후 구매 목록과 빈 상태를 보여준다", async ({ page }) => {
  await page.goto("/my/premium");
  await expect(page.getByText("로그인하면 구매한 프리미엄 결과를 확인할 수 있어요.")).toBeVisible();
  await page.getByRole("button", { name: "카카오 로그인", exact: true }).click();
  await expect(page).toHaveURL(/\/my\/premium$/);
  await expect(
    page.getByRole("list", { name: "구매한 프리미엄 결과" }).getByRole("listitem"),
  ).toHaveCount(2);
  await expect(page.getByRole("link", { name: "리포트 다시 보기" })).toHaveAttribute(
    "href",
    "/my/premium/PKT-1019-87MS",
  );
  await expect(page.getByRole("link", { name: "설명서 만들기" })).toHaveAttribute(
    "href",
    "/my/premium/PKT-1012-42AB",
  );
  const firstPurchase = page
    .getByRole("list", { name: "구매한 프리미엄 결과" })
    .getByRole("listitem")
    .first();
  await expect(firstPurchase.getByText("지은", { exact: true })).toBeVisible();
  await expect(firstPurchase.getByText("선우", { exact: true })).toBeVisible();
  await expect(firstPurchase.getByText("여자", { exact: true })).toBeVisible();
  await expect(firstPurchase.getByText("남자", { exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/premium-results.png", animations: "disabled" });
  await page.evaluate(() => sessionStorage.setItem("pakit-auth-mock-scenario", "payments-empty"));
  await page.reload();
  await expect(page.getByText("아직 구매한 결과가 없어요.")).toBeVisible();
});

test("프리미엄 결과는 결제 세션 없이 직접 열고 새로고침해도 복원한다", async ({ page }) => {
  await seed(page, { loggedIn: true });
  await page.goto("/my/premium/PKT-1019-87MS");
  await expect(page.getByText("함께 맞춰가는 우리만의 리듬", { exact: true })).toBeVisible();
  await expect(page.getByText("서로 다른 속도를 이해하는 두 사람이에요.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("함께 맞춰가는 우리만의 리듬", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "뒤로가기" }).click();
  await expect(page).toHaveURL(/\/my\/premium$/);
  await page.getByRole("link", { name: "설명서 만들기" }).click();
  await expect(page.getByText("함께 맞춰가는 우리만의 리듬", { exact: true })).toBeVisible();
});

test("프리미엄 결과 불러오기 실패와 잘못된 주문을 처리한다", async ({ page }) => {
  await seed(page, { loggedIn: true, scenario: "premium-failure" });
  await page.goto("/my/premium/PKT-1019-87MS");
  await expect(page.getByRole("alert")).toContainText("구매한 결과를 불러오지 못했어요.");
  await page.evaluate(() => sessionStorage.removeItem("pakit-auth-mock-scenario"));
  await page.getByRole("button", { name: "다시 시도" }).click();
  await expect(page.getByText("함께 맞춰가는 우리만의 리듬", { exact: true })).toBeVisible();
  await page.goto("/my/premium/unknown-order");
  await expect(page.getByRole("alert")).toContainText("구매한 결과를 불러오지 못했어요.");
});

test("결과 동기화 서버 오류도 로그인 성공과 화면 복귀를 막지 않는다", async ({ page }) => {
  await seed(page, { codes: ["STORYMIN"], scenario: "sync-failure" });
  await page.goto("/my/results?source=failure");
  await login(page);
  await expect(page).toHaveURL(/\/my\/results\?source=failure$/);
  expect(await linked(page)).toEqual([]);
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("pakit-result-code")).state.resultCode,
    ),
  ).toBe("STORYMIN");
});

test("로그인 확인 실패는 결과 동기화 없이 재로그인 화면을 표시한다", async ({ page }) => {
  await seed(page, { codes: ["STORYMIN"], scenario: "login-failure" });
  await page.goto("/my/results");
  await page.getByRole("button", { name: "카카오 로그인", exact: true }).click();
  await expect(page).toHaveURL(/\/auth\/complete$/);
  await expect(page.getByRole("button", { name: "카카오 로그인" })).toBeVisible();
  expect(await linked(page)).toEqual([]);
});

test("로그아웃 실패는 인증 및 결과 목록을 유지하고 오류를 안내한다", async ({ page }) => {
  await seed(page, { codes: ["STORYMIN"], scenario: "logout-failure" });
  await page.goto("/my/results");
  await login(page);
  const menu = await openMenu(page);
  await menu.getByRole("button", { name: "로그아웃", exact: true }).click();
  await expect(page.getByText("로그아웃하지 못했어요. 다시 시도해 주세요.")).toBeVisible();
  await expect(menu.getByRole("button", { name: "로그아웃", exact: true })).toBeVisible();
  await closeMenu(page);
  await expect(page.getByRole("article", { name: /지은/ })).toBeVisible();
});

test("결제할 수 없는 이전 결과는 서버 안내를 표시하고 결제 화면에 머문다", async ({ page }) => {
  await seed(page, {
    codes: ["STORYMIN"],
    scenario: "payment-mine-retest",
    loggedIn: true,
  });
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "pakit:gender-selection:STORYMIN:STORYFRI",
      JSON.stringify({ mineGender: "여자", partnerGender: "남자" }),
    );
  });
  await page.goto("/compatibility/checkout?mine=STORYMIN&friend=STORYFRI");
  await page.locator("#terms-agreement").check();
  await page.locator("#immediate-provision-agreement").check();
  await page.getByRole("button", { name: "990원 카카오페이로 결제하기" }).click();

  await expect(
    page.getByText(
      "내 결과는 이전 버전이라 유료 분석에 사용할 수 없습니다. 새 테스트를 진행해주세요.",
    ),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/compatibility\/checkout/);
});

test("로그인한 새 테스트 제출은 계정에 연결되며 비로그인 제출도 가능하다", async ({ page }) => {
  await seed(page, { loggedIn: true });
  await page.goto("/my/results");
  await expectLoggedIn(page);
  const result = await page.evaluate(async () => {
    const { submitAssessment } = await import("/src/api/assessment.ts");
    return submitAssessment({
      participant: { nickname: "새 닉네임" },
      answers: [],
      mbti: "ENFP",
      assessment_version: "mock",
    });
  });
  expect(await linked(page)).toEqual([result.result_code]);
  await expect(page.getByRole("article", { name: /새 닉네임/ })).toBeVisible();
  await logout(page);
  const anonymous = await page.evaluate(async () => {
    const { submitAssessment } = await import("/src/api/assessment.ts");
    return submitAssessment({
      participant: { nickname: "비회원" },
      answers: [],
      mbti: "ENFP",
      assessment_version: "mock",
    });
  });
  expect(anonymous.participant.nickname).toBe("비회원");
  expect(await linked(page)).toEqual([result.result_code]);
});

for (const entry of ["card", "intro"]) {
  test("설명서 입력 및 결제 경로와 GA " + entry, async ({ page }) => {
    await seed(page, { codes: ["STORYMIN"], loggedIn: true });
    // STORYFRI는 이전 버전 결과라 결제할 수 없다. 결제할 수 있는 친구 결과를 하나 둔다.
    await page.addInitScript(() => {
      localStorage.setItem(
        "pakit-auth-mock-submissions",
        JSON.stringify([{ result_code: "STORYPAL", nickname: "선우" }]),
      );
    });
    await recordAnalytics(page);
    await page.goto("/compatibility?mine=STORYMIN&friend=STORYPAL");
    await expect(page.getByText(/님의 작동 방식$|^함께 있을 때 기억해주세요$/)).toHaveText([
      "지은님과 선우님의 작동 방식",
      "함께 있을 때 기억해주세요",
    ]);
    if (entry === "intro") {
      await page.getByRole("button", { name: "서로에게 해줄 말 이어서 보기" }).first().click();
      await expect(page).toHaveURL(/report\/intro/);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    const card = page
      .locator("section")
      .filter({
        has: page.getByRole("button", { name: "맞춤 관계 설명서 열기" }),
      })
      .last();
    for (const question of [
      "왜 같은 상황을 서로 다르게 받아들일까요?",
      "서운함이 반복될 때 어디서 멈춰야 할까요?",
      "서로에게 어떤 말과 행동이 가장 잘 닿을까요?",
    ]) {
      await expect(card.getByText(question, { exact: true })).toBeVisible();
    }
    await expect(card.getByText("990원", { exact: true })).toBeVisible();
    await expect(card.getByText(/오픈 특가|이런 상황이 종종/)).toHaveCount(0);
    await page.getByRole("button", { name: "맞춤 관계 설명서 열기" }).click();
    await expect(page).toHaveURL(entry === "card" ? /compatibility\?mine=/ : /report\/intro/);
    const sheet = page.getByRole("dialog", { name: "두 분에 대해 알려주세요" });
    await expect(sheet).toBeVisible();
    const next = sheet.getByRole("button", { name: "다음" });
    await expect(next).toBeDisabled();

    await sheet
      .getByRole("region", { name: "지은님의 성별" })
      .getByRole("button", { name: "여자" })
      .click();
    await sheet
      .getByRole("region", { name: "선우님의 성별" })
      .getByRole("button", { name: "남자" })
      .click();
    // 성별만으로는 넘어갈 수 없고, 두 사람의 관계까지 골라야 한다. 고민은 선택이다.
    await expect(next).toBeDisabled();
    await sheet
      .getByRole("region", { name: "두 사람의 관계" })
      .getByRole("button", { name: "썸·연인" })
      .click();
    await next.click();

    await expect(page).toHaveURL(/\/compatibility\/checkout\?mine=STORYMIN&friend=STORYPAL/);
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.gaEvents
            .filter(([n]) =>
              /^relationship_guide_(intro_view|intro_click|input_open|gender_complete|login_start|login_complete|checkout_view)$/.test(
                n,
              ),
            )
            .map(([n, p]) => [n, p.concern_length_bucket ?? null, p.guide_entry ?? null]),
        ),
      )
      .toEqual([
        ...(entry === "intro"
          ? [
              ["relationship_guide_intro_view", null, null],
              ["relationship_guide_intro_click", null, null],
            ]
          : []),
        ["relationship_guide_input_open", null, entry],
        ["relationship_guide_gender_complete", "0", entry],
        ["relationship_guide_checkout_view", "0", entry],
      ]);
    const steps = await page.evaluate(() =>
      window.gaEvents.filter(([name]) => name === "begin_checkout"),
    );
    expect(steps).toEqual([
      [
        "begin_checkout",
        expect.objectContaining({
          product_code: "romantic-report-v1",
          value: 990,
          relationship_kind: "romantic",
        }),
      ],
    ]);
    expect(JSON.stringify(await page.evaluate(() => window.gaEvents))).not.toMatch(
      /STORYMIN|STORYPAL/,
    );
    expect(
      await page.evaluate(() => sessionStorage.getItem("pakit:gender-selection:STORYMIN:STORYPAL")),
    ).toBe(
      JSON.stringify({
        mineGender: "여자",
        partnerGender: "남자",
        relationshipKind: "romantic",
        concern: "",
        guideEntry: entry,
      }),
    );
  });
}

test("예전 성별 입력 주소는 설명서 소개로 보낸다", async ({ page }) => {
  await seed(page, { codes: ["STORYMIN"] });
  await page.goto("/compatibility/report/gender?mine=STORYMIN&friend=STORYFRI");

  await expect(page).toHaveURL(/\/compatibility\/report\/intro\?mine=STORYMIN&friend=STORYFRI/);
});

test("설명서 GA는 고민 원문 없이 구간만 보내고 같은 조합의 로그인 복귀만 한 번 센다", async ({
  page,
}) => {
  await recordAnalytics(page);
  await page.goto("/");
  const events = await page.evaluate(async () => {
    const { trackGuide, startGuideLogin, completeGuideLogin } =
      await import("/src/lib/google-analytics/guide.ts");
    const { savePendingGenderSelection } = await import("/src/lib/paymentFlow.ts");
    const selection = {
      mineGender: "여자",
      partnerGender: "여자",
      relationshipKind: "friend",
      concern: "",
    };
    for (const length of [0, 1, 20, 21, 50, 51]) {
      selection.concern = "  " + "🤫".repeat(length) + " ";
      trackGuide({ action: "bucket_test", category: "test" }, selection);
    }
    savePendingGenderSelection("STORYMIN", "STORYPAL", selection);
    startGuideLogin("STORYMIN", "STORYPAL");
    completeGuideLogin("STORYMIN", "STORYFRI");
    completeGuideLogin("STORYMIN", "STORYPAL");
    completeGuideLogin("STORYMIN", "STORYPAL");
    return window.gaEvents.filter(
      ([name]) => name === "bucket_test" || name.includes("guide_login"),
    );
  });
  expect(events.map(([, p]) => p.concern_length_bucket)).toEqual([
    "0",
    "1-20",
    "1-20",
    "21-50",
    "21-50",
    "51+",
    "51+",
    "51+",
  ]);
  expect(events.slice(6).map(([name]) => name)).toEqual([
    "relationship_guide_login_start",
    "relationship_guide_login_complete",
  ]);
  expect(
    events.every(
      ([, p], i) => p.relationship_kind === "friend" && p.concern_written === (i ? "yes" : "no"),
    ),
  ).toBe(true);
  expect(JSON.stringify(events)).not.toMatch(/🤫|여자|STORY/);
});

test("유료 설명서 선택 공유, 비로그인 열람과 링크 삭제", async ({ page, context }) => {
  await seed(page, { loggedIn: true, scenario: "sharing" });
  await page.goto("/my/premium/PKT-1019-87MS");
  const click = async (name) => page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("link", { name: "설명서 공유하기" }).click();
  const dialog = page.getByRole("main", { name: "공유할 부분 고르기" });
  await expect(dialog.getByRole("checkbox")).toHaveCount(10);
  await expect(dialog.locator("input:checked")).toHaveCount(10);
  await page.screenshot({ path: "test-results/share-chooser.png" });
  await click("전체 해제");
  await expect(dialog.getByRole("button", { name: "공유할 부분을 골라주세요" })).toBeDisabled();
  await click("전체 선택");
  await expect(dialog.locator("input:checked")).toHaveCount(10);
  await click("전체 해제");
  await dialog.getByText("관계의 힘", { exact: true }).click();
  await dialog.getByText("서로에게", { exact: true }).click();

  await expect(dialog.getByRole("article")).toHaveCount(2);
  await page.screenshot({ path: "test-results/share-preview.png" });
  await click("공유 링크 만들기");
  const url = await page.getByLabel("공유 링크", { exact: true }).inputValue();
  await click("닫기");
  await page.getByRole("link", { name: "설명서 공유하기" }).click();
  await expect(page.getByLabel("공유 링크", { exact: true })).toHaveValue(url);
  const other = await context.newPage();
  await seed(other, { scenario: "sharing" });
  await other.goto(url);
  await expect(other.getByRole("article")).toHaveCount(2);
  await expect(other).toHaveURL(/\/s\/report$/);
  await expect(dialog.locator("input:checked")).toHaveCount(2);
  const item = dialog.getByText("관계의 힘", { exact: true });
  await click("이 관계가 가진 힘 제외");
  await click("변경 취소");
  await expect(dialog.locator("input:checked")).toHaveCount(2);
  await item.click();
  await expect(dialog.getByRole("article")).toHaveCount(1);
  await other.reload();
  await expect(other.getByRole("article")).toHaveCount(2);
  await click("공유 범위 저장");
  await expect(page.getByLabel("공유 링크", { exact: true })).toHaveValue(url);
  await expect(dialog.locator("input:checked")).toHaveCount(1);
  await page.screenshot({ path: "test-results/share-edit.png" });
  await other.reload();
  await expect(other.getByRole("article")).toHaveCount(1);
  await expect(other.getByRole("article")).toContainText("서로에게 해주면 좋은 것");
  page.once("dialog", (d) => d.accept());
  await click("링크 삭제");
  await expect(page.getByText("공유 링크를 삭제했어요.")).toBeVisible();
  await expect(dialog.locator("input:checked")).toHaveCount(10);
  await other.goto(url);
  await other.reload();
  await expect(other.getByText("설명서를 열 수 없어요")).toBeVisible();
});

test("개인 설명서 시즌별 카드 제목", async ({ page }) => {
  await seed(page, { codes: ["STORYMIN"], scenario: "personal" });
  for (const [season, title, emphasis] of [
    ["xmas", "2026년도 다 끝나가는데,", "정작 나를 얼마나 알고 있나요?"],
    ["off", "다들 아는데 나만 모르는", "내 매력은 뭘까?"],
  ]) {
    await page.goto("/result/STORYMIN?season=" + season);
    const dismiss = page.getByRole("button", { name: "나중에 할게요" });
    const heading = page.getByRole("heading", { name: title });
    await expect(heading).toContainText(emphasis);
    if (season === "xmas" || (await dismiss.isVisible())) await dismiss.click();
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => document.fonts.ready);
      expect(await heading.locator("span").evaluate((el) => el.getClientRects().length)).toBe(1);
    }
    await heading.evaluate((el) =>
      el.parentElement.parentElement.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await heading.locator("../..").screenshot({ path: "test-results/card-" + season + ".png" });
  }
});

test("개인 설명서 구매와 재열람", async ({ page }) => {
  await recordAnalytics(page);
  const events = [];
  await page.exposeFunction("recordPersonal", (name, data) => events.push([name, data]));
  await page.addInitScript(() => {
    window.gtag = (type, name, data) => {
      if (type === "event") void window.recordPersonal(name, data);
    };
  });
  const hits = (name) => events.filter(([event]) => event === name).map(([, data]) => data);
  await seed(page, { codes: ["STORYMIN"], scenario: "personal" });
  await page.goto("/result/STORYMIN?utm_medium=cpc&utm_source=marketing");
  await page.getByRole("button", { name: "나중에 할게요" }).click();
  const preview = page.getByRole("button", { name: /내가 괜찮다고 말할 때의 진짜 속마음/ });
  const anger = page.getByRole("button", { name: /내가 화낼 때 사실은 듣고 싶은 말/ });
  await expect(preview.locator("../..")).toContainText("혼자 곱씹어요");
  await expect(anger.locator("../..")).toContainText("협조 모드가 반항 모드로");
  await preview.locator("../../..").screenshot({ path: "test-results/secret-preview.png" });
  await anger.locator("../..").screenshot({ path: "test-results/secret-anger.png" });
  for (const [button, end] of [
    [preview, "살필 틈이 없었을지도 몰라요."],
    [anger, "아무 생각 없이 있는 사람이 된 것 같은 기분이 들거든요."],
  ]) {
    const explanation = button.locator("..").getByText(end);
    await expect(explanation).toBeVisible();
    await expect(explanation).toHaveCSS("filter", "none");
    await expect(button).not.toContainText(end);
    await expect(button.locator("span").first()).toHaveCSS("filter", "blur(4px)");
  }
  const card = page.getByRole("button", { name: "비밀 사용 설명서 구매하기 · 990원", exact: true });
  const afterCard = card.locator("..").locator("xpath=following-sibling::*[1]");
  await expect(afterCard.getByRole("region", { name: "장난감 지도" })).toBeVisible();
  const topics = card.locator("..").getByRole("listitem");
  await expect(topics).toHaveCount(11);
  for (const number of [2, 5, 6, 8]) {
    await expect(
      topics
        .nth(number - 1)
        .locator(":scope > span")
        .last(),
    ).toHaveCSS("color", "rgb(188, 23, 101)");
  }
  await expect(topics.last()).toContainText("나에게 꼭 해주고 싶은 말 💌");
  await expect(card.locator("..")).toContainText("총 11가지 주제");
  await card.locator("..").screenshot({ path: "test-results/secret-card.png" });
  const proceed = page.getByRole("button", { name: "카카오 로그인 후 결제 계속하기" });
  const offer = page.getByRole("region", { name: "비밀 사용 설명서 안내" });
  for (const trigger of [anger, preview]) {
    await trigger.click();
    await expect(offer).toBeFocused();
    await expect
      .poll(() => offer.evaluate((el) => Math.abs(el.getBoundingClientRect().top - 80)))
      .toBeLessThan(3);
    await expect(page).toHaveURL(/result\/STORYMIN(?:\?.*)?$/);
  }
  const clicks = () => page.evaluate(() => Number(sessionStorage.getItem("mock-personal-clicks")));
  expect(await clicks()).toBe(0);
  const sample = page.getByRole("link", { name: "설명서 예시 먼저 보기" });
  await sample.click();
  await expect(page.getByText(/주연님은 예시를 위해/)).toBeVisible();
  await expect(page.locator("article")).toHaveCount(11);
  await expect(page.locator("article button[aria-expanded=true]")).toHaveCount(2);
  await page.screenshot({ path: "test-results/juyeon.png" });
  await page.locator("article").last().getByRole("button").click();
  await expect(
    page
      .locator("article")
      .last()
      .getByText(/주연님, 주연님은 사람을 소중히/),
  ).toBeVisible();
  await page.getByRole("link", { name: "내 비밀 사용 설명서 구매하기 · 990원" }).click();
  await expect(proceed).toBeDisabled();
  await expect.poll(clicks).toBe(1);
  await page.goBack();
  await page.getByRole("button", { name: "뒤로가기" }).click();
  await card.click();
  await expect(page).toHaveURL(/result\/STORYMIN\/secret$/);
  await expect(page.getByText("주문 상품")).toBeVisible();
  await expect(page.getByText("최종 결제 금액")).toBeVisible();
  await expect(proceed).toBeDisabled();
  const terms = page.locator("#terms-agreement");
  const immediate = page.locator("#immediate-provision-agreement");
  await terms.check();
  await expect(proceed).toBeDisabled();
  await immediate.check();
  await page.screenshot({ path: "test-results/personal-checkout.png", fullPage: true });
  await proceed.click();
  const pay = page.getByRole("button", { name: "990원 카카오페이로 결제하기" });
  await expect(pay).toBeEnabled();
  await expect(terms).toBeChecked();
  await expect(immediate).toBeChecked();
  await expect(page).toHaveURL(/result\/STORYMIN\/secret$/);
  await page.reload();
  await expect(terms).not.toBeChecked();
  await expect(pay).toBeDisabled();
  await terms.check();
  await immediate.check();
  await pay.click();
  await expect(page).toHaveURL(/my\/personal\/personal_order_0001/);
  await expect(
    page.getByRole("status").filter({ hasText: "비밀 사용 설명서를 준비" }),
  ).toBeVisible();
  await page.screenshot({ path: "test-results/personal-loading.png", fullPage: true });
  await expect(page.locator("article")).toHaveCount(11, { timeout: 10000 });
  await page.screenshot({ path: "test-results/personal-report.png", fullPage: true });
  for (const event of [
    "view_item",
    "personal_sample_click",
    "personal_sample_view",
    "begin_checkout",
    "personal_agree_complete",
    "personal_login_start",
    "personal_login_complete",
    "personal_pay_click",
    "add_payment_info",
    "purchase",
    "personal_report_view",
  ]) {
    expect(hits(event), event).toHaveLength(1);
  }
  expect(hits("personal_teaser_click").map((e) => e.teaser_area)).toEqual(["warning", "mind"]);
  expect(hits("personal_buy_click").map((e) => e.purchase_entry)).toEqual(["sample", "card"]);
  expect(hits("purchase")[0]).toMatchObject({
    product_code: "personal-report-v1",
    funnel_source: "paid",
    value: 990,
    currency: "KRW",
    sample_seen: "yes",
    purchase_entry: "card",
    teaser_area: "mind",
    transaction_id: expect.stringMatching(/^[a-f0-9]{64}$/),
  });
  expect(await clicks()).toBe(2);
  expect(JSON.stringify(events)).not.toMatch(/personal_order_0001|STORYMIN|주연/);
  const headings = page.locator("article h2 button");
  await expect(page.locator("article button[aria-expanded=true]")).toHaveCount(2);
  await expect(page.locator("article").first().locator("strong")).toHaveText(
    "“늘 먼저 나서는 사람”",
  );
  await expect(page.locator("article").nth(1).locator("strong")).toContainText(
    "먼저 떠올리는 사람",
  );
  await headings.nth(2).click();
  await expect(page.locator("article").nth(2).locator("strong")).toHaveText("나답게");
  await headings.first().click();
  await expect(headings.first()).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "전체 펼치기" }).click();
  await expect(page.locator("article button[aria-expanded=true]")).toHaveCount(11);
  await page.getByRole("button", { name: "전체 접기" }).click();
  await expect(page.locator("article p:visible")).toHaveCount(0);
  await page.screenshot({ path: "test-results/personal-closed.png", fullPage: true });
  await page.getByRole("link", { name: "프리미엄 결과 목록으로" }).click();
  await page.getByRole("link", { name: "리포트 다시 보기" }).click();
  await expect(page.locator("article")).toHaveCount(11);
  await page.goto("/result/STORYMIN");
  await expect(page.getByRole("link", { name: "구매한 설명서 열기" })).toBeVisible();
  await expect(preview).toHaveCount(0);
  await expect(anger).toHaveCount(0);
  await expect(card).toHaveCount(0);
  await expect(sample).toHaveCount(0);
  await page.goto("/result/STORYFRI");
  await expect(preview).toHaveCount(0);
  await expect(anger).toHaveCount(0);
  await expect(card).toHaveCount(0);
  await expect(sample).toHaveCount(0);
  await expect(page.getByText("구매한 설명서 열기")).toHaveCount(0);
});
