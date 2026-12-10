import { useEffect, useState } from "react";
import Typography from "@/components/shared/Typography";

interface KitItem {
  imageUrl?: string;
  name: string;
}

interface KitCompositeProps {
  toy: KitItem;
  packaging: KitItem;
  openingTool: KitItem;
}

const PARTS = ["toy", "openingTool", "packaging"] as const;
type KitPart = (typeof PARTS)[number];

type Slot = { left: number; top: number; width: number; height: number };
type Point = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };

// 시안 구도는 정사각형이 아니라 가로로 넓다. 정사각형 무대에 욱여넣으면 세 개가
// 세로로 눌려 시안과 다른 배치가 된다.
const STAGE_ASPECT = 610 / 420;

// 계산은 "무대 너비의 1%"를 1로 쓰는 단위 공간에서 한다. 가로세로 단위가 같아야
// 지시선 각도가 안 틀어진다.
const UNIT_H = 100 / STAGE_ASPECT;

// 배경 방 사진에는 걸레받이 띠가 있고, 벽이 끝나는 선과 바닥이 시작하는 선이 다르다.
// 사진에 원근이 있어 위치마다 높이도 다르다 — 화면 가운데선 벽이 437px에서 끝나지만
// 오른쪽(78%)에서는 477px까지 내려오고, 띠 아래 진짜 바닥은 489px이다.
// 장난감과 상자는 바닥을 딛고 서되 밑단을 같은 선에 맞춘다(=같은 깊이에 놓인 것처럼
// 보인다). 도구는 그 위 벽 쪽에 걸어 둔다.
const SLOTS: Record<KitPart, Slot> = {
  toy: { left: 0.07, top: 0.32, width: 0.5, height: 0.78 },
  openingTool: { left: 0.45, top: 0.08, width: 0.32, height: 0.24 },
  packaging: { left: 0.61, top: 0.64, width: 0.4, height: 0.46 },
};

// 라벨도 고정 좌표. 도구 라벨은 무대 위(0 바깥)로 올려 지시선이 뻗을 자리를 준다.
// 두 줄짜리 결과명 기준으로 제목과 30px 떨어진다.
const LABELS: Record<KitPart, Point> = {
  toy: { x: 0.21, y: 0.08 },
  openingTool: { x: 0.72, y: -0.13 },
  packaging: { x: 0.75, y: 0.42 },
};

// 칸 안에서 그림을 가로로 어디에 붙일지. 장난감과 상자는 서로 마주 보는 쪽으로 붙여
// 사이를 좁힌다. 상자 에셋은 폭이 89~122px로 제각각이라 그 차이(33px)가 어딘가로 가는데,
// 왼쪽에 붙이면 장난감과의 간격이 고정되는 대신 화면 오른쪽 여백이 24~57px로 흔들린다
// (가운데 정렬로 양쪽에 16px씩 나눠봤으나, 간격이 흔들리는 쪽이 더 눈에 띄어 되돌렸다).
// 도구는 삼각 구도의 꼭짓점이라 에셋 폭이 달라도 중심이 흔들리지 않게 가운데에 둔다.
const ALIGN_X: Record<KitPart, "left" | "center" | "right"> = {
  toy: "right",
  openingTool: "center",
  packaging: "left",
};

const KIND: Record<KitPart, string> = {
  toy: "장난감",
  openingTool: "도구",
  packaging: "포장",
};

// 가장 위에 뜨는 라벨(도구)은 무대 위로 솟는다. 히어로가 무대를 제목 아래로 내릴 때
// 이만큼 더 내려야 라벨이 제목에 올라타지 않는다. 비율은 무대 높이 기준, 절반 높이는 px.
export const TOP_LABEL_RISE_RATIO = -LABELS.openingTool.y;
export const TOP_LABEL_HALF_HEIGHT = 14;

const LABEL_GAP = 1.4; // 라벨과 선 사이 여백
const LABEL_HALF_H = 3.8; // 라벨 높이의 절반(단위 공간)
const LEAD_STUB = 4.5; // 라벨에서 한 번 꺾여 나가는 길이
const DOT_GAP = 2.2; // 점을 그림 가장자리에서 이만큼 띄운다(단위 공간). 딱 붙으면 답답하다

// 에셋 PNG는 가장자리에 투명 여백이 많다(장갑은 좌우로만 절반). 그림이 실제로 어디
// 있는지 모르면 칸보다 작게 보이고, 지시선도 허공을 가리킨다. 알파 채널을 읽어
// 그림의 윤곽을 구한다. 읽지 못하면 이미지 전체를 윤곽으로 본다(=여백이 남은 기존 동작).
const FULL: Box = { x: 0, y: 0, w: 1, h: 1 };
const SAMPLE = 128;

