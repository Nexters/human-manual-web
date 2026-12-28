import { chapters } from "@/lib/personalPreview";
import type { CompatibilityRankingItemOutput } from "@/types/compatibility";
import { AxiosError, AxiosHeaders } from "axios";
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import type { AccountResult } from "@/api/auth";
import { apiClient } from "@/api/client";
import { MOCK_SESSION_KEY } from "@/lib/authMockMode";
import { mockAssessmentResult } from "./assessmentResult";
import { mockCompatibility } from "./compatibility";

const LINKED_KEY = "pakit-auth-mock-linked";
const PRIMARY_KEY = "pakit-auth-mock-primary";
const DELETED_KEY = "pakit-auth-mock-deleted";
const visibleCodes = () =>
  linkedCodes().filter((code) => !readStored<string[]>(DELETED_KEY, []).includes(code));
const SUBMISSIONS_KEY = "pakit-auth-mock-submissions";
const SCENARIO_KEY = "pakit-auth-mock-scenario";
const CREATED_AT = "2026-09-01T09:30:00Z";

type StoredSubmission = { result_code: string; nickname: string };
function readStored<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
const submissions = () => readStored<StoredSubmission[]>(SUBMISSIONS_KEY, []);
const linkedCodes = () => readStored<string[]>(LINKED_KEY, []);
const isLoggedIn = () => sessionStorage.getItem(MOCK_SESSION_KEY) === "1";

function findResult(code: string): AccountResult | null {
  const saved = submissions().find((item) => item.result_code === code);
  if (!saved && code !== "STORYMIN" && code !== "STORYFRI") return null;
  const friend = code === "STORYFRI";
  const person = friend ? mockCompatibility.friend : mockCompatibility.mine;
  return {
    result_code: code,
    nickname: saved?.nickname ?? person.nickname,
    result_name: friend ? "곰인형 선우" : mockAssessmentResult.overview.result_name,
    noun: person.noun,
    character_id: person.character_id,
    image_url: person.image_url,
    created_at: CREATED_AT,
    is_legacy: code === "STORYFRI",
  };
}
function respond(config: InternalAxiosRequestConfig, status: number, data: unknown) {
  const response = {
    config,
    status,
    data,
    statusText: String(status),
    headers: new AxiosHeaders(),
  };
  if (status >= 400)
    throw new AxiosError(`Mock API ${status}`, "ERR_BAD_RESPONSE", config, undefined, response);
  return response;
}

