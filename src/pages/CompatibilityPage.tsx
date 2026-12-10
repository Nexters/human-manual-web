import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import TopBar from "@/components/shared/TopBar";
import InfoCard from "@/components/shared/InfoCard";
import Typography from "@/components/shared/Typography";
import MatchupProfileCard from "@/components/compatibility/MatchupProfileCard";
import SynergyScoreCard from "@/components/compatibility/SynergyScoreCard";
import DetailAccordionItem from "@/components/compatibility/DetailAccordionItem";
import { DETAIL_CONTENT, DETAIL_ORDER } from "@/components/compatibility/detailAnalysisContent";
import LongTermTipCard from "@/components/compatibility/LongTermTipCard";
import RelationshipGuidePurchaseCard from "@/components/compatibility/RelationshipGuidePurchaseCard";
import NextChemiSection from "@/components/compatibility/NextChemiSection";
import CompatibilityPageSkeleton from "@/components/compatibility/skeleton";
import CoupangPartnersAd from "@/components/shared/CoupangPartnersAd";
import { useCompatibility } from "@/hooks/useCompatibility";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useToast } from "@/hooks/useToast";
import { useFontsReady } from "@/hooks/useFontsReady";
import { canUseSystemShare, share } from "@/utils/share";
import { takeResultCode } from "@/lib/resultCode";
import { usePrimaryResult } from "@/hooks/usePrimaryResult";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { PRETENDARD_FONT_SPEC } from "@/constants/fonts";
import { savePaymentFlowContext } from "@/lib/paymentFlow";
import type { CompatibilityDetailOutput } from "@/types/compatibility";

type DetailKey = CompatibilityDetailOutput["key"];

// 매치업 프로필 카드와 상세 분석 카드가 더 이상 커스텀 폰트를 쓰지 않아,
// 이 페이지는 기본 프리텐다드 프리로드만 필요하다.
const COMPATIBILITY_PAGE_FONT_SPECS = [PRETENDARD_FONT_SPEC];

// 팁 문장 뒤에 이어지는 것처럼 보이게 흐리게 까는 자리 채움 문구. 화면 낭독기에는 읽히지 않는다.
const LOCKED_TIP_FILLER =
  "서운한 마음이 쌓이기 전에 짧은 신호를 먼저 보내고, 서로 편한 타이밍을 정해두면 훨씬 편해져요.";