function measureArt(image: HTMLImageElement): Box | null {
  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE;
  canvas.height = SAMPLE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, SAMPLE, SAMPLE);

  let pixels: Uint8ClampedArray;
  try {
    pixels = context.getImageData(0, 0, SAMPLE, SAMPLE).data;
  } catch {
    return null; // 다른 출처인데 CORS 헤더가 없으면 캔버스가 오염되어 읽을 수 없다
  }

  let left = SAMPLE;
  let top = SAMPLE;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < SAMPLE; y++) {
    for (let x = 0; x < SAMPLE; x++) {
      if (pixels[(y * SAMPLE + x) * 4 + 3] <= 8) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < left || bottom < top) return null;
  return {
    x: left / SAMPLE,
    y: top / SAMPLE,
    w: (right - left + 1) / SAMPLE,
    h: (bottom - top + 1) / SAMPLE,
  };
}

const toUnits = (slot: Slot) => ({
  x: slot.left * 100,
  y: slot.top * UNIT_H,
  w: slot.width * 100,
  h: slot.height * UNIT_H,
});

// 그림(윤곽)이 칸을 꽉 채우도록 놓고, 그때 이미지 전체가 어디에 와야 하는지 역산한다.
function place(part: KitPart, art: Box, aspect: number) {
  const slot = toUnits(SLOTS[part]);
  const artAspect = (art.w * aspect) / art.h;
  const [w, h] =
    artAspect > slot.w / slot.h ? [slot.w, slot.w / artAspect] : [slot.h * artAspect, slot.h];
  // 세로는 가운데가 아니라 바닥에 붙인다. 가운데로 놓으면 세로로 짧은 에셋일수록
  // 칸 안에서 위로 떠서, 같은 칸인데도 물건마다 공중에 뜬 것처럼 보인다.
  const align = ALIGN_X[part];
  const x =
    align === "left" ? slot.x : align === "right" ? slot.x + slot.w - w : slot.x + (slot.w - w) / 2;
  const drawn = { x, y: slot.y + slot.h - h, w, h };
  return {
    drawn,
    image: {
      x: drawn.x - (art.x / art.w) * w,
      y: drawn.y - (art.y / art.h) * h,
      w: w / art.w,
      h: h / art.h,
    },
  };
}

function axisEntry(from: number, delta: number, min: number, max: number) {
  if (Math.abs(delta) < 1e-6) return Number.NEGATIVE_INFINITY;
  return Math.min((min - from) / delta, (max - from) / delta);
}

// 라벨 테두리에서 나와 한 번 직각으로 꺾은 뒤, 그림 가장자리에 닿는 곳에서 멈춘다.
// 가운데를 찌르지 않는 게 핵심이라 경계에서 아주 조금만 안으로 물린다.
function leader(part: KitPart, drawn: Box, halfWidth: number) {
  const anchor = LABELS[part];
  const a = { x: anchor.x * 100, y: anchor.y * UNIT_H };
  const center = { x: drawn.x + drawn.w / 2, y: drawn.y + drawn.h / 2 };
  const horizontal = Math.abs(center.x - a.x) >= Math.abs(center.y - a.y);
  const sx = Math.sign(center.x - a.x) || 1;
  const sy = Math.sign(center.y - a.y) || 1;

  const from = horizontal
    ? { x: a.x + sx * (halfWidth + LABEL_GAP), y: a.y }
    : { x: a.x, y: a.y + sy * (LABEL_HALF_H + LABEL_GAP) };

  // 멈출 지점은 꺾임점이 아니라 라벨 바로 밖(from)에서 재야 한다. 꺾임점 기준으로 재면
  // 라벨이 그림에 가까울 때 꺾임점이 이미 그림 안에 들어가 있어, 선이 그림을 가로지른 채
  // 그 안에서 끝난다(마술봉처럼 작고 라벨에 붙은 에셋에서 그랬다).
  const delta = { x: center.x - from.x, y: center.y - from.y };
  const span = Math.hypot(delta.x, delta.y) || 1;
  const entry = Math.max(
    axisEntry(from.x, delta.x, drawn.x, drawn.x + drawn.w),
    axisEntry(from.y, delta.y, drawn.y, drawn.y + drawn.h),
    0,
  );
  const stop = Math.max(0, entry - DOT_GAP / span);
  const dot = { x: from.x + delta.x * stop, y: from.y + delta.y * stop };

  // 꺾임은 선이 실제로 뻗는 길이 안에서만 준다. 안 그러면 꺾임점이 점을 지나쳐
  // 선이 되돌아오는 모양이 된다.
  const stub = Math.min(LEAD_STUB, span * stop * 0.5);
  const bend = horizontal
    ? { x: from.x + sx * stub, y: from.y }
    : { x: from.x, y: from.y + sy * stub };

  return { from, bend, dot };
}

