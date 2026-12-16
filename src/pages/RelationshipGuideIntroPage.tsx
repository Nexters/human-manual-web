import { useCallback, useState, type ReactNode } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import TopBar from "@/components/shared/TopBar";
import Typography from "@/components/shared/Typography";
import SampleReportLink from "@/components/relationshipReport/SampleReportLink";
import RelationshipGuidePurchaseCard from "@/components/compatibility/RelationshipGuidePurchaseCard";
import GenderSheet from "@/components/relationshipReport/GenderSheet";
import { useCompatibility } from "@/hooks/useCompatibility";
import { useToast } from "@/hooks/useToast";
import { startKakaoLogin, syncMyResult } from "@/api/payment";
import { takeResultCode } from "@/lib/resultCode";
import {
  getPendingGenderSelection,
  savePaymentFlowContext,
  savePendingGenderSelection,
  type GenderSelection,
} from "@/lib/paymentFlow";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { FROM_CARD, reportPaths } from "@/components/relationshipReport/reportFlow";
import { guessRelationshipKind } from "@/lib/relationshipKind";
import { DISCOUNT_PERCENT, LIST_PRICE, SALE_PRICE } from "@/constants/price";

function CenterMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-5 text-center">
      <Typography variant="me2" className="text-gray-07 break-keep">
        {children}
      </Typography>
    </div>
  );
}

// 결제 흐름의 첫 화면인 설명서 소개 페이지. 내용과 가격을 먼저 보여주고, 결제 버튼을 누르면
// 성별 바텀시트를 연다. 성별을 고르면 결과를 계정에 연결한 뒤 결제 페이지로 보낸다
// (로그인 전이면 카카오 로그인).
export default function RelationshipGuideIntroPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mine = takeResultCode(searchParams.get("mine")) ?? "";
  const friend = takeResultCode(searchParams.get("friend")) ?? "";
  const from = searchParams.get("from");
  const { data, isLoading, isError } = useCompatibility(mine, friend);
  const { open: openToast } = useToast();
  const [isContinuing, setIsContinuing] = useState(false);
  const [isGenderSheetOpen, setIsGenderSheetOpen] = useState(false);
  const closeGenderSheet = useCallback(() => setIsGenderSheetOpen(false), []);

  const backToCompatibility = () =>
    navigate(
      `/compatibility?mine=${encodeURIComponent(mine)}&friend=${encodeURIComponent(friend)}`,
    );

  const topBar = <TopBar title="맞춤 관계 설명서" onBack={backToCompatibility} />;

  if (!mine || !friend) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <CenterMessage>케미 정보를 찾을 수 없어요. 케미 결과에서 다시 시작해주세요.</CenterMessage>
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <CenterMessage>설명서를 준비하고 있어요</CenterMessage>
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <CenterMessage>정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.</CenterMessage>
      </div>
    );
  }
  const report = data.relationship_report;
  const hasPurchased = report?.status === "READY" || report?.status === "PAID_PENDING_REPORT";

  const handlePurchase = () => {
    if (isContinuing) return;
    if (hasPurchased && report?.order_id) {
      savePaymentFlowContext(report.order_id, { mine, friend });
      navigate(
        `/payments/kakaopay/complete?order_id=${encodeURIComponent(report.order_id)}&status=approved`,
      );
      return;
    }
    trackEvent(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_INTRO_CLICK);
    setIsGenderSheetOpen(true);
  };

  const handleGenderConfirm = (selection: GenderSelection) => {
    trackEvent(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_GENDER_COMPLETE);
    savePendingGenderSelection(mine, friend, selection);
    setIsGenderSheetOpen(false);
    setIsContinuing(true);
    void syncMyResult(mine)
      .then(() => navigate(reportPaths.checkout(mine, friend)))
      .catch((error) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          const returnTo = new URL(reportPaths.checkout(mine, friend), window.location.origin);
          startKakaoLogin(returnTo.href);
          return;
        }
        setIsContinuing(false);
        openToast("로그인을 확인하지 못했어요. 잠시 후 다시 시도해주세요");
      });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      {topBar}

      <div className="flex flex-1 flex-col gap-5 px-5 pt-6 pb-10">
        {/* 결제 카드에서 온 사람은 방금 판매 카드를 봤으니 확인·가격·버튼만 둔다.
            옛날 결과는 결제할 수 없어 재검사 안내가 있는 전체 카드를 그대로 보여준다. */}
        {from === FROM_CARD && !data.mine.is_legacy && !data.friend.is_legacy ? (
          <section aria-label="결제" className="mt-1">
            {/* 방금 본 카드와 같은 가격 표시를 쓴다. 한쪽만 맨 가격이면 할인이 사라진 것처럼 보인다. */}
            <Typography variant="me3" className="text-gray-06 break-keep">
              {data.mine.nickname}님과 {data.friend.nickname}님의 관계 설명서
            </Typography>
            <div className="mt-3 flex items-end justify-between gap-3">
              <span className="bg-sub-4 shrink-0 rounded-full px-3 py-1.5 text-[13px] leading-none font-bold text-white">
                🎉 오픈 특가 {DISCOUNT_PERCENT}% 할인
              </span>
              <div className="shrink-0 text-right">
                <span className="text-gray-05 block text-[15px] leading-none font-medium line-through">
                  {LIST_PRICE.toLocaleString()}원
                </span>
                <span className="text-gray-09 mt-1.5 block text-[38px] leading-none font-bold tracking-[-1.5px]">
                  {SALE_PRICE.toLocaleString()}원
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handlePurchase}
              disabled={isContinuing}
              className="bg-sub-4 mt-5 flex h-[58px] w-full items-center justify-center rounded-[14px] text-white shadow-[0_10px_22px_rgba(255,58,180,0.18)] transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60"
            >
              <Typography variant="h2" as="span">
                {hasPurchased
                  ? "맞춤 관계 설명서 바로 보기"
                  : `${SALE_PRICE.toLocaleString()}원 결제하러 가기`}
              </Typography>
            </button>
            <SampleReportLink />
            <Typography variant="me4" className="mt-3 text-center text-gray-05 break-keep">
              🔒 결제한 나만 볼 수 있고, 상대에게는 공개되지 않아요
            </Typography>
          </section>
        ) : (
          <RelationshipGuidePurchaseCard
            mineNickname={data.mine.nickname}
            friendNickname={data.friend.nickname}
            weakestDetail={[...data.details].sort((a, b) => a.score - b.score)[0]}
            relationshipKind={guessRelationshipKind(data.mine.gender, data.friend.gender)}
            hasPurchased={hasPurchased}
            mineIsLegacy={data.mine.is_legacy}
            friendIsLegacy={data.friend.is_legacy}
            onPurchase={handlePurchase}
            onRetestMine={backToCompatibility}
            onRequestFriendRetest={backToCompatibility}
          />
        )}
      </div>

      {isGenderSheetOpen && (
        <GenderSheet
          mine={data.mine}
          friend={data.friend}
          initial={getPendingGenderSelection(mine, friend)}
          onClose={closeGenderSheet}
          onConfirm={handleGenderConfirm}
        />
      )}
    </div>
  );
}
