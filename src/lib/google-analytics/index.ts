import { takeResultCode } from "@/lib/resultCode";

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
  }
}

const isProduction = import.meta.env.MODE === "production";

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
      (reload || pathname.startsWith("/test/") || params.get("restore") === "1") &&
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

function send(action: string, params: Record<string, unknown>) {
  if (isProduction) window.gtag?.("event", action, { funnel_source: funnelSource, ...params });
}

export const trackPageView = (path: string) => {
  send("page_view", { page_path: path });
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
  messageVariant?: string;
  shareMethod?: "copy_text" | "copy_link" | "system";
};

export const trackEvent = (params: GaEvent) => {
  if (!isProduction) return;
  send(params.action, {
    event_category: params.category,
    event_label: params.label,
    ...(params.shareMethod && { share_method: params.shareMethod }),
    ...(params.messageVariant && { message_variant: params.messageVariant }),
  });
};

// GA4 기본 구매 이벤트. 같은 transaction_id 는 GA 가 한 건으로 합쳐 새로고침해도 중복되지 않는다.
export const trackPurchase = (order: {
  order_id: string;
  product_name: string;
  amount: number;
  currency: string;
}) => {
  if (!isProduction) return;
  send("purchase", {
    transaction_id: order.order_id,
    value: order.amount,
    currency: order.currency,
    items: [{ item_name: order.product_name, price: order.amount, quantity: 1 }],
  });
};
