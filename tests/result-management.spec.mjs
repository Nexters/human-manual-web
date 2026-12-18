import { test, expect } from "@playwright/test";

test("대표 결과를 선택하면 홈·케미 기준으로 유지되고 삭제해도 재동기화로 복원되지 않는다", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("management-seeded")) return;
    sessionStorage.setItem("management-seeded", "1");
    sessionStorage.setItem("pakit-auth-mock-session", "1");
    localStorage.setItem("pakit-auth-mock-linked", JSON.stringify(["STORYMIN", "STORYFRI"]));
    localStorage.setItem(
      "pakit-result-code",
      JSON.stringify({ state: { resultCode: "STORYMIN" }, version: 0 }),
    );
    localStorage.setItem(
      "pakit-test-e2e-hidden",
      JSON.stringify({ state: { resultCode: "STORYFRI" }, version: 0 }),
    );
  });
  await page.goto("/my/results");
  await page.getByText("다른 결과도 보기", { exact: true }).click();
  const primaryCard = page.getByRole("article", { name: "팽이 지은", exact: true });
  const otherCard = page.getByRole("article", { name: "곰인형 선우", exact: true });
  await expect(primaryCard.getByRole("button", { name: /삭제/ })).toHaveCount(0);
  await expect(otherCard.getByRole("button", { name: /대표로 설정/ })).toBeVisible();
  await expect(otherCard.getByRole("button", { name: /삭제/ })).toBeVisible();
  await expect(page.getByText("홈에 표시 중", { exact: true })).toHaveCount(0);
  await page.screenshot({ path: "/tmp/pakit-result-management.png", fullPage: true });
  await page.getByRole("button", { name: /선우 대표로 설정/ }).click();
  await expect(page.getByRole("button", { name: /선우 대표로 설정/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: /선우 대표로 설정/ })).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByRole("link", { name: /선우 내 결과 자세히 보기/ })).toHaveAttribute(
    "href",
    "/result/STORYFRI",
  );
  await page.goto("/my/compatibilities");
  await expect(page.getByText("곰인형 선우", { exact: true })).toBeVisible();
  await page.goto("/my/results");
  await expect(page.getByRole("button", { name: /선우 삭제/ })).toHaveCount(0);
  await page.getByText("다른 결과도 보기", { exact: true }).click();
  await page.getByRole("button", { name: /지은 대표로 설정/ }).click();
  await page.getByRole("button", { name: /선우 삭제/ }).click();
  await page.getByRole("button", { name: "취소", exact: true }).click();
  await expect(page.getByRole("button", { name: /선우 삭제/ })).toBeVisible();
  await page.getByRole("button", { name: /선우 삭제/ }).click();
  await page.getByRole("button", { name: "삭제하기", exact: true }).click();
  await expect(page.getByRole("button", { name: /선우 삭제/ })).toHaveCount(0);
  await page.evaluate(() => sessionStorage.setItem("auth_return_to", "/my/results"));
  await page.goto("/auth/complete");
  await page.waitForURL("**/my/results");
  await expect(page.getByRole("button", { name: /선우 삭제/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /지은 삭제/ })).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByRole("link", { name: /지은 내 결과 자세히 보기/ })).toHaveAttribute(
    "href",
    "/result/STORYMIN",
  );
  await page.goto("/result/STORYFRI");
  await expect(page.getByText("결과를 불러오지 못했어요")).toHaveCount(0);
});

test("대표 결과는 오래된 브라우저 값보다 우선하며 친구 결과의 케미 상대가 된다", async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("pakit-auth-mock-session", "1");
    localStorage.setItem("pakit-auth-mock-linked", JSON.stringify(["STORYMIN", "STORYFRI"]));
    localStorage.setItem("pakit-auth-mock-primary", "STORYFRI");
    localStorage.setItem(
      "pakit-result-code",
      JSON.stringify({ state: { resultCode: "STORYMIN" }, version: 0 }),
    );
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedText = text;
        },
      },
    });
  });
  await page.goto("/my/compatibilities");
  await expect(page.getByText("곰인형 선우", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "결과 바꾸기" })).toHaveCount(0);
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "친구와의 케미 1" })).toBeVisible();
  await page.screenshot({ path: "/tmp/pakit-primary-chemi.png", fullPage: true });
  await page.goto("/?friend=STORYMIN");
  await expect(page).toHaveURL("/compatibility?mine=STORYFRI&friend=STORYMIN");
  await page.getByRole("button", { name: "새 친구와 케미 보기", exact: true }).click();
  await page.getByRole("button", { name: "링크만 복사하기", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.copiedText)).toContain("friend=STORYFRI");
  await page.goto("/result/STORYMIN");
  await expect(
    page.getByRole("button", { name: "💞 지은님과 케미 확인하기", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "↗ 이 결과지 공유", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.copiedText))
    .toBe("http://127.0.0.1:4173/result/STORYMIN?via=result");
  await page.goto("/result/STORYMIN?friend=STORYMIN");
  await page.getByRole("button", { name: "💞 지은님과 케미 확인하기", exact: true }).click();
  await expect(page).toHaveURL("/compatibility?mine=STORYFRI&friend=STORYMIN");
});

test("옛날 결과에만 안내를 표시하고 새 테스트로 이동한다", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("pakit-auth-mock-session", "1");
    localStorage.setItem("pakit-auth-mock-linked", JSON.stringify(["STORYMIN", "STORYFRI"]));
    localStorage.setItem("pakit-auth-mock-primary", "STORYMIN");
  });
  await page.goto("/my/results");
  const current = page.getByRole("article", { name: "팽이 지은", exact: true });
  await expect(current.getByRole("button", { name: /옛날 결과 안내/ })).toHaveCount(0);
  await page.getByText("다른 결과도 보기", { exact: true }).click();
  const legacy = page.getByRole("article", { name: "곰인형 선우", exact: true });
  const badge = legacy.getByRole("button", { name: /옛날 결과 안내/ });
  await badge.click();
  const dialog = page.getByRole("dialog", { name: "초기부터 패킷과 함께해주셨군요!" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL("/my/results");
  await expect(dialog).toContainText("프리미엄 분석 등 일부 기능은 이용하기 어려워요.");
  await expect(dialog.getByRole("button", { name: "닫기", exact: true })).toHaveCount(0);
  // 배경 중앙은 안내 모달에 가려져 있어 바깥쪽을 누른다.
  await page.getByRole("button", { name: "닫기", exact: true }).click({ position: { x: 8, y: 8 } });
  await expect(dialog).toHaveCount(0);
  await legacy.getByRole("button", { name: /대표로 설정/ }).click();
  const primaryBadge = page.getByRole("button", { name: /선우 옛날 결과 안내/ });
  await expect(primaryBadge).toBeVisible();
  await primaryBadge.click();
  await dialog.getByRole("button", { name: "새 테스트 시작하기", exact: true }).click();
  await expect(page).toHaveURL("/?start=1");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "내 장난감 만들기", exact: true })).toBeVisible();
});