// 라벨 폭은 글자 수로 가늠한다. 선 시작점을 라벨 밖으로 밀어내는 데만 쓴다.
const halfWidth = (text: string) => (text.length * 2.05 + 7) / 2;

// 도구는 벽 앞 공중에 있어 그림자가 없으면 혼자 붕 떠 보인다. 장난감과 상자는 러그 위라
// 털 질감과 에셋 자체 음영에 묻혀 그림자를 줘도 티가 나지 않으므로 주지 않는다.
// 방 사진의 광원이 왼쪽 위라 오른쪽 아래로 깔린다. 가까운 그림자로 윤곽을 잡고 먼 그림자로
// 번지게 하는 두 겹이다. 한 겹으로는 이 배경 위에서 거의 보이지 않았다.
const SHADOW: Partial<Record<KitPart, string>> = {
  openingTool:
    "drop-shadow(1px 3px 3px rgba(40,50,80,0.18)) drop-shadow(4px 9px 11px rgba(40,50,80,0.22))",
};

const pctX = (units: number) => `${units}%`;
const pctY = (units: number) => `${units * STAGE_ASPECT}%`;

export default function KitComposite({ toy, packaging, openingTool }: KitCompositeProps) {
  const items: Record<KitPart, KitItem> = { toy, packaging, openingTool };
  const [art, setArt] = useState<Partial<Record<KitPart, { box: Box; aspect: number }>>>({});

  useEffect(() => {
    let alive = true;
    for (const part of PARTS) {
      const url = items[part].imageUrl;
      if (!url) continue;
      const image = new Image();
      // 화면에 그리는 img는 CORS 없이 받는다(그래야 헤더가 없어도 안 깨진다). 그런데
      // 브라우저는 같은 URL을 CORS 여부까지 묶어 캐시해서, 측정용 요청이 그 캐시에
      // 걸리면 실패한다. 쿼리를 하나 붙여 캐시 칸을 따로 쓴다.
      image.crossOrigin = "anonymous";
      image.onload = () => {
        const box = measureArt(image);
        if (!alive || !box) return;
        setArt((prev) => ({
          ...prev,
          [part]: { box, aspect: image.naturalWidth / image.naturalHeight },
        }));
      };
      image.src = `${url}${url.includes("?") ? "&" : "?"}measure=1`;
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toy.imageUrl, packaging.imageUrl, openingTool.imageUrl]);

  const layout = PARTS.map((part) => {
    const measured = art[part];
    return { part, ...place(part, measured?.box ?? FULL, measured?.aspect ?? 1) };
  });

  return (
    <>
      {layout.map(({ part, image }) => (
        <img
          key={part}
          src={items[part].imageUrl}
          alt={items[part].name}
          className="absolute block max-w-none"
          style={{
            left: pctX(image.x),
            top: pctY(image.y),
            width: pctX(image.w),
            height: pctY(image.h),
            filter: SHADOW[part],
          }}
        />
      ))}

      <svg
        viewBox={`0 0 100 ${UNIT_H}`}
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible text-gray-07/70"
      >
        {layout.map(({ part, drawn }) => {
          const { from, bend, dot } = leader(
            part,
            drawn,
            halfWidth(`${KIND[part]} · ${items[part].name}`),
          );
          return (
            <g key={part}>
              <path
                d={`M ${from.x} ${from.y} L ${bend.x} ${bend.y} L ${dot.x} ${dot.y}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={0.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="1.9 1.6"
              />
              <circle cx={dot.x} cy={dot.y} r={1} fill="currentColor" />
            </g>
          );
        })}
      </svg>

      {PARTS.map((part) => (
        <Typography
          key={part}
          as="span"
          variant="me4"
          className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white px-3 py-2 text-gray-08 shadow-[0_2px_7px_rgba(29,43,94,0.13)]"
          style={{ left: `${LABELS[part].x * 100}%`, top: `${LABELS[part].y * 100}%` }}
        >
          <span className="text-gray-05">{KIND[part]}</span> · {items[part].name}
        </Typography>
      ))}
    </>
  );
}