/** 전체 API를 로컬 fixture로 응답한다. 알 수 없는 API도 운영 서버로 넘기지 않는다. */
const adapter: AxiosAdapter = async (config) => {
  await new Promise((resolve) => setTimeout(resolve, 100));
  const url = new URL(config.url || "/", window.location.origin);
  const path = url.pathname;
  const method = config.method?.toUpperCase() || "GET";
  const scenario = sessionStorage.getItem(SCENARIO_KEY);
  const body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
  const ok = (data: unknown, status = 200) => respond(config, status, data);
  const fail = (status: number, data?: unknown) =>
    respond(config, status, data ?? { error: { code: `MOCK_${status}` } });

  if (path.startsWith("/api/auth/")) {
    if (!config.withCredentials) return fail(401);
    if (path === "/api/auth/me") {
      if (
        !isLoggedIn() ||
        (scenario === "login-failure" && window.location.pathname === "/auth/complete")
      )
        return fail(401);
      return ok({ user_id: 1, created_at: CREATED_AT });
    }
    if (!isLoggedIn()) return fail(401);
    if (path === "/api/auth/logout" && method === "POST") {
      if (scenario === "logout-failure") return fail(500);
      sessionStorage.removeItem(MOCK_SESSION_KEY);
      return ok(undefined, 204);
    }
    if (path === "/api/auth/me/results/sync" && method === "POST") {
      if (scenario === "sync-failure") return fail(500);
      const linked = new Set(linkedCodes());
      const result = {
        synced: [] as string[],
        already_synced: [] as string[],
        rejected: [] as string[],
      };
      for (const code of new Set<string>(body?.result_codes ?? [])) {
        if (!findResult(code)) result.rejected.push(code);
        else if (linked.has(code)) result.already_synced.push(code);
        else {
          linked.add(code);
          result.synced.push(code);
        }
      }
      localStorage.setItem(LINKED_KEY, JSON.stringify([...linked]));
      return ok(result);
    }
    const resultAction = path.match(/^\/api\/auth\/me\/results\/([^/]+)(\/primary)?$/);
    if (resultAction && (method === "PUT" || method === "DELETE")) {
      const code = decodeURIComponent(resultAction[1]);
      if (!visibleCodes().includes(code)) return fail(404);
      if (method === "PUT" && resultAction[2]) localStorage.setItem(PRIMARY_KEY, code);
      else if (method === "DELETE" && !resultAction[2]) {
        const primary = localStorage.getItem(PRIMARY_KEY);
        const activeCodes = visibleCodes();
        const mainCode = activeCodes.includes(primary ?? "") ? primary : activeCodes[0];
        if (code === mainCode) return fail(409);
        localStorage.setItem(
          DELETED_KEY,
          JSON.stringify([...readStored<string[]>(DELETED_KEY, []), code]),
        );
        if (localStorage.getItem(PRIMARY_KEY) === code) localStorage.removeItem(PRIMARY_KEY);
      } else return fail(404);
      return ok(undefined, 204);
    }
    if (path === "/api/auth/me/results") {
      const primary = localStorage.getItem(PRIMARY_KEY);
      const items = visibleCodes()
        .sort((a, b) => Number(b === primary) - Number(a === primary))
        .map(findResult)
        .filter((item) => item !== null);
      return ok({ total: items.length, items });
    }
    if (path === "/api/auth/me/compatibilities") {
      const mine = visibleCodes().includes("STORYMIN") ? findResult("STORYMIN") : null;
      const items = mine
        ? [{ mine, friend: findResult("STORYFRI"), score: 82, tested_at: CREATED_AT }]
        : [];
      return ok({ total: items.length, items });
    }
    return fail(404);
  }
  if (path === "/api/tests/submissions/count") return ok({ completed_count: 1234 });
  if (path === "/api/tests/submissions" && method === "POST") {
    const code = `M${String(submissions().length + 1).padStart(7, "0")}`;
    const nickname = body?.participant?.nickname || "로컬 테스트";
    localStorage.setItem(
      SUBMISSIONS_KEY,
      JSON.stringify([...submissions(), { result_code: code, nickname }]),
    );
    if (isLoggedIn() && config.withCredentials)
      localStorage.setItem(LINKED_KEY, JSON.stringify([...new Set([...linkedCodes(), code])]));
    return ok({ ...mockAssessmentResult, result_code: code, participant: { nickname } }, 201);
  }
  if (path.endsWith("/friend-chat")) {
    const messages = [
      "얘 깨울 땐 알람 열 개보다 '네가 보고 싶다던 영화 오늘이 마지막 상영이래'가 더 잘 먹힘ㅋㅋ",
      "얘 삐졌는지 보려면 ㅋㅋ 개수 보면 됨 평소엔 열 개씩 보내다가 삐지면 '응ㅋㅋ' 옴",
      "나 복숭아 먹고 싶다고 딱 한 번 말했는데 얘가 양손에 복숭아 들고 우리 집 앞에 서 있어서 좀 설렜잖아ㅋㅋ",
    ];
    return ok({
      javascript_key: "mock",
      confirmed: String(config.headers.get("X-Pakit-Share-Ids") || "")
        .split(",")
        .filter((id) => id && localStorage.getItem("mock-credited:" + id)),
      messages: messages.slice(0, readStored<number>("mock-chat:" + path, 0)),
    });
  }
  if (path.startsWith("/api/results/")) {
    const code = decodeURIComponent(path.split("/")[3]);
    const result = findResult(code);
    if (!result) return fail(404);
    if (path.endsWith("/compatibility-ranking")) {
      const rankings = readStored<CompatibilityRankingItemOutput[]>(
        "pakit-auth-mock-ranking:" + code,
        [],
      );
      return ok({
        result_code: code,
        total: rankings.length,
        rankings: rankings.map((friend) => ({
          ...mockMapCopy(friend.score),
          ...friend,
        })),
      });
    }
    return ok({
      ...mockAssessmentResult,
      result_code: code,
      participant: { nickname: result.nickname },
      overview: { ...mockAssessmentResult.overview, ...result },
    });
  }
  if (path === "/api/compatibility") {
    const mine = findResult(config.params?.mine ?? url.searchParams.get("mine") ?? "");
    const friend = findResult(config.params?.friend ?? url.searchParams.get("friend") ?? "");
    return mine && friend ? ok({ ...mockCompatibility, mine, friend }) : fail(404);
  }
  if (path === "/api/personal-reports/purchase-click" && method === "POST") {
    if (!findResult(body.mine_result_code)) return fail(404);
    const key = "mock-personal-clicks";
    sessionStorage.setItem(key, String(Number(sessionStorage.getItem(key)) + 1));
    return ok(null, 204);
  }
  if (path === "/api/compatibility/report-purchase-click" && method === "POST") {
    return ok(null, 204);
  }
  if (
    scenario === "personal" &&
    (path.startsWith("/api/payments/") || path.startsWith("/api/personal-reports/"))
  ) {
    if (!isLoggedIn()) return fail(401);
    const id = "personal_order_0001";
    const order = {
      order_id: id,
      product_code: "personal-report-v1",
      product_name: "Pakit 비밀 사용 설명서",
      mine_result_code: "STORYMIN",
      partner_result_code: null,
      status: "APPROVED",
      currency: "KRW",
      amount: 990,
      created_at: CREATED_AT,
      approved_at: CREATED_AT,
      fulfillment_reference: "personal1",
    };
    const paid = sessionStorage.getItem("mock-personal-paid");
    if (path === "/api/payments/kakaopay/personal/ready" && method === "POST") {
      if (body.mine_result_code !== "STORYMIN" || paid) return fail(409);
      sessionStorage.setItem("mock-personal-paid", "1");
      const redirect = "/payments/kakaopay/complete?status=approved&order_id=" + id;
      return ok({
        ...order,
        status: "READY",
        redirect_url: { mobile: redirect, pc: redirect, app: redirect },
      });
    }
    if (path === "/api/payments/kakaopay")
      return ok({ total: paid ? 1 : 0, items: paid ? [order] : [] });
    if (!paid) return fail(403);
    if (path === "/api/payments/kakaopay/" + id) return ok(order);
    if (path === "/api/personal-reports/orders/" + id) {
      if (!config.params?.poll && !sessionStorage.getItem("mock-personal-generated")) {
        return ok({ status: "GENERATING" }, 202);
      }
      sessionStorage.setItem("mock-personal-generated", "1");
      return ok({
        nickname: "송송",
        created_at: CREATED_AT,
        content: chapters
          .map((title, i) => {
            const body =
              i === 0
                ? "송송님은 친구들 사이에서 “늘 먼저 나서는 사람”으로 통할 때가 많아요. 다들 눈치만 보고 있을 때 먼저 한마디 꺼내는 사람이니까요. 그런데 그때 송송님이 보고 있던 건 자기 얘기를 꺼낼 타이밍을 놓친 친구의 표정이었을지도 몰라요. 내가 말을 시작하면 그 친구도 편하게 끼어들 수 있을 테니까요."
                : i === 1
                  ? "누군가 먼저 약속을 잡아 주면 유독 반가운 날이 있어요. 나도 누군가가 먼저 떠올리는 사람이고 싶은 거예요."
                  : "내가 **나답게** 느껴지는 순간을 떠올려 봐요.";
            return `## ${i === 10 ? "💌 " : ""}${i + 1}. ${title}\n\n${body}`;
          })
          .join("\n\n"),
      });
    }
    return fail(404);
  }
  if (path === "/api/payments/kakaopay" && method === "GET") {
    if (!isLoggedIn() || !config.withCredentials || scenario === "payments-expired")
      return fail(401);
    if (scenario === "payments-failure") return fail(500);
    const items =
      scenario === "payments-empty"
        ? []
        : [
            {
              order_id: "PKT-1019-87MS",
              product_code: "ROMANTIC_REPORT",
              product_name: "연인 관계 설명서",
              status: "APPROVED",
              amount: 990,
              currency: "KRW",
              fulfillment_reference: "REPORT01",
              created_at: "2026-10-18T15:29:00Z",
              approved_at: "2026-10-18T15:30:00Z",
              mine_result_code: "STORYMIN",
              partner_result_code: "STORYFRI",
              mine_gender: "여자",
              partner_gender: "남자",
            },
            {
              order_id: "PKT-1012-42AB",
              product_code: "ROMANTIC_REPORT",
              product_name: "연인 관계 설명서",
              status: "APPROVED",
              amount: 990,
              currency: "KRW",
              fulfillment_reference: null,
              created_at: "2026-10-12T03:00:00Z",
              approved_at: "2026-10-12T03:01:00Z",
              mine_result_code: "STORYMIN",
              partner_result_code: "STORYFRI",
              mine_gender: "여자",
              partner_gender: "남자",
            },
          ];
    return ok({ total: items.length, items });
  }
  if (path === "/api/payments/kakaopay/ready" && method === "POST") {
    if (scenario === "payment-mine-retest") {
      return fail(409, {
        error: {
          code: "PAYMENT_MINE_RESULT_RETEST_REQUIRED",
          message:
            "내 결과는 이전 버전이라 유료 분석에 사용할 수 없습니다. 새 테스트를 진행해주세요.",
        },
      });
    }
    return fail(500);
  }
  if (path.startsWith("/api/relationship-reports/") && scenario === "sharing") {
    const { SAMPLE_REPORT_MARKDOWN: content } =
      await import("@/components/relationshipReport/sampleReport");
    const sections = content
      .split(/^## /m)
      .slice(1)
      .map((chunk, i) => {
        const [title, ...rest] = chunk.split("\n");
        return {
          number: i + 1,
          title: title.replace(/^\d+\.\s*/, ""),
          body: rest.join("\n").trim(),
        };
      });
    const key = "mock-report-link";
    const share = JSON.parse(localStorage.getItem(key) ?? "null");
    if (path.endsWith("/shared"))
      return share && share.token === body.token
        ? ok({ sections: sections.filter((s) => share.selected.includes(s.number)) })
        : fail(404);
    if (!isLoggedIn()) return fail(401);
    if (!path.endsWith("/share"))
      return ok({ content, report_code: "REPORT01", created_at: CREATED_AT });
    if (method === "GET") return ok({ sections, share });
    if (method === "DELETE") {
      localStorage.removeItem(key);
      return ok(undefined, 204);
    }
    if (method === "PUT" && (!share || body.token !== share.token)) return fail(404);
    if (method === "POST" && share) return fail(409);
    const token =
      share?.token ?? crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().slice(0, 11);
    const link = { token, selected: body.selected };
    localStorage.setItem(key, JSON.stringify(link));
    return ok(link, method === "PUT" ? 200 : 201);
  }
  if (path.startsWith("/api/relationship-reports/romantic/orders/") && method === "POST") {
    if (!isLoggedIn() || !config.withCredentials) return fail(401);
    if (scenario === "premium-failure") return fail(502);
    return ok({
      report_code: "REPORT01",
      content:
        "## 1. 두 사람의 관계\n서로 다른 속도를 이해하는 두 사람이에요.\n\n## 10. 한 줄 요약\n함께 맞춰가는 우리만의 리듬",
      created_at: CREATED_AT,
    });
  }
  return fail(404);
};

function mockMapCopy(score: number) {
  if (score >= 88)
    return {
      headline: "한정판 환상의 장난감",
      preview: "설명 안 해도 알아들어요. 이런 조합 흔치 않습니다.",
    };
  if (score >= 76)
    return { headline: mockCompatibility.headline, preview: mockCompatibility.description };
  if (score >= 64)
    return {
      headline: "설명서 필독 장난감",
      preview: "사용법만 알면 잘 굴러가요. 모르고 쓰면 자꾸 멈춥니다.",
    };
  return {
    headline: "취급주의 환장의 장난감",
    preview: "편한 방식이 많이 달라요. 막 다루면 바로 티가 납니다.",
  };
}

export function installAuthMock() {
  apiClient.defaults.adapter = adapter;
  window.Kakao ??= {
    init: () => {},
    isInitialized: () => true,
    Share: {
      sendDefault({ serverCallbackArgs }) {
        const key = "mock-chat:/api/results/" + serverCallbackArgs.pakit_result + "/friend-chat";
        if (
          window.confirm("로컬 미리보기예요. 실제 전송 없이 새 채팅방에 공유한 것으로 처리할까요?")
        ) {
          localStorage.setItem("mock-credited:" + serverCallbackArgs.pakit_share, "1");
          localStorage.setItem(key, String(Math.min(3, readStored<number>(key, 0) + 1)));
        }
      },
    },
  };
}
