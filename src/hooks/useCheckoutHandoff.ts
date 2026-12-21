import {
  getPendingGenderSelection,
  savePendingGenderSelection,
  type GenderSelection,
} from "@/lib/paymentFlow";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { startGuideLogin, trackGuide } from "@/lib/google-analytics/guide";
import { useCallback, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { startKakaoLogin, syncMyResult } from "@/api/payment";
import { reportPaths } from "@/components/relationshipReport/reportFlow";
import { useToast } from "@/hooks/useToast";

/**
 * 입력을 다 받은 다음 결제 페이지로 넘기는 한 걸음. 결과를 계정에 붙여야 결제할 수 있어서
 * 로그인 전이면 카카오 로그인을 거쳐 결제 페이지로 돌아온다.
 */
export function useCheckoutHandoff(mine: string, friend: string, guideEntry: "card" | "intro") {
  const navigate = useNavigate();
  const { open: openToast } = useToast();
  const [isContinuing, setIsContinuing] = useState(false);

  const [isOpen, setIsOpen] = useState(false);
  const onClose = useCallback(() => setIsOpen(false), []);
  const openSheet = () => {
    if (isContinuing || isOpen) return;
    trackEvent({
      ...GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_INPUT_OPEN,
      label: guideEntry,
      guideEntry,
    });
    setIsOpen(true);
  };
  const onConfirm = (selection: GenderSelection) => {
    const pending = { ...selection, guideEntry };
    trackGuide(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_GENDER_COMPLETE, pending);
    savePendingGenderSelection(mine, friend, pending);
    onClose();
    setIsContinuing(true);
    void syncMyResult(mine)
      .then(() => navigate(reportPaths.checkout(mine, friend)))
      .catch((error) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          const returnTo = new URL(reportPaths.checkout(mine, friend), window.location.origin);
          startGuideLogin(mine, friend);
          startKakaoLogin(returnTo.href);
          return;
        }
        setIsContinuing(false);
        openToast("로그인을 확인하지 못했어요. 잠시 후 다시 시도해주세요");
      });
  };

  const sheet = isOpen
    ? { initial: getPendingGenderSelection(mine, friend), onClose, onConfirm }
    : null;
  return { isContinuing, openSheet, sheet };
}
