import { useMemo } from "react";
import type { CSSProperties, JSX } from "react";
import "@/styles/season-xmas.css";

/**
 * 크리스마스 장식. 인스타그램 광고 소재(`pakit/marketing/instagram/xmas.py`)와 같은
 * 작도법·팔레트를 쓰되 랜딩에서는 훨씬 얇게 간다. 광고(1080px)에서 디테일로 보이던 굵은
 * 솔잎이 375px 에서는 삐죽삐죽한 선 뭉치로 보여서, 짧고 가는 솔잎을 촘촘히 까는 쪽으로
 * 바꿨다.
 *
 * 시즌 신호의 대부분은 산타 모자를 쓴 캐릭터가 맡는다. 장식은 그걸 받쳐주기만 하고,
 * 화면에서 제일 강한 색은 계속 브랜드 블루 CTA 여야 한다.
 */
const GOLD = "#ffc94d";
const BERRY = "#e0243c";
const BERRY_DARK = "#a7152a";
const NEEDLE = ["#1e7a4b", "#2c9460", "#3fae74", "#57c78c"];

// 가랜드는 본문 최대 너비(440px) 기준으로 그리고, 좁은 화면에서는 솔잎 크기가 줄지 않도록
// 축소 대신 양옆을 잘라낸다(preserveAspectRatio="xMidYMin slice").
const WIDTH = 440;
const HEIGHT = 64;
const SWAGS = 2;
const SAG = 24;
const TOP = 6;
const SAMPLES = 110;

/** 새로고침해도 같은 그림이 나오도록 고정 시드 난수를 쓴다. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** 줄기 위 각 점에서 솔잎을 사방으로 뻗는다. 짧고 가늘어야 잔디가 아니라 전나무로 보인다. */
function buildGarland(): JSX.Element[] {
  const random = seeded(1225);
  const period = WIDTH / SWAGS;
  const stem = Array.from({ length: SAMPLES + 1 }, (_, index) => {
    const x = (WIDTH * index) / SAMPLES;
    return { x, y: TOP + SAG * Math.sin((Math.PI * (x % period)) / period) };
  });

  const needles = stem.flatMap(({ x, y }, index) =>
    [0, 1].map((leaf) => {
      const angle = random() * Math.PI * 2;
      const length = 6 + random() * 9;
      return (
        <line
          key={`needle-${index}-${leaf}`}
          x1={x.toFixed(1)}
          y1={y.toFixed(1)}
          x2={(x + length * Math.cos(angle)).toFixed(1)}
          y2={(y + length * Math.sin(angle)).toFixed(1)}
          stroke={NEEDLE[Math.floor(random() * NEEDLE.length)]}
          strokeWidth={(1.1 + random() * 0.9).toFixed(1)}
          strokeLinecap="round"
        />
      );
    }),
  );

  // 금색 전구와 빨간 열매를 번갈아 건다.
  const trim = stem.flatMap(({ x, y }, index) => {
    if (index % 11 !== 0) return [];
    if ((index / 11) % 3 === 2) {
      return [
        <g key={`berry-${index}`}>
          <circle cx={x.toFixed(1)} cy={(y + 5).toFixed(1)} r="3.4" fill={BERRY} />
          <circle cx={(x + 7).toFixed(1)} cy={(y + 2).toFixed(1)} r="2.8" fill={BERRY_DARK} />
        </g>,
      ];
    }
    return [
      <g key={`bulb-${index}`}>
        <line
          x1={x.toFixed(1)}
          y1={y.toFixed(1)}
          x2={x.toFixed(1)}
          y2={(y + 7).toFixed(1)}
          stroke="#eafff4"
          strokeOpacity="0.4"
          strokeWidth="1.1"
        />
        <circle
          className="pakit-xmas-bulb"
          cx={x.toFixed(1)}
          cy={(y + 11).toFixed(1)}
          r="4.2"
          fill={GOLD}
        />
      </g>,
    ];
  });

  // 가랜드가 묶이는 한가운데에 리본 하나. 장식의 초점은 이것 하나로 충분하다.
  const bow = (
    <g key="bow" transform={`translate(${WIDTH / 2 - 28} 0) scale(0.56)`}>
      <path d="M46 32C46 32 28 7 15 13 2 19 8 41 27 41 36 41 46 32 46 32Z" fill={BERRY} />
      <path d="M54 32C54 32 72 7 85 13 98 19 92 41 73 41 64 41 54 32 54 32Z" fill={BERRY} />
      <path d="M44 38 29 72 45 63Z" fill={BERRY_DARK} />
      <path d="M56 38 71 72 55 63Z" fill={BERRY_DARK} />
      <ellipse cx="50" cy="34" rx="10" ry="9" fill={BERRY_DARK} />
    </g>
  );

  return [...needles, ...trim, bow];
}