export default function CompatibilityPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // 공유 시트에서 복사한 값은 링크 뒤에 설명 문구가 눌러붙어 오므로, 코드만 떼어내 쓴다.
  const mine = takeResultCode(searchParams.get("mine")) ?? "";
  const friend = takeResultCode(searchParams.get("friend")) ?? "";

  const { data, isLoading, isError } = useCompatibility(mine, friend);
  const { open: openToast } = useToast();
  // 기존 케미 URL은 그대로 열람하고, 다음 친구 초대는 대표 결과로 시작한다.
  const { code: savedResultCode } = usePrimaryResult();
  // 저장된 코드가 삭제·만료됐으면 조회가 실패한다. 그때만 코드 없음으로 되돌린다 —
  // 하단 "새 친구와 케미 보기" 가 죽은 코드로 링크를 만들면 안 된다.
  const { data: myResult, isError: myResultError } = useAssessmentResult(savedResultCode ?? "");
  const hasMyCode = Boolean(savedResultCode) && !myResultError;
  const fontsReady = useFontsReady(COMPATIBILITY_PAGE_FONT_SPECS);
  const relationshipGuideRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!data || !fontsReady || window.location.hash !== "#relationship-guide") return;
    requestAnimationFrame(() => {
      relationshipGuideRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [data, fontsReady]);

  // 상세 내용을 바로 읽을 수 있도록 모두 펼치고, 각 칸은 독립적으로 접을 수 있다.
  const [openKeys, setOpenKeys] = useState<Set<DetailKey>>(() => new Set(DETAIL_ORDER));
  const toggleDetail = (key: DetailKey) => {
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // 친구 초대 링크로 바로 들어온 경우 앱 안에 쌓인 히스토리가 없어, 뒤로가기가
  // 앱 밖(원래 있던 카톡 등)으로 나가버린다. 그럴 땐 온보딩으로 보낸다.
  const handleBack = () => {
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    navigate("/");
  };

  const topBar = <TopBar title="친구와의 케미" onBack={handleBack} className="bg-gray-00" />;

  if (!mine || !friend) {
    return (
      <div className="bg-gray-00 flex min-h-dvh flex-col">
        {topBar}
        <div className="flex flex-1 items-center justify-center px-5 text-center">
          <Typography variant="me2" className="text-gray-07">
            잘못된 접근이에요. 친구 초대 링크로 다시 시도해주세요.
          </Typography>
        </div>
      </div>
    );
  }

  if (isLoading || !fontsReady) {
    return <CompatibilityPageSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="bg-gray-00 flex min-h-dvh flex-col">
        {topBar}
        <div className="flex flex-1 items-center justify-center px-5 text-center">
          <Typography variant="me2" className="text-gray-07">
            케미 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.
          </Typography>
        </div>
      </div>
    );
  }

  // headline 은 "찰떡궁합 환상의 장난감" 처럼 항상 "~~ 장난감" 꼴로 온다.
  // 마지막 낱말만 남기고 앞부분을 포인트 컬러로 가른다.
  const headlineWords = data.headline.replaceAll("궁합", "케미").trim().split(/\s+/);
  const headlineNoun = headlineWords.at(-1) ?? "";
  const headlineModifier = headlineWords.slice(0, -1).join(" ");

  // 저장된 내 코드로 초대 링크를 만든다. 이 링크를 받은 친구 화면에서 나와의 케미가 열린다.
  const handleCopyMyChemiLink = async (resultCode: string) => {
    if (!resultCode) return;
    const url = new URL("/", window.location.origin);
    url.searchParams.set("friend", resultCode);

    try {
      await navigator.clipboard.writeText(url.toString());
    } catch {
      // 클립보드 권한이 없는 환경에서도 안내는 그대로 노출한다
    }
    trackEvent({
      ...GA_EVENTS.ONBOARDING.COMPATIBILITY_START,
      label: "케미페이지_내케미링크복사",
    });
    openToast("내 케미 링크를 복사했어요");
  };

  const handleShare = () => {
    trackEvent(GA_EVENTS.COMPATIBILITY.RESULT_SHARE);
    return share({
      title: data.headline,
      text: data.description,
      url: window.location.href,
    });
  };

  const handleRetestMine = () => {
    navigate(`/?friend=${encodeURIComponent(friend)}&start=1`);
  };

  const handleRequestFriendRetest = async () => {
    const url = new URL("/", window.location.origin);
    url.searchParams.set("friend", mine);
    url.searchParams.set("start", "1");
    const usesSystemShare = canUseSystemShare();

    await share({
      text: `${data.friend.nickname}님, 우리 새 결과로 케미 다시 봐요!\n${url.toString()}`,
    });
    if (!usesSystemShare) openToast("새 테스트 요청 링크를 복사했어요");
  };

  const hasPurchasedRelationshipReport =
    data.relationship_report?.status === "READY" ||
    data.relationship_report?.status === "PAID_PENDING_REPORT";

  const scrollToRelationshipGuide = () =>
    relationshipGuideRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });

  // 팁 아래 버튼과 서운함 항목의 화해법 버튼은 유료 설명서로 바로 잇는다.
  // 옛날 결과가 섞여 결제할 수 없는 쌍은 재검사 안내가 있는 아래 결제 카드로 내려보낸다.
  const openRelationshipGuideFrom = (event: {
    action: string;
    category: string;
    label: string;
  }) => {
    trackEvent(event);
    const canOpen =
      hasPurchasedRelationshipReport || (!data.mine.is_legacy && !data.friend.is_legacy);
    if (canOpen) openRelationshipGuide();
    else scrollToRelationshipGuide();
  };

  const handleRelationshipGuideAction = () => {
    trackEvent(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_PURCHASE_CLICK);
    openRelationshipGuide();
  };

  const openRelationshipGuide = () => {
    const paidOrderId = data.relationship_report?.order_id;
    if (hasPurchasedRelationshipReport && paidOrderId) {
      savePaymentFlowContext(paidOrderId, { mine, friend });
      navigate(
        `/payments/kakaopay/complete?order_id=${encodeURIComponent(paidOrderId)}&status=approved`,
      );
      return;
    }
    navigate(
      `/compatibility/report/gender?mine=${encodeURIComponent(mine)}&friend=${encodeURIComponent(friend)}`,
    );
  };

  return (
    <div className="bg-gray-00 flex min-h-dvh flex-col">
      {topBar}

      <div className="flex flex-1 flex-col gap-8 bg-gray-00 px-5 pt-[54px] pb-8">
        {/* ------- 헤드라인 (프로필 위) ------ */}
        <div className="flex flex-col items-center gap-1 text-center">
          <Typography variant="h2" className="text-gray-08">
            <span className="text-sub-4">{headlineModifier}</span>
            {headlineModifier && " "}
            {headlineNoun}
          </Typography>
          <Typography variant="me2" className="text-gray-07">
            {data.description}
          </Typography>
        </div>

        {/* ------- 매치업 프로필 ------ */}
        <div className="flex items-start justify-center gap-4">
          <MatchupProfileCard
            nickname={data.mine.nickname}
            noun={data.mine.noun}
            image={data.mine.image_url}
            imageAlt={`${data.mine.noun} 캐릭터`}
            onViewResult={() => navigate(`/result/${mine}`)}
          />
          <div className="flex h-[134px] items-center justify-center">
            <Typography variant="h2" className="text-gray-03">
              ×
            </Typography>
          </div>
          <MatchupProfileCard
            nickname={data.friend.nickname}
            noun={data.friend.noun}
            image={data.friend.image_url}
            imageAlt={`${data.friend.noun} 캐릭터`}
            onViewResult={() => navigate(`/result/${friend}`)}
          />
        </div>

        <SynergyScoreCard
          score={data.synergy.score}
          label={data.synergy.title}
          description={data.synergy.description}
          tags={data.synergy.tags}
        />

        {/* ------- 함께 있을 때 기억해주세요 (뒷문장은 유료 설명서 미리보기) ------ */}
        <div className="flex flex-col gap-4">
          <Typography variant="h2" className="text-gray-08 text-center">
            함께 있을 때 기억해주세요
          </Typography>

          {data.tips.map((tip) => (
            <InfoCard
              key={tip.target}
              icon={
                <img
                  src={tip.image_url}
                  alt={`${tip.title} 캐릭터`}
                  className="size-14 object-contain"
                />
              }
              title={tip.title}
              description={
                <>
                  {tip.description}
                  <button
                    type="button"
                    aria-label="서로에게 해줄 말 이어서 보기"
                    onClick={() =>
                      openRelationshipGuideFrom(
                        GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_TIPS_CLICK,
                      )
                    }
                    className="relative mt-2 block w-full cursor-pointer rounded-[8px] text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span aria-hidden="true" className="line-clamp-2 block blur-[4px] select-none">
                      {LOCKED_TIP_FILLER}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-sub-4 mt-1 block text-right text-[13px] font-semibold"
                    >
                      이어서 보기 ›
                    </span>
                  </button>
                </>
              }
            />
          ))}

          <button
            type="button"
            onClick={() =>
              openRelationshipGuideFrom(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_TIPS_CLICK)
            }
            className="bg-sub-5 text-sub-4 flex h-12 w-full items-center justify-center rounded-[12px] text-[15px] font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 active:opacity-80"
          >
            서로에게 해줄 말 이어서 보기
          </button>
        </div>

        {/* ------- 우리 사이 더 자세히 보기 (아코디언) ------ */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-1 text-center">
            <Typography variant="h2" className="text-gray-08">
              우리 사이 더 자세히 보기
            </Typography>
            <Typography variant="me2" className="text-gray-07">
              우리 사이를 자세히 살펴봐요
            </Typography>
          </div>

          <div className="flex flex-col gap-[10px]">
            {DETAIL_ORDER.map((key) => {
              const detail = data.details.find((item) => item.key === key);
              if (!detail) return null;
              const content = DETAIL_CONTENT[key];
              return (
                <DetailAccordionItem
                  key={key}
                  icon={content.icon}
                  question={content.question}
                  description={detail.description}
                  isOpen={openKeys.has(key)}
                  onToggle={() => toggleDetail(key)}
                >
                  {key === "conflict" && (
                    <div className="border-gray-02 mt-4 border-t pt-4">
                      <Typography variant="sb4" className="text-gray-09 break-keep">
                        우리 사이에 서운함은 왜 생길까요?
                      </Typography>
                      {/* 흐린 줄과 링크 문구를 한 버튼으로 묶어, 흐린 부분을 눌러도 이동한다. */}
                      <button
                        type="button"
                        onClick={() =>
                          openRelationshipGuideFrom(
                            GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_CONFLICT_CLICK,
                          )
                        }
                        className="block w-full cursor-pointer rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        <span aria-hidden="true" className="my-3 flex flex-col gap-2 blur-[4px]">
                          <span className="bg-gray-03 block h-3 w-4/5 rounded" />
                          <span className="bg-gray-03 block h-3 w-3/5 rounded" />
                        </span>
                        <span className="text-sub-4 block py-2 text-[14px] font-semibold">
                          우리만의 화해법 보러가기
                        </span>
                      </button>
                    </div>
                  )}
                </DetailAccordionItem>
              );
            })}
          </div>
        </div>

        <LongTermTipCard
          title={data.relationship_tip.title}
          description={data.relationship_tip.description}
        />

        <div id="relationship-guide" ref={relationshipGuideRef} className="scroll-mt-20">
          <RelationshipGuidePurchaseCard
            mineNickname={data.mine.nickname}
            friendNickname={data.friend.nickname}
            hasPurchased={hasPurchasedRelationshipReport}
            mineIsLegacy={data.mine.is_legacy}
            friendIsLegacy={data.friend.is_legacy}
            onPurchase={handleRelationshipGuideAction}
            onRetestMine={handleRetestMine}
            onRequestFriendRetest={() => void handleRequestFriendRetest()}
          />
        </div>
      </div>

      {/* ------- 다른 친구랑 케미 보기 ------ */}
      <NextChemiSection
        myNickname={data.mine.nickname}
        myImageUrl={hasMyCode ? myResult?.overview.image_url : undefined}
        hasMyCode={hasMyCode}
        onShareMyChemiLink={() => void handleCopyMyChemiLink(savedResultCode ?? "")}
        onStartTest={() => navigate("/", { state: { startTest: true } })}
        onShareChemiPage={() => void handleShare()}
      />

      {/* ------- 쿠팡 파트너스 광고 ------ */}
      <CoupangPartnersAd />
    </div>
  );
}
