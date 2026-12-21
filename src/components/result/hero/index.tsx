import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import resultBg from "@/assets/img/backgrounds/room-bg.png";
import Typography from "@/components/shared/Typography";
import { useFriendNavigate } from "@/hooks/useFriendNavigate";
import { useInitialViewportHeight } from "@/hooks/useInitialViewportHeight";
import HeroTopBar from "./TopBar";
import ChevronLeftIcon from "@/components/shared/icons/ChevronLeftIcon";
import KitComposite, { TOP_LABEL_HALF_HEIGHT, TOP_LABEL_RISE_RATIO } from "./KitComposite";

interface KitItem {
  imageUrl?: string;
  name: string;
}

interface HeroProps {
  title?: string;
  subtitle?: string;
  toy: KitItem;
  packaging: KitItem;
  openingTool: KitItem;
  isTopBarDark?: boolean;
  /** 친구가 있는 내 결과지에서만 준다. 아래 화살표 자리를 장난감 지도 바로가기로 바꾼다. */
  mapShortcut?: { count: number; images: string[] };
}

// 공통 헤더(64px)와 HeroTopBar(60px)가 화면 위를 덮는다. 스크롤 목적지에서 그만큼 빼야
// 다음 섹션 제목이 상단바에 가리지 않는다.
const TOP_BAR_HEIGHT = 124;

// 제목 블록과 무대 맨 위 라벨 사이에 최소한 이만큼은 띄운다.
const TITLE_STAGE_GAP = 12;

