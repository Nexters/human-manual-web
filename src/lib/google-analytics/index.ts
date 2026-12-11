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

export type GaEvent = { action: string; category: string; label?: string };

export const trackEvent = (params: GaEvent) => {
  if (!isProduction) return;
  window.gtag("event", params.action, {
    event_category: params.category,
    event_label: params.label,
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
