import friendBear from "@/assets/img/result/share/bear.png";
import questionMark from "@/assets/img/result/share/question.png";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import TopBar from "@/components/shared/TopBar";
import InfoCard from "@/components/shared/InfoCard";
import Typography from "@/components/shared/Typography";
import MatchupProfileCard from "@/components/compatibility/MatchupProfileCard";
import { findMission } from "@/components/result/chemiGacha/missions";
import ReceivedMission from "@/components/result/chemiGacha/ReceivedMission";
import ChemiScoreBadge from "@/components/compatibility/ChemiScoreBadge";
import Chip from "@/components/shared/Chip";
import DetailAccordionItem from "@/components/compatibility/DetailAccordionItem";
import { DETAIL_CONTENT, DETAIL_ORDER } from "@/components/compatibility/detailAnalysisContent";
import LongTermTipCard from "@/components/compatibility/LongTermTipCard";
import RelationshipGuidePurchaseCard from "@/components/compatibility/RelationshipGuidePurchaseCard";
import { guessRelationshipKind } from "@/lib/relationshipKind";
import NextChemiSection from "@/components/compatibility/NextChemiSection";
import LockedPreview from "@/components/compatibility/LockedPreview";
import { FROM_CARD, reportPaths } from "@/components/relationshipReport/reportFlow";
import CompatibilityPageSkeleton from "@/components/compatibility/skeleton";
import TrackOnView from "@/components/shared/TrackOnView";
import { reportPurchaseClick } from "@/api/compatibility";
import { useCompatibility } from "@/hooks/useCompatibility";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useToast } from "@/hooks/useToast";
import { useFontsReady } from "@/hooks/useFontsReady";
import { canUseSystemShare, copyForShare, share } from "@/utils/share";
import { useChemiShareModal } from "@/hooks/useChemiShareModal";
import { takeResultCode } from "@/lib/resultCode";
import { usePrimaryResult } from "@/hooks/usePrimaryResult";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { entryState, readEntry } from "@/lib/google-analytics/entry";
import { firstInSession } from "@/lib/google-analytics/firstInSession";
import { PRETENDARD_FONT_SPEC } from "@/constants/fonts";
import GenderSheet from "@/components/relationshipReport/GenderSheet";
import { useCheckoutHandoff } from "@/hooks/useCheckoutHandoff";
import {
  getPendingGenderSelection,
  savePaymentFlowContext,
  savePendingGenderSelection,
  type GenderSelection,
} from "@/lib/paymentFlow";
import type { CompatibilityDetailOutput } from "@/types/compatibility";

type DetailKey = CompatibilityDetailOutput["key"];

// 매치업 프로필 카드와 상세 분석 카드가 더 이상 커스텀 폰트를 쓰지 않아,
// 이 페이지는 기본 프리텐다드 프리로드만 필요하다.
const COMPATIBILITY_PAGE_FONT_SPECS = [PRETENDARD_FONT_SPEC];

// 유료 설명서 미리보기로 흐리게 까는 자리 채움 문구. 화면 낭독기에는 읽히지 않는다.
const LOCKED_TIP_FILLER =
  "서운한 마음이 쌓이기 전에 짧은 신호를 먼저 보내고, 서로 편한 타이밍을 정해두면 훨씬 편해져요.";
const LOCKED_CONFLICT_FILLER =
  "같은 장면에서 한 사람은 바로 풀고 싶고 다른 사람은 정리할 시간이 필요해서, 기다림이 서운함으로 바뀌는 순간이 있어요.";

// 서버 compatibility_headline과 같은 구간. 만점은 별도 문구로 강조한다.
function invitePrompt(score: number) {
  if (score === 100) return { icon: "💎", text: "전설의 100점 조합 발견! 또 있을까?" };
  if (score >= 88) return { icon: "🏆", text: "내 친구 중 한정판이 또 있을까?" };
  if (score >= 76) return { icon: "🔥", text: `${score}점 넘을 것 같은 친구 있어?` };
  if (score >= 64) return { icon: "👀", text: "내 설명서 없이도 통할 친구는?" };
  return { icon: "🧩", text: "우린 환장! 그럼 내 환상의 짝꿍은?" };
}

