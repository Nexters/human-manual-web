import { SALE_PRICE } from "@/constants/price";
import { firstInSession } from "./firstInSession";
import { getPendingGenderSelection, type GenderSelection } from "@/lib/paymentFlow";
import { send, trackEvent, type GaEvent } from "./index";
import { GA_EVENTS } from "./event";

export function trackGuide(event: GaEvent, selection: GenderSelection | null) {
  if (!selection) return trackEvent(event);
  // GA에는 입력 원문, 성별, 결과 코드를 보내지 않는다.
  const length = Array.from(selection.concern.trim()).length;
  const bucket = length === 0 ? "0" : length <= 20 ? "1-20" : length <= 50 ? "21-50" : "51+";
  trackEvent({
    ...event,
    guideEntry: selection.guideEntry,
    label: selection.relationshipKind + "_" + bucket,
    guide: {
      relationship_kind: selection.relationshipKind,
      concern_written: length ? "yes" : "no",
      concern_length_bucket: bucket,
    },
  });
}

const marker = "pakit:guide-login";

export function startGuideLogin(mine: string, friend: string) {
  try {
    sessionStorage.setItem(marker, JSON.stringify({ mine, friend, time: Date.now() }));
  } catch {
    // 저장소를 쓸 수 없어도 로그인은 진행한다.
  }
  trackGuide(
    GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_LOGIN_START,
    getPendingGenderSelection(mine, friend),
  );
}

// 이미 로그인한 방문자는 제외하고 같은 조합으로 돌아온 경우만 한 번 센다.
export function completeGuideLogin(mine: string, friend: string) {
  try {
    const pending = JSON.parse(sessionStorage.getItem(marker) ?? "null");
    if (pending?.mine !== mine || pending.friend !== friend) return;
    sessionStorage.removeItem(marker);
    if (!(Date.now() - pending.time < 30 * 60_000)) return;
  } catch {
    return;
  }
  trackGuide(
    GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_LOGIN_COMPLETE,
    getPendingGenderSelection(mine, friend),
  );
}

export const guideProduct = "romantic-report-v1";

export function guideCommerce(
  step: "view_item" | "begin_checkout" | "add_payment_info",
  kind?: GenderSelection["relationshipKind"],
) {
  const name =
    kind === "friend"
      ? "Pakit 친구 관계 설명서"
      : kind === "romantic"
        ? "Pakit 연인 관계 설명서"
        : "Pakit 관계 설명서";
  send(step, {
    product_code: guideProduct,
    currency: "KRW",
    value: SALE_PRICE,
    items: [{ item_id: guideProduct, item_name: name, price: SALE_PRICE, quantity: 1 }],
    ...(kind && { relationship_kind: kind }),
    ...(step === "add_payment_info" && { payment_type: "KakaoPay" }),
  });
}

export function guideOutcome(
  orderId: string,
  outcome: "pay_canceled" | "pay_failed" | "verify_error" | "report_error" | "report_view",
) {
  const action = "relationship_guide_" + outcome;
  if (orderId && firstInSession(action + ":" + orderId))
    send(action, { product_code: guideProduct });
}
