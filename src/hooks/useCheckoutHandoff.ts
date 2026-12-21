import { startGuideLogin } from "@/lib/google-analytics/guide";
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { startKakaoLogin, syncMyResult } from "@/api/payment";
import { reportPaths } from "@/components/relationshipReport/reportFlow";
import { useToast } from "@/hooks/useToast";

/**
 * 입력을 다 받은 다음 결제 페이지로 넘기는 한 걸음. 결과를 계정에 붙여야 결제할 수 있어서
 * 로그인 전이면 카카오 로그인을 거쳐 결제 페이지로 돌아온다.
 */
export function useCheckoutHandoff() {
  const navigate = useNavigate();
  const { open: openToast } = useToast();
  const [isContinuing, setIsContinuing] = useState(false);

  const continueToCheckout = (mine: string, friend: string) => {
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

  return { isContinuing, continueToCheckout };
}
