import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import HomeScreen from "@/components/home/HomeScreen";
import BusinessFooter from "@/components/shared/BusinessFooter";
import { splashImages } from "@/constants/splashAssets";
import NameInputStep from "@/components/onboarding/NameInputStep";
import IntroStep from "@/components/onboarding/IntroStep";
import InvitePreviewStep from "@/components/onboarding/InvitePreviewStep";
import CompatibilityPageSkeleton from "@/components/compatibility/skeleton";
import {
  questionPreloadImages,
  unboxingPreloadImages,
  resultPreloadImages,
  compatibilityPreloadImages,
} from "@/constants/appPreloadAssets";
import { useImagePreload } from "@/hooks/useImagePreload";
import { useImagesReady } from "@/hooks/useImagesReady";
import { useFontsReady } from "@/hooks/useFontsReady";
import { ALL_FONT_SPECS } from "@/constants/fonts";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useCompletedTestCount } from "@/hooks/useCompletedTestCount";
import { useFriendNavigate } from "@/hooks/useFriendNavigate";
import { useFriendCode } from "@/hooks/useFriendCode";
import { getCompatibility } from "@/api/compatibility";
import { useAuth } from "@/hooks/useAuth";
import { usePrimaryResult } from "@/hooks/usePrimaryResult";
import { startKakaoLogin } from "@/lib/auth";
import { compatibilityQueryKey } from "@/hooks/useCompatibility";
import { useMyResultStore } from "@/stores/myResultStore";
import { useTestStore } from "@/stores/testStore";
import { trackEvent } from "@/lib/google-analytics";
import { trackMetaEvent } from "@/lib/meta-pixel";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { entryState, readEntry } from "@/lib/google-analytics/entry";
import { firstInSession } from "@/lib/google-analytics/firstInSession";
import { HOME_NAVIGATION_EVENT } from "@/lib/homeNavigation";
import onboardingBg from "@/assets/img/onboarding-bg.jpg";
import characterGreeting from "@/assets/gif/character-greeting.webp";
import notebookBg from "@/assets/img/notebook-bg.jpg";
import characterNotebook from "@/assets/gif/character-notebook.webp";

type Step = "splash-cta" | "greeting" | "name-input";

// 이후 화면(문항, 언박싱, 결과)에서 쓰는 에셋을 첫 화면(스플래시 CTA) 노출 동안 미리 받아둔다.
// 캐릭터/결과 이미지처럼 API 응답으로 오는 값은 미리 알 수 없어 제외한다.
const firstScreenPreloadImages = [
  onboardingBg,
  characterGreeting,
  notebookBg,
  characterNotebook,
  ...questionPreloadImages,
  ...unboxingPreloadImages,
  ...resultPreloadImages,
  ...compatibilityPreloadImages,
];

