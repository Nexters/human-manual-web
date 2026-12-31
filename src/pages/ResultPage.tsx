import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import SaveResultPrompt from "@/components/auth/SaveResultPrompt";
import { PersonalContinuation, SecretCard } from "@/pages/PersonalReport";
import Hero from "@/components/result/hero";
import UnboxingKit from "@/components/result/unboxingKit";
import ProductSpec from "@/components/result/productSpec";
import KeyFeatures from "@/components/result/keyFeatures";
import WhatItCanDo from "@/components/result/whatItCanDo";
import Warning from "@/components/result/warning";
import FriendChat from "@/components/result/friendChat";
import Charging from "@/components/result/charging";
import ToyMap from "@/components/result/toyMap";
import ShareResult, { ResultShareButton } from "@/components/result/shareResult";
import ResultPageSkeleton from "@/components/result/skeleton";
import FloatingChemiButton from "@/components/result/FloatingChemiButton";
import ScrollButtons from "@/components/result/ScrollButtons";
import Typography from "@/components/shared/Typography";
import Button from "@/components/shared/Button";
import { useScrollPassed } from "@/hooks/useScrollPassed";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useFontsReady } from "@/hooks/useFontsReady";
import { getCompatibility } from "@/api/compatibility";
import { compatibilityQueryKey, useCompatibilityRanking } from "@/hooks/useCompatibility";
import { useFriendCode } from "@/hooks/useFriendCode";
import { useChemiShareModal } from "@/hooks/useChemiShareModal";
import { useToast } from "@/hooks/useToast";
import { usePrimaryResult } from "@/hooks/usePrimaryResult";
import { useMyResultStore } from "@/stores/myResultStore";
import TrackOnView from "@/components/shared/TrackOnView";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { entryState } from "@/lib/google-analytics/entry";
import { firstInSession } from "@/lib/google-analytics/firstInSession";
import { PRETENDARD_FONT_SPEC, WAGURI_FONT_SPEC } from "@/constants/fonts";

const TOP_BAR_HEIGHT = 60;

