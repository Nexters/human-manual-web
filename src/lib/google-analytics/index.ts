import { findMission } from "@/components/result/chemiGacha/missions";
import { GA_EVENTS } from "./event";
import { takeResultCode } from "@/lib/resultCode";

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
  }
}

const isProduction = import.meta.env.MODE === "production";

const returning =
  /^\/(auth\/complete|payments\/kakaopay\/complete|result\/[^/]+\/secret|my\/(personal|premium)\/[^/]+|compatibility\/checkout|personal\/sample)$/.test(
    location.pathname,
  ) && !new URLSearchParams(location.search).has("utm_source");

// 문서 진입 시 한 번 판정한다. SPA 이동 중 /compatibility의 friend는 유입 정보가 아니다.
function resolveSource() {
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const medium = params.get("utm_medium")?.trim().toLowerCase() ?? "";
  const invited = pathname === "/" && takeResultCode(params.get("friend"));
  const paid = params.get("gclid") || /^(paid([_-].+)?|cpc|ppc|cpm|display|ads?)$/.test(medium);
  const key = "pakit:funnel-source";
  const source = invited ? "invite" : paid ? "paid" : "standard";
  try {
    const previous = sessionStorage.getItem(key);
    const reload =
      (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)
        ?.type === "reload";
    if (
      !invited &&
      !paid &&
      (returning || reload || pathname.startsWith("/test/") || params.get("restore") === "1") &&
      (previous === "paid" || previous === "invite")
    )
      return previous;
    sessionStorage.setItem(key, source);
  } catch {
    // 저장소가 차단돼도 현재 문서에서는 분류를 유지한다.
  }
  return source;
}

const funnelSource = isProduction ? resolveSource() : "standard";

// 공유 유입은 문서 진입 시 판정한다. 앱 내부의 결과 조회·내 뽑기통 이동은 제외한다.
function resolveLanding() {
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const via = params.get("via");
  if (
    pathname === "/compatibility" &&
    takeResultCode(params.get("mine")) &&
    takeResultCode(params.get("friend"))
  ) {
    const mission = findMission(params.get("mission"));
    if (mission)
      return {
        detail: "mission_share",
        event: { ...GA_EVENTS.MISSION.LANDING, missionId: mission.id },
      };
    if (via === "compatibility")
      return {
        detail: "compatibility_share",
        event: GA_EVENTS.SHARE.COMPATIBILITY_LANDING,
      };
  }
  if (pathname.startsWith("/result/") && takeResultCode(pathname.slice(8))) {
    if (via === "map") return { detail: "map_share", event: GA_EVENTS.MAP.LANDING };
    if (via === "gacha") return { detail: "gacha_share", event: GA_EVENTS.GACHA.LANDING };
    if (via === "result")
      return {
        detail: "result_share",
        event: GA_EVENTS.SHARE.RESULT_LANDING,
      };
  }
  if (pathname === "/" && takeResultCode(params.get("friend")) && via === "friend_chat")
    return { detail: "friend_chat_invite" };
  if (funnelSource === "invite" && via === "map")
    return { detail: "map_invite", event: GA_EVENTS.MAP.INVITE_LANDING };
  return { detail: funnelSource === "invite" && via === "gacha" ? "gacha_invite" : funnelSource };
}