export default function CompatibilityPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // 공유 시트에서 복사한 값은 링크 뒤에 설명 문구가 눌러붙어 오므로, 코드만 떼어내 쓴다.
  const mine = takeResultCode(searchParams.get("mine")) ?? "";
  const friend = takeResultCode(searchParams.get("friend")) ?? "";

  const mission = findMission(searchParams.get("mission"));
  const { data, isLoading, isError } = useCompatibility(mine, friend);
  const { open: openToast } = useToast();
  // 기존 케미 URL은 그대로 열람하고, 다음 친구 초대는 대표 결과로 시작한다.
  const { code: savedResultCode, isPending: primaryPending } = usePrimaryResult();
  // 저장된 코드가 삭제·만료됐으면 조회가 실패한다. 그때만 코드 없음으로 되돌린다 —
  // 하단 "새 친구와 케미 보기" 가 죽은 코드로 링크를 만들면 안 된다.
  const {
    data: myResult,
    isError: myResultError,
    isLoading: loadingMine,
  } = useAssessmentResult(savedResultCode ?? "");
  const hasMyCode = Boolean(savedResultCode) && !myResultError;
  const inviter =
    savedResultCode && myResult && !myResultError ? { code: savedResultCode } : undefined;
  const inviteFromScore = useChemiShareModal(inviter, "케미페이지_상단");
  const inviteFromBottom = useChemiShareModal(inviter, "케미페이지_하단");
  const fontsReady = useFontsReady(COMPATIBILITY_PAGE_FONT_SPECS);
  const relationshipGuideRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  useEffect(() => {
    if (!data || !firstInSession(`compatibility:${mine}:${friend}`)) return;
    const entry =
      readEntry(location.state) ?? (location.key === "default" ? "링크로_바로열기" : "기타");
    trackEvent({ ...GA_EVENTS.COMPATIBILITY.VIEW, label: entry });
  }, [data, mine, friend, location.state, location.key]);

  useEffect(() => {
    if (!data || !fontsReady || window.location.hash !== "#relationship-guide") return;
    requestAnimationFrame(() => {
      relationshipGuideRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [data, fontsReady]);

  // 위 두 칸(거리감, 서운함)만 펼쳐 둔다. 서운함 칸 안에 설명서 미리보기가 있어 처음부터 보이게 하고,
  // 아래 두 칸은 접어 결제 카드까지 가는 길을 줄인다.
  const [openKeys, setOpenKeys] = useState<Set<DetailKey>>(() => new Set(DETAIL_ORDER.slice(0, 2)));
  // 시트를 닫고 어디로 갈지. 결제 카드에서 왔으면 바로 결제, 잠긴 항목에서 왔으면 소개를 한 번 거친다.
  const [sheetTarget, setSheetTarget] = useState<"checkout" | "intro" | null>(null);
  const { isContinuing, continueToCheckout } = useCheckoutHandoff();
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

  // headline 은 "한정판 환상의 장난감" 처럼 항상 "~~ 장난감" 꼴로 온다.
  // 마지막 낱말만 남기고 앞부분을 포인트 컬러로 가른다.
  const prompt = invitePrompt(data.synergy.score);
  const headlineWords = data.headline.trim().split(/\s+/);
  const headlineNoun = headlineWords.at(-1) ?? "";
  const headlineModifier = headlineWords.slice(0, -1).join(" ");

  // 결과지의 문구 공유와 같은 순서로 둔다(ResultPage.handleShareChemiTest 참고).
  // 주소창에 붙여넣어도 열리도록 클립보드에는 링크만 넣고, 시트를 닫아버린 사람도
  // 복사된 걸 알도록 토스트는 어느 환경에서든 띄운 뒤, 시트를 쓸 수 있으면 시트도 연다.
  const handleShare = async () => {
    const url = new URL("/compatibility", window.location.origin);
    url.searchParams.set("mine", mine);
    url.searchParams.set("friend", friend);
    url.searchParams.set("via", "compatibility");
    trackEvent(GA_EVENTS.COMPATIBILITY.RESULT_SHARE);
    try {
      await copyForShare(url.href, { label: "compatibility" }, "copy_link");
      openToast("케미 페이지 링크를 복사했어요");
    } catch {
      if (!canUseSystemShare()) openToast("링크를 복사하지 못했어요");
    }

    // share() 의 폴백은 클립보드를 덮어쓰므로, 시트를 쓸 수 있을 때만 호출한다.
    if (canUseSystemShare()) {
      await share(
        {
          title: data.headline,
          text: data.description,
          url: url.href,
        },
        { label: "compatibility" },
      );
    }
  };

  const handleRetestMine = () => {
    navigate(`/?friend=${encodeURIComponent(friend)}&start=1`, {
      state: entryState("케미페이지"),
    });
  };

  const handleRequestFriendRetest = async () => {
    const url = new URL("/", window.location.origin);
    url.searchParams.set("friend", mine);
    url.searchParams.set("start", "1");
    const message = `${data.friend.nickname}님, 우리 새 결과로 케미 다시 봐요!\n${url.toString()}`;

    try {
      await copyForShare(message, { label: "케미페이지_새테스트요청" }, "copy_text");
      openToast("새 테스트 요청 링크를 복사했어요");
    } catch {
      if (!canUseSystemShare()) {
        openToast("링크를 복사하지 못했어요. 다시 시도해주세요.");
        return;
      }
    }
    trackEvent({
      ...GA_EVENTS.CHEMI_SHARE.SHARE,
      label: "케미페이지_새테스트요청",
      shareMethod: canUseSystemShare() ? "system" : "copy_text",
    });

    // share() 의 폴백은 클립보드를 덮어쓰므로, 시트를 쓸 수 있을 때만 호출한다.
    if (canUseSystemShare()) {
      // 문구 안에 링크가 이미 있어 text 만 넘긴다(ShareData 주석 참고).
      await share({ text: message }, { label: "케미페이지_새테스트요청" });
    }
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
    if (!hasPurchasedRelationshipReport) trackEvent(event);
    const canOpen =
      hasPurchasedRelationshipReport || (!data.mine.is_legacy && !data.friend.is_legacy);
    if (canOpen) openRelationshipGuide();
    else scrollToRelationshipGuide();
  };

  const handleRelationshipGuideAction = () => {
    if (!hasPurchasedRelationshipReport) {
      trackEvent(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_PURCHASE_CLICK);
    }
    openRelationshipGuide(FROM_CARD);
  };

  const openRelationshipGuide = (from?: string) => {
    // 결제 페이지로 넘기는 중에 또 누르면 로그인이 두 번 시작된다.
    if (isContinuing) return;
    const paidOrderId = data.relationship_report?.order_id;
    if (hasPurchasedRelationshipReport && paidOrderId) {
      savePaymentFlowContext(paidOrderId, { mine, friend });
      navigate(
        `/payments/kakaopay/complete?order_id=${encodeURIComponent(paidOrderId)}&status=approved`,
      );
      return;
    }
    // 결제 카드·팁·갈등 어느 CTA로 들어와도 결제 흐름 진입을 한 번 남긴다.
    void reportPurchaseClick(mine, friend);
    // 소개나 결제보다 입력을 먼저 받는다. 적어둔 걸 두고 나가기는 더 아깝다.
    setSheetTarget(from === FROM_CARD ? "checkout" : "intro");
  };

  const handleGenderConfirm = (selection: GenderSelection) => {
    trackEvent(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_GENDER_COMPLETE);
    savePendingGenderSelection(mine, friend, selection);
    const target = sheetTarget;
    setSheetTarget(null);
    if (target === "intro") {
      navigate(reportPaths.intro(mine, friend));
      return;
    }
    continueToCheckout(mine, friend);
  };

  const purchaseCard = (
    <div id="relationship-guide" ref={relationshipGuideRef} className="scroll-mt-20">
      {/* 이미 샀거나 다시 테스트해야 하는 쌍은 구매할 수 없으니 노출 수에서 뺀다. */}
      <TrackOnView
        key={`${mine}:${friend}`}
        onceKey={`guide-card:${mine}:${friend}`}
        event={GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_CARD_VIEW}
        enabled={!hasPurchasedRelationshipReport && !data.mine.is_legacy && !data.friend.is_legacy}
      >
        <RelationshipGuidePurchaseCard
          mineNickname={data.mine.nickname}
          friendNickname={data.friend.nickname}
          weakestDetail={[...data.details].sort((a, b) => a.score - b.score)[0]}
          relationshipKind={guessRelationshipKind(data.mine.gender, data.friend.gender)}
          hasPurchased={hasPurchasedRelationshipReport}
          mineIsLegacy={data.mine.is_legacy}
          friendIsLegacy={data.friend.is_legacy}
          onPurchase={handleRelationshipGuideAction}
          onRetestMine={handleRetestMine}
          onRequestFriendRetest={() => void handleRequestFriendRetest()}
        />
      </TrackOnView>
    </div>
  );

  return (
    <div className="bg-gray-00 flex min-h-dvh flex-col">
      {topBar}
      {mission && (
        <ReceivedMission
          key={mine + ":" + friend + ":" + mission.id}
          mine={mine}
          friend={friend}
          data={data}
          missionId={mission.id}
          question={mission.question}
          myCode={inviter?.code}
          pending={primaryPending || loadingMine}
        />
      )}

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
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {data.synergy.tags.map((tag) => (
              <Chip key={tag} className="bg-sub-5 text-sub-4">
                {tag}
              </Chip>
            ))}
          </div>
        </div>

        {/* ------- 매치업 프로필 ------ */}
        {/* 두 프로필 사이 "×" 자리에 케미 점수 배지를 걸쳐 둔다. 배지가 양쪽 원에 살짝 겹친다. */}
        <div className="flex items-start justify-center">
          <MatchupProfileCard
            nickname={data.mine.nickname}
            image={data.mine.image_url}
            imageAlt={`${data.mine.noun} 캐릭터`}
            onViewResult={() => navigate(`/result/${mine}`)}
          />
          <div className="relative z-10 -mx-4 flex h-[134px] items-center justify-center">
            <ChemiScoreBadge score={data.synergy.score} />
          </div>
          <MatchupProfileCard
            nickname={data.friend.nickname}
            image={data.friend.image_url}
            imageAlt={`${data.friend.noun} 캐릭터`}
            onViewResult={() => navigate(`/result/${friend}`)}
          />
        </div>

        {inviter && (
          <button
            type="button"
            onClick={inviteFromScore}
            aria-haspopup="dialog"
            className="bg-main/5 text-main hover:bg-main/10 active:bg-main/15 -mt-3 flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span aria-hidden="true" className="text-2xl leading-none max-[359px]:hidden">
              {prompt.icon}
            </span>
            <span className="flex flex-1 flex-col gap-1 text-[15px] leading-5 tracking-[-0.04em] break-keep">
              <span className="text-gray-09 font-semibold">{prompt.text}</span>
              <span className="inline-flex items-center gap-1 font-bold">
                다른 친구와도 케미 보기
                <span aria-hidden="true">→</span>
              </span>
            </span>
            <span
              aria-hidden="true"
              className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-white/90 max-[359px]:size-12"
            >
              <img src={friendBear} alt="" className="size-full -rotate-12" />
              <img src={questionMark} alt="" className="absolute h-4 w-auto" />
            </span>
          </button>
        )}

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
                  <LockedPreview
                    className="mt-2"
                    filler={LOCKED_TIP_FILLER}
                    label="이어서 보기"
                    ariaLabel="서로에게 해줄 말 이어서 보기"
                    onClick={() =>
                      openRelationshipGuideFrom(
                        GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_TIPS_CLICK,
                      )
                    }
                  />
                </>
              }
            />
          ))}
        </div>

        {/* ------- 두 사람의 작동 방식 (아코디언) ------ */}
        <div className="flex flex-col gap-4">
          <Typography variant="h2" className="text-gray-08 text-center break-keep">
            {data.mine.nickname}님과 {data.friend.nickname}님의 작동 방식
          </Typography>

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
                    <div className="mt-5">
                      <Typography variant="sb4" className="text-gray-09 break-keep">
                        어랏?{" "}
                        <span className="box-decoration-clone bg-[linear-gradient(transparent_55%,#ffc4df_55%)]">
                          {data.mine.nickname}님과 {data.friend.nickname}님
                        </span>
                        의 반복하는 갈등 패턴이 보여요
                      </Typography>
                      <LockedPreview
                        className="mt-1.5"
                        filler={LOCKED_CONFLICT_FILLER}
                        label="이 패턴 멈추는 법 보기"
                        ariaLabel="이 패턴 멈추는 법 보기"
                        labelAlign="left"
                        onClick={() =>
                          openRelationshipGuideFrom(
                            GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_CONFLICT_CLICK,
                          )
                        }
                      />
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

        {hasMyCode && purchaseCard}
      </div>

      {/* ------- 다른 친구랑 케미 보기 ------ */}
      {/* 당사자는 설명서 → 결제 카드 → 다음 케미 순서. 결과가 없는 제3자는 남의 설명서를 살 일이
          거의 없으니 "나도 테스트하기"를 결제 카드보다 먼저 보여준다. */}
      <NextChemiSection
        // 둘 다 "나"를 가리키므로 같은 곳에서 가져온다. 닉네임만 이 페이지의 왼쪽 사람
        // (data.mine)에서 가져오면, 남의 케미 페이지에서 내 장난감에 남의 이름이 붙는다.
        myNickname={hasMyCode ? myResult?.participant.nickname : undefined}
        myImageUrl={hasMyCode ? myResult?.overview.image_url : undefined}
        hasMyCode={Boolean(inviter)}
        onShareMyChemiLink={inviteFromBottom}
        onStartTest={() =>
          navigate("/", { state: { startTest: true, ...entryState("케미페이지") } })
        }
        onShareChemiPage={() => void handleShare()}
      />

      {!hasMyCode && <div className="px-5 pb-8">{purchaseCard}</div>}

      {sheetTarget !== null && (
        <GenderSheet
          mine={data.mine}
          friend={data.friend}
          initial={getPendingGenderSelection(mine, friend)}
          onClose={() => setSheetTarget(null)}
          onConfirm={handleGenderConfirm}
        />
      )}
    </div>
  );
}