// 히어로 캐릭터 타이틀에 Waguri를 쓴다. 공유 링크로 온보딩 없이 바로 이 페이지에
// 들어오는 경우가 있어, 온보딩 첫 화면의 폰트 프리로드를 못 받았을 수 있다.
const RESULT_PAGE_FONT_SPECS = [PRETENDARD_FONT_SPEC, WAGURI_FONT_SPEC];

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  // 케미 페이지 URL 은 두 코드를 직접 담아 완성하므로, friend 를 덧붙이는 useFriendNavigate 를 쓰지 않는다.
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlFriendCode = useFriendCode();
  const friendCode = urlFriendCode === id ? null : urlFriendCode;
  const { code: myResultCode, isPending: primaryPending, account } = usePrimaryResult();
  const localResultCode = useMyResultStore((state) => state.resultCode);
  // 로그인 여부와 관계없이 계정 대표 결과 또는 로컬 결과가 현재 결과와 다르면
  // 친구의 결과지를 구경하는 중이다. 페이지 주인은 URL의 결과로 유지하고,
  // 내 결과는 케미 상대 역할에만 사용한다.
  const viewingSomeoneElse = Boolean(id && myResultCode !== id);
  const { data: viewerResult, isLoading: viewerLoading } = useAssessmentResult(myResultCode ?? "");
  // 공유받은 결과지로 처음 온 사람은 아직 내 결과가 없다. 케미는 테스트를 마쳐야 열리므로
  // 버튼이 그 사실을 먼저 말하고, 누르면 곧장 테스트로 간다.
  const invitedWithoutResult = viewingSomeoneElse && !viewerResult;

  const { data, isPending, isError, refetch } = useAssessmentResult(id ?? "");
  const { data: friendData } = useAssessmentResult(friendCode ?? "");
  const { data: rankingData } = useCompatibilityRanking(id ?? "");
  const inviteCode = myResultCode ?? id;
  const inviter = inviteCode ? { code: inviteCode } : undefined;
  const openChemiTestModal = useChemiShareModal(inviter, "결과지");
  const openMapInvite = useChemiShareModal(inviter, "케미지도");
  const { open: openToast } = useToast();
  const [cardVisible, setCardVisible] = useState(false);
  const [checkingChemi, setCheckingChemi] = useState(false);
  const fontsReady = useFontsReady(RESULT_PAGE_FONT_SPECS);

  const { ref: unboxingKitStartRef, hasPassed: isPastHero } = useScrollPassed<HTMLDivElement>({
    offset: TOP_BAR_HEIGHT,
  });
  // 본문의 케미 버튼까지 내려오면 플로팅 버튼을 숨긴다.
  const { ref: chemiSectionRef, hasPassed: reachedChemiSection } = useScrollPassed<HTMLDivElement>({
    offset: typeof window === "undefined" ? 0 : window.innerHeight,
  });

  // GA 구분용. 화면은 대표 결과만 "나"로 보지만, 대표가 아닌 내 결과를 남의 것으로 세지 않도록
  // 이 브라우저의 결과와 계정에 보관된 결과를 모두 내 것으로 본다.
  const isMyResult =
    id === localResultCode || Boolean(account.data?.items.some((item) => item.result_code === id));
  const mapFriends = rankingData?.rankings ?? [];
  const hasRankings = mapFriends.length > 0;
  const mapOwner = isMyResult ? "own" : "other";
  const mapViewEvent = useMemo(
    () =>
      ({
        ...(hasRankings ? GA_EVENTS.MAP.VIEW : GA_EVENTS.MAP.EMPTY_VIEW),
        mapOwner,
      }) as const,
    [hasRankings, mapOwner],
  );
  // 계정 결과 조회가 끝나야 내 것인지 정해지므로 그 뒤에 센다.
  useEffect(() => {
    if (!data || !id || primaryPending || !firstInSession(`result:${id}`)) return;
    trackEvent({ ...GA_EVENTS.RESULT.VIEW, label: isMyResult ? "내결과" : "남의결과" });
  }, [data, id, primaryPending, isMyResult]);

  if (isPending || !fontsReady || primaryPending) {
    return <ResultPageSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-gray-00">
        <Typography variant="sb3" className="text-gray-06">
          결과를 불러오지 못했어요
        </Typography>
        <Button onClick={() => refetch()}>다시 시도</Button>
      </div>
    );
  }

  const { overview, unboxing_kit, features, character_story, can_do, warnings, charging } = data;
  // 닉네임은 이 결과지의 주인 것을 쓴다. 내 스토어 값을 쓰면 남의 결과지를 열었을 때
  // 남의 캐릭터에 내 이름이 붙는다.
  const resultNickname = data.participant.nickname;
  const heroTitle = resultNickname ? `${overview.noun} ${resultNickname}` : overview.noun;
  const friendNickname = viewingSomeoneElse
    ? viewerResult?.participant.nickname
    : friendCode
      ? friendData?.participant.nickname
      : undefined;
  const friendImageUrl = viewingSomeoneElse
    ? viewerResult?.overview.image_url
    : friendCode
      ? friendData?.overview.image_url
      : undefined;
  // 친구 초대로 들어와 방금 테스트를 마친 사람. 링크를 누른 이유가 그 친구와의 케미라,
  // 내 결과를 읽는 동안에도 첫 화면부터 케미 버튼을 띄워 둔다.
  const invitedAndTested = !viewingSomeoneElse && Boolean(friendNickname);
  const inviteAfterCharging = !viewingSomeoneElse && !friendNickname;
  const floatingVisible = (isPastHero || invitedAndTested) && !reachedChemiSection && !cardVisible;
  const chemiMine = viewingSomeoneElse ? myResultCode : id;
  const chemiFriend = viewingSomeoneElse ? id : friendCode;

  // 친구 링크로 들어와 테스트를 마친 경우, 두 결과 코드로 케미를 바로 볼 수 있다.
  const handleViewChemi = async () => {
    if (!chemiMine || !chemiFriend || chemiMine === chemiFriend || checkingChemi) return;

    setCheckingChemi(true);
    try {
      // 케미 조회가 성공한 뒤에만 이동한다. 캐시에 담아두면 이동 직후 바로 렌더된다.
      await queryClient.fetchQuery({
        queryKey: compatibilityQueryKey(chemiMine, chemiFriend),
        queryFn: () => getCompatibility(chemiMine, chemiFriend),
      });
      navigate(
        `/compatibility?mine=${encodeURIComponent(chemiMine)}&friend=${encodeURIComponent(chemiFriend)}`,
        { state: entryState("결과지_케미버튼") },
      );
    } catch {
      openToast("케미 결과를 불러오지 못했어요. 잠시 후 다시 시도해주세요");
    } finally {
      setCheckingChemi(false);
    }
  };

  // 결과가 없는 사람에게 고를 것은 "새로 테스트하기" 하나뿐이었다. 한 갈래뿐인 모달은
  // 탭만 늘리므로 없애고 바로 온보딩으로 보낸다.
  const startInvitedTest = () => {
    if (!id) return;
    navigate(`/?friend=${encodeURIComponent(id)}&start=1`, { state: entryState("결과지") });
  };

  const navigateToCompatibility = (mine: string, friend: string) => {
    navigate(
      `/compatibility?mine=${encodeURIComponent(mine)}&friend=${encodeURIComponent(friend)}`,
      { state: entryState("결과지_관계진열장") },
    );
  };

  // 친구가 있는 내 결과지에서만 첫 화면에 장난감 지도 바로가기를 둔다.

  const mapShortcut =
    !viewingSomeoneElse && mapFriends.length
      ? { count: mapFriends.length, images: mapFriends.map((friend) => friend.image_url) }
      : undefined;

  const continuation = (chapter: 1 | 7) =>
    isMyResult && id ? <PersonalContinuation result={data} chapter={chapter} /> : null;

  const chemiSection = (
    <ShareResult
      actionRef={chemiSectionRef}
      nickname={resultNickname}
      isMyResult={isMyResult}
      imageUrl={overview.image_url}
      friendNickname={friendNickname}
      friendImageUrl={friendImageUrl}
      isCheckingChemi={checkingChemi || viewerLoading || primaryPending}
      invitation={
        viewingSomeoneElse
          ? {
              hasMyResult: Boolean(viewerResult),
              onStart: startInvitedTest,
            }
          : undefined
      }
      onSendChemiTest={openChemiTestModal}
      onViewChemi={() => void handleViewChemi()}
    />
  );

  const toyMap = rankingData && (
    <TrackOnView event={mapViewEvent} onceKey={`map:${id}:${hasRankings}`} key={id}>
      <ToyMap
        mapOwner={mapOwner}
        resultCode={rankingData.result_code}
        nickname={resultNickname}
        ownerImageUrl={overview.image_url}
        friends={rankingData.rankings}
        onInvite={viewingSomeoneElse ? undefined : openMapInvite}
        onSelectFriend={(friendResultCode) => navigateToCompatibility(id ?? "", friendResultCode)}
      />
    </TrackOnView>
  );

  return (
    <div className="bg-gray-00 pb-8">
      {/* ------- 상단 히어로(장난감 소개) UI ------ */}
      <Hero
        title={heroTitle}
        subtitle={overview.adjective}
        toy={{ imageUrl: overview.image_url, name: overview.noun }}
        packaging={{
          imageUrl: unboxing_kit.packaging.image_url,
          name: unboxing_kit.packaging.name,
        }}
        openingTool={{
          imageUrl: unboxing_kit.opening_tool.image_url,
          name: unboxing_kit.opening_tool.name,
        }}
        isTopBarDark={isPastHero}
        mapShortcut={mapShortcut}
      />
      <SaveResultPrompt resultCode={id ?? ""} />
      <div ref={unboxingKitStartRef} />

      {/* ------- 핵심 특징 UI ------ */}
      <KeyFeatures
        features={features}
        storyTitle={character_story.title}
        storyDescription={character_story.description}
        emotionContinuation={continuation(1)}
      />

      {/* ------- 언박싱 키트(성향 슬라이더) UI ------ */}
      <UnboxingKit unboxingKit={unboxing_kit} />

      {/* ------- 이렇게 다뤄주세요 UI ------ */}
      <WhatItCanDo can_do={can_do} nickname={resultNickname} />

      {/* ------- 이렇게 하면 고장나요 UI ------ */}
      <Warning warnings={warnings} nickname={resultNickname} angerContinuation={continuation(7)} />

      {/* ------- 충전 방법 UI ------ */}
      <Charging charging={charging} nickname={resultNickname} />

      {inviteAfterCharging && chemiSection}

      {/* ------- 제품 사양(한 장 요약) UI ------
          본문을 다 읽은 뒤에 한 장으로 가져가는 자리다. 심쿵버튼·AS 방법·주의사항이
          앞 섹션들의 문장을 요약한 것이라 그보다 앞에 두면 결론부터 보여주게 된다. */}
      <ProductSpec
        nickname={resultNickname}
        overview={overview}
        unboxingKit={unboxing_kit}
        canDo={can_do}
        warnings={warnings}
        resultCode={id ?? ""}
      />

      {/* ------- 결과지 공유 UI ------ */}
      {inviteAfterCharging ? (
        <div className="-mt-5 px-5 pb-8">
          <ResultShareButton isMyResult={isMyResult} />
        </div>
      ) : (
        chemiSection
      )}

      {!viewingSomeoneElse && id && (
        <FriendChat nickname={resultNickname} resultCode={id} key={`chat:${id}`} />
      )}

      {isMyResult && id && <SecretCard result={data} onVisibility={setCardVisible} />}

      {toyMap}

      {/* ------- 떠 있는 케미 버튼: 아래 케미 섹션의 첫 버튼과 같은 일을 한다 ------ */}
      <FloatingChemiButton
        label={
          invitedWithoutResult
            ? "나도 테스트하고 케미 보기"
            : viewingSomeoneElse
              ? `💞 ${resultNickname ? `${resultNickname}님` : "이 친구"}과 케미 보기`
              : invitedAndTested
                ? `💞 ${friendNickname}님과 케미 결과 나왔어요`
                : "💞 친구랑 케미 보기"
        }
        visible={floatingVisible}
        loading={checkingChemi || viewerLoading}
        onClick={() => {
          // 버튼은 하나지만 가는 곳이 셋이다. 한 덩어리로 세면 B의 테스트 전환이
          // 주인(A)의 친구 초대와 섞여 보이지 않는다.
          const track = (label: string) =>
            trackEvent({ ...GA_EVENTS.RESULT.FLOATING_CHEMI_CLICK, label });
          if (viewingSomeoneElse) {
            if (viewerResult) {
              track("케미로");
              void handleViewChemi();
            } else {
              track("테스트로");
              startInvitedTest();
            }
          } else if (friendNickname) {
            track("케미로");
            void handleViewChemi();
          } else {
            track("공유모달");
            openChemiTestModal();
          }
        }}
      />

      {/* ------- 맨 위로 플로팅 버튼(아래로 가기는 케미 버튼이 맡는다) ------ */}
      <ScrollButtons lifted={floatingVisible} />
    </div>
  );
}