/** 육각 눈송이. 흰 동그라미를 쓰면 눈으로 읽히지 않는다. */
const FLAKE = (
  <>
    <path d="M12 1.5V22.5M3.1 6.75 20.9 17.25M3.1 17.25 20.9 6.75" />
    <path d="M12 4.8 9.2 3M12 4.8 14.8 3M12 19.2 9.2 21M12 19.2 14.8 21" />
    <path d="M5.9 8.4 5.6 5.1M5.9 8.4 2.9 9.7M18.1 15.6 18.4 18.9M18.1 15.6 21.1 14.3" />
    <path d="M5.9 15.6 2.9 14.3M5.9 15.6 5.6 18.9M18.1 8.4 21.1 9.7M18.1 8.4 18.4 5.1" />
  </>
);

/**
 * 실제로 떨어지는 눈. 바깥 span 이 아래로 떨어지고 안쪽 svg 가 좌우로 흔들리며 돈다.
 * 음수 delay 를 줘서 첫 화면부터 이미 눈이 내리는 중인 상태로 시작한다.
 */
function buildSnow(): JSX.Element[] {
  const random = seeded(1224);
  const count = 20;
  const perSide = Math.ceil(count / 2);
  return Array.from({ length: count }, (_, index) => {
    const size = 8 + Math.round(random() * 12);
    const fall = 10 + random() * 12;
    const sway = 3 + random() * 3.5;
    // 흰 눈과 흰 글씨가 겹치면 소개문이 읽기 어려워진다. 가운데 글줄을 비우고 양옆으로 민다.
    // 재방문 화면의 한 줄짜리 소개문이 제일 넓어서, 그 폭(약 300px)을 피해 띠를 잡았다.
    // 좌우를 번갈아 가며 띠 안에서 균등하게 벌려야 한 쪽에 뭉치지 않는다.
    const band = (Math.floor(index / 2) + random() * 0.7) / perSide;
    const left = index % 2 === 0 ? band * 18 - 2 : 84 + band * 18;
    const style = {
      left: `${left.toFixed(2)}%`,
      animationDuration: `${fall.toFixed(1)}s`,
      // 세로로도 고르게 퍼지도록 떨어지는 주기를 index 로 나눠 어긋나게 출발시킨다.
      animationDelay: `${(-(index / count) * fall).toFixed(1)}s`,
      // 모션을 줄인 환경에서 멈춰 설 높이. 하늘 높이에 대한 비율이라 단위가 없다.
      "--flake-rest-top": (0.05 + (index / count) * 0.8).toFixed(3),
    } as CSSProperties;
    return (
      <span key={index} className="pakit-xmas-flake" style={style}>
        <svg
          className="pakit-xmas-flake-art"
          viewBox="0 0 24 24"
          style={{
            width: size,
            opacity: Number((0.72 + random() * 0.28).toFixed(2)),
            animationDuration: `${sway.toFixed(1)}s`,
            animationDelay: `${(-random() * sway).toFixed(1)}s`,
          }}
        >
          {FLAKE}
        </svg>
      </span>
    );
  });
}

/**
 * 쌓인 눈. 캐릭터가 이 눈더미 위에 앉은 것처럼 보이도록, 마루가 캐릭터 밑동까지
 * 올라오게 배치한다(장식 레이어가 본문 뒤에 있으므로 캐릭터가 눈 위에 올라탄다).
 */
const DRIFT = (
  <svg
    className="pakit-xmas-drift"
    viewBox="0 0 440 90"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path d="M0 44C70 18 140 52 220 38 300 24 370 48 440 30V90H0Z" fill="#d7e6dc" />
    <path d="M0 58C64 34 132 66 206 54 292 40 368 62 440 46V90H0Z" fill="#fff" />
  </svg>
);

export default function XmasDecor() {
  const garland = useMemo(() => buildGarland(), []);
  const snow = useMemo(() => buildSnow(), []);
  return (
    <div className="pakit-xmas" aria-hidden="true">
      <svg
        className="pakit-xmas-garland"
        width="100%"
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        {garland}
      </svg>
      {snow}
      {DRIFT}
    </div>
  );
}
