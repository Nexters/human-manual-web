import KakaoLoginButton from "@/components/auth/KakaoLoginButton";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import SaveResultPrompt from "@/components/auth/SaveResultPrompt";
import Hero from "@/components/result/hero";
import UnboxingKit from "@/components/result/unboxingKit";
import ProductSpec from "@/components/result/productSpec";
import KeyFeatures from "@/components/result/keyFeatures";
import WhatItCanDo from "@/components/result/whatItCanDo";
import Warning from "@/components/result/warning";
import Charging from "@/components/result/charging";
import RelationShelf from "@/components/result/relationShelf";
import ShareResult from "@/components/result/shareResult";
import FriendChemiTestModal from "@/components/result/FriendChemiTestModal";
import ResultPageSkeleton from "@/components/result/skeleton";
import FloatingChemiButton from "@/components/result/FloatingChemiButton";
import ScrollButtons from "@/components/result/ScrollButtons";
import CoupangPartnersAd from "@/components/shared/CoupangPartnersAd";
import Typography from "@/components/shared/Typography";
import Button from "@/components/shared/Button";
import { useScrollPassed } from "@/hooks/useScrollPassed";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useFontsReady } from "@/hooks/useFontsReady";
import { getCompatibility } from "@/api/compatibility";
import { compatibilityQueryKey, useCompatibilityRanking } from "@/hooks/useCompatibility";
import { useFriendCode } from "@/hooks/useFriendCode";
import { useModal } from "@/hooks/useModal";
import { useToast } from "@/hooks/useToast";
import { usePrimaryResult } from "@/hooks/usePrimaryResult";
import { useMyResultStore } from "@/stores/myResultStore";
import { useAuth } from "@/hooks/useAuth";
import { startKakaoLogin } from "@/lib/auth";
import { buildChemiTestMessage, canUseSystemShare, share } from "@/utils/share";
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
  const auth = useAuth();
  const urlFriendCode = useFriendCode();
  const friendCode = urlFriendCode === id ? null : urlFriendCode;
  const { code: myResultCode, isPending: primaryPending, account } = usePrimaryResult();
  const localResultCode = useMyResultStore((state) => state.resultCode);
  // 로그인 여부와 관계없이 계정 대표 결과 또는 로컬 결과가 현재 결과와 다르면
  // 친구의 결과지를 구경하는 중이다. 페이지 주인은 URL의 결과로 유지하고,
  // 내 결과는 케미 상대 역할에만 사용한다.
  const viewingSomeoneElse = Boolean(id && myResultCode !== id);
  const { data: viewerResult, isLoading: viewerLoading } = useAssessmentResult(myResultCode ?? "");

  const { data, isPending, isError, refetch } = useAssessmentResult(id ?? "");
  const { data: friendData } = useAssessmentResult(friendCode ?? "");
  const { data: rankingData } = useCompatibilityRanking(id ?? "");
  const { open, close } = useModal();
  const { open: openToast } = useToast();
  const [checkingChemi, setCheckingChemi] = useState(false);
  const fontsReady = useFontsReady(RESULT_PAGE_FONT_SPECS);

  const { ref: unboxingKitStartRef, hasPassed: isPastHero } = useScrollPassed<HTMLDivElement>({
    offset: TOP_BAR_HEIGHT,
  });
  // 케미 섹션 윗변이 화면 아래로 들어오면 떠 있는 케미 버튼을 숨긴다.
  const { ref: chemiSectionRef, hasPassed: reachedChemiSection } = useScrollPassed<HTMLDivElement>({
    offset: typeof window === "undefined" ? 0 : window.innerHeight,
  });

  // GA 구분용. 화면은 대표 결과만 "나"로 보지만, 대표가 아닌 내 결과를 남의 것으로 세지 않도록
  // 이 브라우저의 결과와 계정에 보관된 결과를 모두 내 것으로 본다.
  const isMyResult =
    id === localResultCode || Boolean(account.data?.items.some((item) => item.result_code === id));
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
  const chemiMine = viewingSomeoneElse ? myResultCode : id;
  const chemiFriend = viewingSomeoneElse ? id : friendCode;

  const inviteResult = viewerResult;
  const inviteResultName = inviteResult?.overview.result_name ?? overview.result_name;
  // 새 케미 초대는 로그인 여부와 관계없이 내 대표 결과를 사용한다.
  // 친구 결과지를 보는 중에는 초대 UI 대신 그 친구와 내 케미를 안내한다.
  const inviteCode = myResultCode ?? id;

  // 링크에 내 결과 코드를 담아 보내면, 받은 친구는 코드를 입력하지 않아도 케미를 볼 수 있다.
  const chemiTestUrl = (() => {
    const url = new URL("/", window.location.origin);
    url.searchParams.set("friend", inviteCode ?? "");
    return url.toString();
  })();
  const chemiTestMessage = buildChemiTestMessage({
    resultName: inviteResultName,
    url: chemiTestUrl,
  });

  const handleShareChemiTest = async () => {
    try {
      await navigator.clipboard.writeText(chemiTestMessage);
    } catch {
      // 클립보드 권한이 없는 환경에서도 공유 시트는 그대로 띄운다
    }
    trackEvent({ ...GA_EVENTS.CHEMI_SHARE.SHARE, label: "결과지_문구공유" });
    // 데스크톱 크롬에도 navigator.share 가 있어서 공유 시트가 열린다. 시트를 닫아버리면
    // 복사된 줄 모르니, 복사는 이미 끝났다는 걸 어느 환경에서든 알려준다.
    openToast("문구를 복사했어요");

    // share() 의 폴백은 클립보드를 덮어쓰므로, 시트를 쓸 수 있을 때만 호출한다.
    if (canUseSystemShare()) {
      // 호환성 페이지 공유와 동일하게 title/text/url을 분리해서 넘긴다.
      await share({
        title: `나 '${inviteResultName}' 나왔어.`,
        text: "우리 케미는 몇 점일까? 여기서 확인해줘!",
        url: chemiTestUrl,
      });
    }

    close();
  };

  // 문구와 링크가 한 문자열이면 주소창에 붙여넣어도 이동할 수 없다. 링크만 따로 복사한다.
  const handleCopyChemiLink = async () => {
    try {
      await navigator.clipboard.writeText(chemiTestUrl);
    } catch {
      // 클립보드 권한이 없는 환경에서도 안내는 그대로 노출한다
    }
    trackEvent({ ...GA_EVENTS.CHEMI_SHARE.SHARE, label: "결과지_링크복사" });
    openToast("링크를 복사했어요");
    close();
  };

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

  const openInvitedChemiOptions = () => {
    if (!id) return;
    const restorePath = `/?friend=${encodeURIComponent(id)}&restore=1`;
    open({
      title: `${resultNickname}님과 케미 보기`,
      contents: (
        <div className="flex w-full flex-col gap-3">
          <Typography variant="me2" className="text-gray-06 mb-2 text-center break-keep">
            새로 테스트하거나 보관된 결과로 케미를 확인해보세요.
          </Typography>
          <Button
            onClick={() => {
              close();
              navigate(`/?friend=${encodeURIComponent(id)}&start=1`, {
                state: entryState("결과지"),
              });
            }}
          >
            새로 테스트하기
          </Button>
          {auth.data ? (
            <Button
              variant="outline"
              onClick={() => {
                close();
                navigate(restorePath);
              }}
            >
              이미 테스트했다면? 기존 결과로 바로 보기
            </Button>
          ) : (
            <div className="mt-2 flex flex-col gap-2">
              <Typography variant="me3" className="text-gray-06 text-center">
                이미 테스트했다면? 로그인하고 바로 보세요.
              </Typography>
              <KakaoLoginButton
                onClick={() => {
                  close();
                  startKakaoLogin(restorePath);
                }}
              />
            </div>
          )}
        </div>
      ),
    });
  };

  const navigateToCompatibility = (mine: string, friend: string) => {
    navigate(
      `/compatibility?mine=${encodeURIComponent(mine)}&friend=${encodeURIComponent(friend)}`,
      { state: entryState("결과지_관계진열장") },
    );
  };

  const openChemiTestModal = () => {
    if (primaryPending) return;
    trackEvent({ ...GA_EVENTS.CHEMI_SHARE.OPEN, label: "결과지" });
    open({
      title: "친구 케미 테스트",
      contents: (
        <FriendChemiTestModal
          message={chemiTestMessage}
          onShare={handleShareChemiTest}
          onCopyLink={handleCopyChemiLink}
        />
      ),
    });
  };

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
      />
      <SaveResultPrompt resultCode={id ?? ""} />
      <div ref={unboxingKitStartRef} />

      {/* ------- 핵심 특징 UI ------ */}
      <KeyFeatures
        features={features}
        storyTitle={character_story.title}
        storyDescription={character_story.description}
      />

      {/* ------- 언박싱 키트(성향 슬라이더) UI ------ */}
      <UnboxingKit unboxingKit={unboxing_kit} />

      {/* ------- 이렇게 다뤄주세요 UI ------ */}
      <WhatItCanDo can_do={can_do} nickname={resultNickname} />

      {/* ------- 이렇게 하면 고장나요 UI ------ */}
      <Warning warnings={warnings} nickname={resultNickname} />

      {/* ------- 충전 방법 UI ------ */}
      <Charging charging={charging} nickname={resultNickname} />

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
      <div ref={chemiSectionRef} />
      <ShareResult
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
                onStart: openInvitedChemiOptions,
              }
            : undefined
        }
        onSendChemiTest={openChemiTestModal}
        onViewChemi={() => void handleViewChemi()}
      />

      {/* ------- 관계 진열장(케미 랭킹) UI ------
          케미를 봐야 선반이 차므로 케미 보기 뒤에 둔다. 앞에 두면 처음 온 사람에게 빈 선반을
          먼저 보여주게 되고, 정작 선반을 채울 버튼은 그 아래로 밀린다. */}
      {/* 조회에 성공한 빈 진열장도 보여주되 조회 실패를 빈 기록으로 표시하지 않는다. */}
      {rankingData && (
        <RelationShelf
          nickname={resultNickname}
          friends={rankingData.rankings}
          isOwner={!viewingSomeoneElse}
          onSelectFriend={(friendResultCode) => navigateToCompatibility(id ?? "", friendResultCode)}
        />
      )}

      {/* ------- 쿠팡 파트너스 광고 ------ */}
      <CoupangPartnersAd />

      {/* ------- 떠 있는 케미 버튼: 아래 케미 섹션의 첫 버튼과 같은 일을 한다 ------ */}
      <FloatingChemiButton
        label={
          viewingSomeoneElse
            ? `${resultNickname ? `${resultNickname}님` : "이 친구"}과 케미 보기`
            : friendNickname
              ? `${friendNickname}님과 케미 보기`
              : "친구랑 케미 보기"
        }
        visible={isPastHero && !reachedChemiSection}
        loading={checkingChemi || viewerLoading}
        onClick={() => {
          trackEvent(GA_EVENTS.RESULT.FLOATING_CHEMI_CLICK);
          if (viewingSomeoneElse) {
            if (viewerResult) void handleViewChemi();
            else openInvitedChemiOptions();
          } else if (friendNickname) void handleViewChemi();
          else openChemiTestModal();
        }}
      />

      {/* ------- 맨 위로 플로팅 버튼(아래로 가기는 케미 버튼이 맡는다) ------ */}
      <ScrollButtons />
    </div>
  );
}