const navigationType = isProduction
  ? (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type
  : undefined;
const landing = isProduction ? resolveLanding() : { detail: "standard" };
let landingPending = isProduction && (navigationType ?? "navigate") === "navigate";

function resolveDetail() {
  const key = "pakit:source-detail";
  const resume =
    returning ||
    navigationType === "reload" ||
    window.location.pathname.startsWith("/test/") ||
    new URLSearchParams(window.location.search).get("restore") === "1";
  try {
    const previous = sessionStorage.getItem(key);
    if (
      resume &&
      !landing.event &&
      landing.detail !== "friend_chat_invite" &&
      previous &&
      [
        "map_share",
        "map_invite",
        "friend_chat_invite",
        "gacha_share",
        "gacha_invite",
        "mission_share",
        "compatibility_share",
        "result_share",
      ].includes(previous)
    ) {
      return previous;
    }
    sessionStorage.setItem(key, landing.detail);
  } catch {
    // 저장소가 차단된 환경에서도 현재 문서의 유입 구분은 유지한다.
  }
  return landing.detail;
}

const sourceDetail = isProduction ? resolveDetail() : "standard";

function safePath(path: string) {
  const clean = path.split(/[?#]/)[0];
  if (clean.startsWith("/result/"))
    return clean.endsWith("/secret") ? "/result/:code/secret" : "/result/:code";
  if (clean.startsWith("/my/personal/")) return "/my/personal/:order";
  if (clean.startsWith("/my/premium/"))
    return clean.endsWith("/share") ? "/my/premium/:order/share" : "/my/premium/:order";
  if (clean === "/auth/complete" || clean === "/payments/kakaopay/complete") return clean;
  const query = new URLSearchParams(path.split("#")[0].split("?")[1] ?? "");
  for (const key of ["friend", "mine", "order_id", "from", "code", "state", "token", "report_code"])
    query.delete(key);
  return clean + (query.size ? "?" + query.toString() : "");
}

export function send(action: string, params: Record<string, unknown>) {
  if (!isProduction) return;
  const path = location.pathname + location.search + location.hash;
  try {
    const locationPath = safePath(path);
    const context = {
      ...(action.startsWith("relationship_guide_") && { product_code: "romantic-report-v1" }),
    };
    window.gtag?.("event", action, {
      ...context,
      funnel_source: funnelSource,
      source_detail: sourceDetail,
      ...(locationPath !== path && { page_location: location.origin + locationPath }),
      ...params,
      ...(document.referrer.startsWith(location.origin + "/") && {
        page_referrer: location.origin + "/",
      }),
    });
  } catch {
    /* GA 차단 시에도 결제를 계속한다. */
  }
}

export const trackPageView = (path: string) => {
  send("page_view", { page_path: safePath(path) });
  if (landingPending && landing.event) {
    landingPending = false;
    trackEvent(landing.event);
  }
};

// 화면 순서가 바뀌면 버전을 올린다. 채점 계약의 assessment_version과 별개다.
const QUESTION_ORDER_VERSION = "v2";

export function trackQuestion(
  event: "question_view" | "question_complete",
  questionId: string,
  order: number,
  invited: boolean,
) {
  if (!isProduction) return;
  const step = String(order).padStart(2, "0");
  send(event, {
    question_id: questionId,
    question_order: order,
    question_order_version: QUESTION_ORDER_VERSION,
    entry_type: invited ? "invite" : "standard",
    // GA 기본 '페이지 제목'으로도 이벤트를 분해할 수 있게 한다.
    page_title: `Pakit | ${QUESTION_ORDER_VERSION} | ${step} | ${questionId}`,
    page_location: `${window.location.origin}/test/${order}`,
  });
}

export type GaEvent = {
  action: string;
  category: string;
  label?: string;
  missionId?: string;
  mapOwner?: "own" | "other";
  guideEntry?: "card" | "intro";
  guide?: {
    relationship_kind: "friend" | "romantic";
    concern_written: "yes" | "no";
    concern_length_bucket: "0" | "1-20" | "21-50" | "51+";
  };
  gachaOwner?: "own" | "other";
  messageVariant?: string;
  shareMethod?: "copy_text" | "copy_link" | "system";
};

export const trackEvent = (params: GaEvent) => {
  if (!isProduction) return;
  if (
    sourceDetail === "friend_chat_invite" &&
    takeResultCode(new URLSearchParams(location.search).get("friend")) &&
    params.action === GA_EVENTS.QUESTION.SUBMIT_COMPLETE.action
  )
    send("friend_chat_invite_complete", { event_category: "onboarding" });
  send(params.action, {
    event_category: params.category,
    event_label: params.label,
    ...(params.mapOwner && { map_owner: params.mapOwner }),
    ...(params.guideEntry && { guide_entry: params.guideEntry }),
    ...params.guide,
    ...(params.gachaOwner && { gacha_owner: params.gachaOwner }),
    ...(params.missionId && { mission_id: params.missionId }),
    ...(params.shareMethod && { share_method: params.shareMethod }),
    ...(params.messageVariant && { message_variant: params.messageVariant }),
  });
};

// GA4 기본 구매 이벤트. 같은 transaction_id 는 GA 가 한 건으로 합쳐 새로고침해도 중복되지 않는다.
export const trackPurchase = async (
  order: {
    product_code: string;
    order_id: string;
    product_name: string;
    amount: number;
    currency: string;
  },
  context: Record<string, unknown> = {},
) => {
  if (!isProduction) return;
  let transaction_id: string;
  try {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(order.order_id));
    transaction_id = Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join(
      "",
    );
  } catch {
    return;
  }
  send("purchase", {
    ...context,
    product_code: order.product_code,
    transaction_id,
    value: order.amount,
    currency: order.currency,
    items: [
      {
        item_id: order.product_code,
        item_name: order.product_name,
        price: order.amount,
        quantity: 1,
      },
    ],
  });
};