export default function Hero({
  title = "팽이 지은",
  subtitle = "새벽 2시에도 카톡 폭격하는",
  toy,
  packaging,
  openingTool,
  isTopBarDark = false,
  mapShortcut,
}: HeroProps) {
  const navigate = useNavigate();
  const navigateWithFriend = useFriendNavigate();
  // 카카오톡 인앱 브라우저는 스크롤 중 상단바가 나타났다 사라지며 svh/lvh/dvh
  // 값이 실시간 재계산될 수 있어, 그 안의 배경/캐릭터(% 기준 배치)가 함께
  // 흔들린다. 마운트 시점의 높이를 한 번만 측정해 고정 px로 써서 이를 막는다.
  const viewportHeight = useInitialViewportHeight();
  const characterCenterY = Math.max(420, viewportHeight * 0.58);
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // 무대는 뷰포트 높이로만 자리를 잡는데 제목 블록은 형용사 길이에 따라 한 줄씩
  // 내려온다. 형용사가 길면 제목이 무대 위로 솟은 도구 라벨 자리까지 내려와 겹친다.
  // 실제 높이를 재서, 겹칠 때만 무대를 제목 아래로 밀어낸다(짧은 결과는 그대로다).
  // 폰트가 늦게 로드되면서 줄 높이가 바뀌므로 ResizeObserver로 다시 잰다.
  const [headerBottom, setHeaderBottom] = useState(0);
  const [stageHeight, setStageHeight] = useState(0);

  useLayoutEffect(() => {
    const header = headerRef.current;
    const stage = stageRef.current;
    if (!header || !stage) return;

    const measure = () => {
      setHeaderBottom(header.offsetTop + header.offsetHeight);
      setStageHeight(stage.offsetHeight);
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const stageTopLimit =
    headerBottom + TITLE_STAGE_GAP + stageHeight * TOP_LABEL_RISE_RATIO + TOP_LABEL_HALF_HEIGHT;
  const stageCenterY = Math.max(characterCenterY - 35, stageTopLimit + stageHeight / 2);

  // 히어로가 화면을 꽉 채워서 아래에 뭐가 더 있는지 안 보인다. 화살표를 눌러 바로 다음
  // 섹션(핵심 특징)으로 내려보낸다.
  const handleScrollToContent = () => {
    const section = sectionRef.current;
    if (!section) return;

    const contentTop = window.scrollY + section.getBoundingClientRect().bottom - TOP_BAR_HEIGHT;
    window.scrollTo({ top: contentTop, behavior: "smooth" });
  };

  // 케미 페이지에서 "자세히 보기" 로 넘어온 경우처럼 앱 안에 히스토리가 쌓여 있으면
  // 온 곳으로 돌려보낸다. 링크로 바로 들어와 히스토리가 없을 때만 온보딩으로 보낸다
  // (그대로 뒤로 가면 앱 밖으로 나간다).
  const handleBack = () => {
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    navigateWithFriend("/");
  };

  return (
    <section
      ref={sectionRef}
      className="relative w-full overflow-hidden"
      style={{ minHeight: stageCenterY + 335 }}
    >
      <img
        src={resultBg}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover"
      />
      <HeroTopBar title="장난감 소개서" onBack={handleBack} isDark={isTopBarDark} />

      {/* ----- 상단 배지 & 타이틀 섹션 ----- */}
      <div
        ref={headerRef}
        className="relative z-10 flex flex-col items-center gap-4 px-5 pt-[100px]"
      >
        <div className="flex flex-col items-center gap-1 text-center">
          {/* 형용사가 이 결과의 개성이라 가장 잘 보여야 한다. 다만 "…했다고 하는"은
              뒤의 결과명이 붙어야 말이 되는 수식어구라, 배지로 감싸면 문장이 중간에서
              끊긴다. 형광펜은 글자 위에 얹히기만 해서 흐름을 그대로 두고 강조한다. 인라인
              요소의 padding-bottom은 줄 높이를 바꾸지 않으므로, 글자는 그대로 둔 채 자국만
              3px 내려 글자를 덜 덮는다. 줄바꿈될 때도 각 줄에 칠해지도록
              box-decoration-break를 쓴다. */}
          <Typography
            variant="sb2"
            className="text-[25px] leading-[1.4] font-bold text-white break-keep"
          >
            <span className="rounded-sm px-1.5 pb-[3px] shadow-[inset_0_-11px_0_#ff85d1] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
              {subtitle}
            </span>
          </Typography>
          <p
            className="text-[30px] leading-[1.2] font-normal tracking-[-0.04em] text-white break-keep"
            style={{ fontFamily: "'Waguri', var(--font-sans)" }}
          >
            {title}
          </p>
        </div>
      </div>

      {/* 장난감 하나만 보여주면 같은 MBTI끼리 결과가 똑같아 보인다. 상자와 도구까지
          같이 놓아 256가지 조합이 첫 화면에서 바로 드러나게 한다. */}
      <div
        ref={stageRef}
        className="absolute left-1/2 z-10 w-full -translate-x-1/2 -translate-y-1/2"
        style={{ top: stageCenterY, aspectRatio: "610 / 420" }}
      >
        <KitComposite toy={toy} packaging={packaging} openingTool={openingTool} />
      </div>

      {/* ----- 하단 CTA 섹션 ----- */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex h-[160px] flex-col items-center justify-end pb-6">
        <div
          className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-gray-00/90 via-40% to-gray-00"
          aria-hidden
        />
        {mapShortcut ? (
          // 친구 장난감 몇 개를 겹쳐 보여 주어, 아래로 내려가면 친구들이 모인 지도가 있다는 걸 알린다.
          <button
            type="button"
            onClick={() => {
              trackEvent({ ...GA_EVENTS.MAP.SHORTCUT, mapOwner: "own" });
              document
                .getElementById("chemi-map")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="flex items-center gap-2 rounded-full bg-white py-1.5 pr-3.5 pl-1.5 shadow-[0_4px_14px_rgba(0,0,0,0.12)] active:opacity-80"
          >
            <span className="flex -space-x-2.5">
              {mapShortcut.images.slice(0, 3).map((src, index) => (
                <img
                  key={index}
                  src={src}
                  alt=""
                  className="size-8 rounded-full border-2 border-white bg-gray-01 object-contain"
                />
              ))}
            </span>
            <Typography variant="sb3" as="span" className="text-gray-09">
              내 장난감 지도
              <span className="text-gray-06 font-medium"> · 친구 {mapShortcut.count}명</span>
            </Typography>
            <ChevronLeftIcon className="size-3.5 rotate-180 text-gray-06" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleScrollToContent}
            className="flex flex-col items-center gap-1"
          >
            <Typography variant="sb3" className="text-gray-09">
              장난감 설명서 보러가기
            </Typography>
            <span className="flex flex-col items-center gap-0 -space-y-1">
              <ChevronLeftIcon className="rotate-180 w-3 h-3 text-gray-08" />
              <ChevronLeftIcon className="rotate-180 w-3 h-3 text-gray-08" />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
