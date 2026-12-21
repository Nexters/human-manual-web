export async function recordAnalytics(page) {
  // GA SDK 없이 운영 전송 분기만 실행하고 브라우저 안에서 이벤트를 수집한다.
  await page.route("**/src/lib/google-analytics/index.ts*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('import.meta.env.MODE === "production"', "true");
    await route.fulfill({ response, body });
  });
  await page.addInitScript(() => {
    window.gaEvents = [];
    window.gtag = (type, name, params) => {
      if (type === "event") {
        window.gaEvents.push([name, params]);
      }
    };
  });
}
