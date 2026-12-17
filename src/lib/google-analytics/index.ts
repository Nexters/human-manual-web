declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
  }
}

const GA_ID = import.meta.env.VITE_GOOGLE_ANALYTICS;
const isProduction = import.meta.env.MODE === "production";

export const trackPageView = (path: string) => {
  if (!isProduction) return;
  window.gtag("config", GA_ID, { page_path: path });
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
  window.gtag("event", event, {
    question_id: questionId,
    question_order: order,
    question_order_version: QUESTION_ORDER_VERSION,
    entry_type: invited ? "invite" : "standard",
    // GA 기본 '페이지 제목'으로도 이벤트를 분해할 수 있게 한다.
    page_title: `Pakit | ${QUESTION_ORDER_VERSION} | ${step} | ${questionId}`,
    page_location: `${window.location.origin}/test/${order}`,
  });
}

export type GaEvent = { action: string; category: string; label?: string; messageVariant?: string };

export const trackEvent = (params: GaEvent) => {
  if (!isProduction) return;
  window.gtag("event", params.action, {
    event_category: params.category,
    event_label: params.label,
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
  window.gtag("event", "purchase", {
    transaction_id: order.order_id,
    value: order.amount,
    currency: order.currency,
    items: [{ item_name: order.product_name, price: order.amount, quantity: 1 }],
  });
};
