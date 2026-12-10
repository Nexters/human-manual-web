import { useState, type ReactNode } from "react";
import axios from "axios";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import TopBar from "@/components/shared/TopBar";
import Typography from "@/components/shared/Typography";
import SampleReportLink from "@/components/relationshipReport/SampleReportLink";
import RelationshipGuidePurchaseCard from "@/components/compatibility/RelationshipGuidePurchaseCard";
import { useCompatibility } from "@/hooks/useCompatibility";
import { useToast } from "@/hooks/useToast";
import { startKakaoLogin, syncMyResult } from "@/api/payment";
import { takeResultCode } from "@/lib/resultCode";
import { cn } from "@/lib/cn";
import { getPendingGenderSelection, savePaymentFlowContext } from "@/lib/paymentFlow";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { FROM_CARD, reportPaths } from "@/components/relationshipReport/reportFlow";

function CenterMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-5 text-center">
      <Typography variant="me2" className="text-gray-07 break-keep">
        {children}
      </Typography>
    </div>
  );
}

// 성별 선택 화면과 같은 색을 쓴다: 여자는 핑크, 남자는 파랑.
const GENDER_BADGE: Record<string, { short: string; badge: string; avatar: string }> = {
  여자: { short: "여", badge: "bg-sub-4", avatar: "bg-[#fff3f8]" },
  남자: { short: "남", badge: "bg-main", avatar: "bg-[#f2f6ff]" },
};

function PersonGenderChip({
  nickname,
  imageUrl,
  gender,
}: {
  nickname: string;
  imageUrl: string;
  gender: string;
}) {
  const style = GENDER_BADGE[gender];
  return (
    <div className="border-gray-02 flex min-w-0 flex-1 items-center gap-1.5 rounded-full border bg-white py-1 pr-2 pl-1">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", style?.avatar)}>
        <img src={imageUrl} alt="" className="size-7 object-contain" />
      </span>
      <span className="text-gray-09 min-w-0 flex-1 truncate text-[14px] font-bold tracking-[-0.4px]">
        {nickname}
      </span>
      <span
        aria-label={gender}
        className={cn(
          "grid size-[22px] shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white",
          style?.badge ?? "bg-gray-05",
        )}
      >
        {style?.short ?? gender}
      </span>
    </div>
  );
}

// 성별을 고른 뒤 보여주는 설명서 소개 페이지. 직접 입력한 내용을 가격 바로 위에 다시 보여주고,
// 결제 버튼을 누르면 결과를 계정에 연결한 뒤 결제 페이지로 보낸다(로그인 전이면 카카오 로그인).
export default function RelationshipGuideIntroPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mine = takeResultCode(searchParams.get("mine")) ?? "";
  const friend = takeResultCode(searchParams.get("friend")) ?? "";
  const from = searchParams.get("from");
  const { data, isLoading, isError } = useCompatibility(mine, friend);
  const { open: openToast } = useToast();
  const [genderSelection] = useState(() => getPendingGenderSelection(mine, friend));
  const [isContinuing, setIsContinuing] = useState(false);

  const topBar = (
    <TopBar
      title="맞춤 관계 설명서"
      onBack={() => navigate(reportPaths.gender(mine, friend, from))}
    />
  );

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
  if (!genderSelection) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
          <Typography variant="me2" className="text-gray-07">
            두 사람의 성별을 먼저 선택해주세요.
          </Typography>
          <Link
            to={reportPaths.gender(mine, friend, from)}
            className="rounded-[12px] bg-gray-09 px-5 py-3 text-white"
          >
            성별 선택하기
          </Link>
        </div>
      </div>
    );
  }

  const report = data.relationship_report;
  const hasPurchased = report?.status === "READY" || report?.status === "PAID_PENDING_REPORT";

  const handlePurchase = () => {
    if (isContinuing) return;
    trackEvent(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_INTRO_CLICK);
    if (hasPurchased && report?.order_id) {
      savePaymentFlowContext(report.order_id, { mine, friend });
      navigate(
        `/payments/kakaopay/complete?order_id=${encodeURIComponent(report.order_id)}&status=approved`,
      );
      return;
    }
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

  const backToCompatibility = () =>
    navigate(
      `/compatibility?mine=${encodeURIComponent(mine)}&friend=${encodeURIComponent(friend)}`,
    );

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      {topBar}

      <div className="flex flex-1 flex-col gap-5 px-5 pt-6 pb-10">
        {/* ------- 직접 입력한 내용 다시 보여주기 ------ */}
        <section
          aria-label="선택한 성별"
          className="border-gray-02 flex flex-col gap-3 rounded-[20px] border bg-[#fafbfc] px-4 py-4"
        >
          <div className="flex items-center justify-between gap-3">
            <Typography variant="me4" className="text-gray-06 font-semibold">
              이 정보로 설명서를 만들어요
            </Typography>
            <Link
              to={reportPaths.gender(mine, friend, from)}
              className="border-gray-02 text-gray-06 shrink-0 rounded-full border bg-white px-2.5 py-1 text-[12px] font-semibold"
            >
              수정
            </Link>
          </div>

          <div className="flex items-center gap-1.5">
            <PersonGenderChip
              nickname={data.mine.nickname}
              imageUrl={data.mine.image_url}
              gender={genderSelection.mineGender}
            />
            <span aria-hidden="true" className="text-gray-03 shrink-0 text-[15px] font-bold">
              ×
            </span>
            <PersonGenderChip
              nickname={data.friend.nickname}
              imageUrl={data.friend.image_url}
              gender={genderSelection.partnerGender}
            />
          </div>

          <p className="text-red flex items-center gap-1 text-[12px] font-semibold tracking-[-0.3px]">
            <span
              aria-hidden="true"
              className="bg-red grid size-3.5 place-items-center rounded-full text-[9px] leading-none text-white"
            >
              !
            </span>
            잘못 선택해도 환불되지 않으니 한 번 더 확인해주세요
          </p>
        </section>

        {/* 결제 카드에서 온 사람은 방금 판매 카드를 봤으니 확인·가격·버튼만 둔다.
            옛날 결과는 결제할 수 없어 재검사 안내가 있는 전체 카드를 그대로 보여준다. */}
        {from === FROM_CARD && !data.mine.is_legacy && !data.friend.is_legacy ? (
          <section aria-label="결제" className="mt-1">
            <div className="flex items-end justify-between gap-3">
              <Typography variant="me3" className="min-w-0 pb-1 text-gray-06 break-keep">
                {data.mine.nickname}님과 {data.friend.nickname}님의 관계 설명서
              </Typography>
              <span className="shrink-0 text-[32px] leading-none font-bold tracking-[-1.28px] text-gray-09">
                990원
              </span>
            </div>
            <button
              type="button"
              onClick={handlePurchase}
              disabled={isContinuing}
              className="bg-sub-4 mt-5 flex h-[58px] w-full items-center justify-center rounded-[14px] text-white shadow-[0_10px_22px_rgba(255,58,180,0.18)] transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60"
            >
              <Typography variant="h2" as="span">
                {hasPurchased ? "맞춤 관계 설명서 바로 보기" : "990원 결제하러 가기"}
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
            hasPurchased={hasPurchased}
            mineIsLegacy={data.mine.is_legacy}
            friendIsLegacy={data.friend.is_legacy}
            onPurchase={handlePurchase}
            onRetestMine={backToCompatibility}
            onRequestFriendRetest={backToCompatibility}
          />
        )}
      </div>
    </div>
  );
}
