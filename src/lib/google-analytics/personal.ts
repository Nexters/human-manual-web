import { send } from "./index";
import { firstInSession } from "./firstInSession";

export const personalProduct = "personal-report-v1";
const item = {
  item_id: personalProduct,
  item_name: "Pakit 비밀 사용 설명서",
  price: 990,
  quantity: 1,
};
type Context = {
  teaser_area?: "mind" | "warning";
  offer_variant?: "year_end" | "standard";
  sample_seen?: "yes";
  purchase_entry?: "card" | "sample";
};

function save(key: string, value: string) {
  try {
    sessionStorage.setItem("pakit:personal:" + key, value);
  } catch {
    /* 분석 실패가 주문을 막지 않도록 한다. */
  }
}
function read(key: string) {
  try {
    return sessionStorage.getItem("pakit:personal:" + key);
  } catch {
    return null;
  }
}

// 키는 탭 안에서만 사용하고 GA에는 미리 정한 분류값만 보낸다.
export function personalParams(code: string, change: Context = {}) {
  const key = "flow:" + code;
  const [time, area, variant, sample, entry] = (read(key) ?? "").split("|");
  const previous: Context =
    Date.now() - Number(time) < 1800000
      ? {
          teaser_area: area === "mind" || area === "warning" ? area : undefined,
          offer_variant: variant === "year_end" || variant === "standard" ? variant : undefined,
          sample_seen: sample === "yes" ? "yes" : undefined,
          purchase_entry: entry === "card" || entry === "sample" ? entry : undefined,
        }
      : {};
  const ctx = { ...previous, ...change };
  save(
    key,
    [Date.now(), ctx.teaser_area, ctx.offer_variant, ctx.sample_seen, ctx.purchase_entry].join("|"),
  );
  return {
    product_code: personalProduct,
    sample_seen: "no",
    ...Object.fromEntries(Object.entries(ctx).filter(([, v]) => v)),
  };
}

type Step =
  | "view_item"
  | "begin_checkout"
  | "add_payment_info"
  | "personal_teaser_view"
  | "personal_teaser_click"
  | "personal_sample_view"
  | "personal_sample_click"
  | "personal_buy_click"
  | "personal_agree_complete"
  | "personal_login_start"
  | "personal_login_complete"
  | "personal_pay_click"
  | "personal_ready_error"
  | "personal_pay_canceled"
  | "personal_pay_failed"
  | "personal_verify_error"
  | "personal_report_view"
  | "personal_report_error";

export function personalStep(step: Step, code: string, change: Context = {}, orderId?: string) {
  const once = [
    "view_item",
    "begin_checkout",
    "personal_teaser_view",
    "personal_sample_view",
    "personal_agree_complete",
    "personal_login_complete",
    "personal_report_view",
    "personal_report_error",
    "personal_pay_canceled",
    "personal_pay_failed",
    "personal_verify_error",
  ].includes(step);
  if (once && !firstInSession([step, orderId ?? code, change.teaser_area].join(":"))) return;
  if (orderId && step === "add_payment_info") save("order:" + orderId, code);
  const ecommerce = ["view_item", "begin_checkout", "add_payment_info"].includes(step);
  send(step, {
    ...personalParams(code, step === "personal_teaser_view" ? {} : change),
    ...change,
    ...(ecommerce && { currency: "KRW", value: item.price, items: [item] }),
    ...(step === "add_payment_info" && { payment_type: "KakaoPay" }),
  });
}
export function personalOutcome(
  orderId: string,
  step:
    | "personal_pay_canceled"
    | "personal_pay_failed"
    | "personal_verify_error"
    | "personal_report_view"
    | "personal_report_error",
) {
  const code = read("order:" + orderId);
  if (code || step.startsWith("personal_report_")) personalStep(step, code ?? "", {}, orderId);
}