export default function OnboardingPage() {
  const navigate = useFriendNavigate();
  // 궁합 확인 이동은 이미 완성된 URL을 그대로 써야 하므로,
  // URL의 friend 값을 덮어쓰는 useFriendNavigate를 거치지 않는다.
  const navigateToCompatibility = useNavigate();
  // 케미 페이지의 "테스트 시작하기" 처럼, 다른 화면에서 곧바로 테스트를 시작시키는 신호.
  // 인트로는 라우트가 아니라 이 페이지 내부 step 이라 URL 로는 가리킬 수 없다.
  const location = useLocation();
  const startTestRequested =
    (location.state as { startTest?: boolean } | null)?.startTest === true ||
    new URLSearchParams(location.search).get("start") === "1";
  // 링크로 받은 친구 코드. 형식이 깨진 값은 없는 것으로 취급한다.
  const friendCode = useFriendCode();
  const {
    data: friendPreview,
    isPending: friendPreviewPending,
    isError: friendPreviewError,
  } = useAssessmentResult(friendCode ?? "");
  const participantCount = useCompletedTestCount();

  // 앱 안에서 옮겨 온 화면(key 가 "default" 가 아님)과 로그인하고 돌아온 화면(restore=1)도
  // 주소에 friend 가 남아 있다. 밖에서 초대 링크를 연 경우만 유입으로 센다.
  useEffect(() => {
    if (!friendCode || location.key !== "default") return;
    if (new URLSearchParams(location.search).get("restore") === "1") return;
    // 보내기 전에 자기 링크를 열어본 경우는 초대가 아니다.
    if (useMyResultStore.getState().resultCode === friendCode) return;
    if (
      new URLSearchParams(location.search).get("via") === "friend_chat" &&
      firstInSession(`chat-invite:${friendCode}`)
    ) {
      trackEvent({ action: "friend_chat_invite_landing", category: "onboarding" });
    }
    if (firstInSession(`invite:${friendCode}`)) trackEvent(GA_EVENTS.ONBOARDING.INVITE_LANDING);
  }, [friendCode, location.key, location.search]);

  const queryClient = useQueryClient();
  const auth = useAuth();
  const { code: savedResultCode, account: accountResults } = usePrimaryResult();
  const rememberResultCode = useMyResultStore((state) => state.setResultCode);
  const [restoreHint, setRestoreHint] = useState("");

  const nickname = useTestStore((state) => state.nickname);
  const setNickname = useTestStore((state) => state.setNickname);
  const gender = useTestStore((state) => state.gender);
  const setGender = useTestStore((state) => state.setGender);
  const resetTest = useTestStore((state) => state.reset);

  const [step, setStep] = useState<Step>("splash-cta");
  const [name, setName] = useState(nickname);
  const startTestConsumed = useRef(false);

  // 친구 링크로 들어왔는데 내 코드가 이미 이 브라우저에 있으면, 초대 화면을 거치지 않고
  // 둘의 케미를 바로 연다. 자기 자신과의 케미는 성립하지 않으므로 같은 코드는 제외한다.
  const canAutoChemi = Boolean(friendCode && savedResultCode && savedResultCode !== friendCode);
  const [autoChemiFailed, setAutoChemiFailed] = useState(false);
  const autoChemiTried = useRef<string | null>(null);

  useEffect(() => {
    const pair = `${savedResultCode}:${friendCode}`;
    if (startTestRequested || !canAutoChemi || autoChemiTried.current === pair) return;
    autoChemiTried.current = pair;

    const mine = savedResultCode as string;
    const friend = friendCode as string;

    void (async () => {
      try {
        // 조회가 성공한 뒤에만 넘긴다. 저장된 코드가 만료됐을 수도 있어서다.
        await queryClient.fetchQuery({
          queryKey: compatibilityQueryKey(mine, friend),
          queryFn: () => getCompatibility(mine, friend),
        });
        rememberResultCode(mine);
        navigateToCompatibility(
          `/compatibility?mine=${encodeURIComponent(mine)}&friend=${encodeURIComponent(friend)}`,
          { replace: true, state: entryState("친구초대링크") },
        );
      } catch {
        // 케미를 못 만들면 초대 미리보기를 그대로 보여준다.
        setAutoChemiFailed(true);
      }
    })();
  }, [
    canAutoChemi,
    savedResultCode,
    friendCode,
    queryClient,
    navigateToCompatibility,
    rememberResultCode,
    autoChemiFailed,
    startTestRequested,
  ]);

  const handleRestoreResult = () => {
    if (!friendCode) return;
    if (!auth.data) {
      startKakaoLogin(`/?friend=${encodeURIComponent(friendCode)}&restore=1`);
      return;
    }
    if (accountResults.isError) {
      void accountResults.refetch();
      setRestoreHint("결과를 다시 불러오고 있어요. 잠시만 기다려주세요.");
    } else if (savedResultCode === friendCode) {
      setRestoreHint("내 결과와 같은 초대 링크예요. 다른 친구의 링크로 케미를 확인해주세요.");
    } else if (canAutoChemi) {
      autoChemiTried.current = null;
      setAutoChemiFailed(false);
    } else {
      setRestoreHint("계정에 보관된 결과가 없어요. 테스트를 완료하면 친구와 케미를 볼 수 있어요.");
    }
  };

  // 스플래시 자체 이미지가 다 로드될 때까지는 깨진 이미지가 보이지 않도록 렌더링을 미룬다.
  const splashReady = useImagesReady(splashImages);

  // 온보딩 첫 화면(스플래시·초대 미리보기)을 벗어날 때 히스토리 엔트리를 하나 쌓아둔다.
  // 안 그러면 URL이 계속 "/" 그대로라 브라우저 뒤로가기가 이 화면들을 거치지 않고
  // 앱 밖(친구 링크를 열어준 카톡 등)으로 바로 나가버린다.
  useEffect(() => {
    const handlePopState = () => setStep("splash-cta");
    const handleHomeNavigation = () => {
      setStep("splash-cta");
      startTestConsumed.current = false;
    };
    window.addEventListener("popstate", handlePopState);
    window.addEventListener(HOME_NAVIGATION_EVENT, handleHomeNavigation);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener(HOME_NAVIGATION_EVENT, handleHomeNavigation);
    };
  }, []);

  // 로컬스토리지에 남아있는 이전 진행 상황을 지우고 새 테스트를 시작한다.
  const handleStartTest = useCallback(
    // Meta 광고 설정이 기존 값을 쓰고 있을 수 있어 entryPoint 는 그대로 두고, GA 에는 위치를 보낸다.
    (entryPoint: "일반" | "친구초대유입" | "궁합유입", place: string) => {
      trackEvent({ ...GA_EVENTS.ONBOARDING.TEST_START, label: place });
      trackMetaEvent("Lead", { content_name: entryPoint });
      resetTest();
      // 이름 입력값은 마운트 때 스토어에서 한 번 받아온 로컬 state 라, 스토어만 비우면
      // 같은 브라우저에서 다시 시작할 때 이전 닉네임이 인풋에 남는다.
      setName("");
      window.history.pushState(null, "", window.location.href);
      setStep("greeting");
    },
    [resetTest],
  );

  // 신호는 한 번만 소비한다. handleStartTest 가 히스토리를 쌓으므로 재실행되면 안 된다.
  useEffect(() => {
    if (!startTestRequested || startTestConsumed.current) return;
    startTestConsumed.current = true;
    // 위치 없이 friend 만 있으면 케미 페이지에서 보낸 "새 테스트 요청" 링크를 연 것이다.
    handleStartTest(
      "궁합유입",
      readEntry(location.state) ?? (friendCode ? "새테스트요청링크" : "기타"),
    );
  }, [startTestRequested, handleStartTest, location.state, friendCode]);

  const waitingForCompatibility =
    !startTestRequested &&
    ((canAutoChemi && !autoChemiFailed) ||
      (!savedResultCode && (auth.isPending || accountResults.isLoading)));
  const lastView = useRef<string | null>(null);
  useEffect(() => {
    if (!splashReady) return;
    const events = GA_EVENTS.ONBOARDING;
    let view;
    if (step === "greeting") view = events.INTRO_VIEW;
    else if (step === "name-input") view = events.NAME_INPUT_VIEW;
    else {
      if (startTestRequested || (friendCode && (waitingForCompatibility || friendPreviewPending)))
        return;
      view =
        friendCode && !friendPreviewError && friendPreview
          ? events.INVITE_PREVIEW_VIEW
          : events.HOME_VIEW;
    }
    if (lastView.current === view.action) return;
    lastView.current = view.action;
    trackEvent(view);
  }, [
    step,
    splashReady,
    startTestRequested,
    friendCode,
    waitingForCompatibility,
    friendPreviewPending,
    friendPreviewError,
    friendPreview,
  ]);

  useImagePreload(firstScreenPreloadImages);
  // 뒤에서 쓰는 커스텀 폰트(Waguri, ThePosterFont 등)도 첫 화면에서 미리 받아둬서,
  // 나중에 해당 화면에 처음 들어갔을 때 기본 폰트가 잠깐 보였다 바뀌는 걸 막는다.
  useFontsReady(ALL_FONT_SPECS);

  if (!splashReady) {
    return <div className="min-h-dvh bg-white" />;
  }

  // 친구 링크로 들어온 경우, 모달 대신 초대 미리보기 화면으로 바로 보낸다.
  // 친구 코드 조회가 끝나기 전에는 스플래시가 잠깐 보였다가 바뀌는 걸 막기 위해 대기한다.
  if (step === "splash-cta" && friendCode) {
    // 자동 케미로 넘어가는 중이면 초대 화면이 잠깐 보였다 사라지는 걸 막는다.
    // 도착지가 케미 페이지이므로 그 스켈레톤을 그대로 보여준다.
    if (waitingForCompatibility) {
      return <CompatibilityPageSkeleton />;
    }
    if (friendPreviewPending) {
      return <div className="min-h-dvh bg-white" />;
    }
    if (!friendPreviewError && friendPreview) {
      return (
        <InvitePreviewStep
          friendNickname={friendPreview.participant.nickname}
          friendNoun={friendPreview.overview.noun}
          friendImageUrl={friendPreview.overview.image_url}
          onStart={() => handleStartTest("친구초대유입", "친구초대화면")}
          onRestoreResult={handleRestoreResult}
          restorePending={auth.isPending || accountResults.isLoading}
          restoreHint={
            restoreHint ||
            (accountResults.isError
              ? "보관된 결과를 불러오지 못했어요. 다시 시도해주세요."
              : auth.data && new URLSearchParams(location.search).get("restore") === "1"
                ? savedResultCode === friendCode
                  ? "내 결과와 같은 초대 링크예요. 다른 친구의 링크로 케미를 확인해주세요."
                  : !savedResultCode
                    ? "계정에 보관된 결과가 없어요. 테스트를 완료하면 친구와 케미를 볼 수 있어요."
                    : undefined
                : undefined)
          }
          onViewFriendResult={() => navigate(`/result/${friendCode}`)}
        />
      );
    }
    // 코드 조회에 실패하면(만료·잘못된 코드 등) 개인화된 화면을 보여줄 수 없으니
    // 친구 코드가 없는 사람과 같은 기본 스플래시로 보낸다.
  }

  if (step === "splash-cta") {
    return (
      <>
        <HomeScreen
          participantCount={participantCount}
          onStart={() => handleStartTest("일반", "홈")}
          onCheckCompatibility={() => navigate("/my/compatibilities")}
          onOpenMyResult={() => navigate("/my/results")}
        />
        <BusinessFooter />
      </>
    );
  }

  if (step === "name-input") {
    return (
      <NameInputStep
        name={name}
        gender={gender}
        onNameChange={setName}
        onGenderChange={setGender}
        onNext={() => {
          trackEvent(GA_EVENTS.ONBOARDING.NAME_INPUT_COMPLETE);
          setNickname(name.trim());
          navigate("/test/1");
        }}
      />
    );
  }

  return (
    <IntroStep
      friendNickname={friendPreview?.participant.nickname}
      onNext={() => setStep("name-input")}
    />
  );
}
