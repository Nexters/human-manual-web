import { guideCommerce, startGuideLogin } from "@/lib/google-analytics/guide";
import { useState } from "react";
import axios from "axios";
import {
  prepareKakaoPayPayment,
  selectKakaoPayRedirectUrl,
  startKakaoLogin,
  syncMyResult,
} from "@/api/payment";
import { savePaymentFlowContext } from "@/lib/paymentFlow";
import type { RelationshipKind } from "@/lib/relationshipKind";

interface KakaoPayCheckoutInput {
  mine: string;
  friend: string;
  mineGender: string;
  partnerGender: string;
  relationshipKind: RelationshipKind;
  concern: string;
}

export function useKakaoPayCheckout({
  mine,
  friend,
  mineGender,
  partnerGender,
  relationshipKind,
  concern,
}: KakaoPayCheckoutInput) {
  const [isPaying, setIsPaying] = useState(false);

  const pay = async () => {
    if (isPaying) return;
    setIsPaying(true);
    try {
      await syncMyResult(mine);
      const payment = await prepareKakaoPayPayment({
        mine_result_code: mine,
        partner_result_code: friend,
        mine_gender: mineGender,
        partner_gender: partnerGender,
        relationship_kind: relationshipKind,
        ...(concern.trim() ? { concern: concern.trim() } : {}),
      });
      savePaymentFlowContext(payment.order_id, { mine, friend });
      const url = selectKakaoPayRedirectUrl(payment);
      guideCommerce("add_payment_info", relationshipKind);
      window.location.assign(url);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        startGuideLogin(mine, friend);
        startKakaoLogin(window.location.href);
        return;
      }
      setIsPaying(false);
      throw error;
    }
  };

  return { pay, isPaying };
}
