import ShareNodesIcon from "@/components/shared/icons/ShareNodesIcon";
import { copyForShare } from "@/utils/share";
import { useRef, useState } from "react";
import Typography from "@/components/shared/Typography";
import IconInfo from "@/components/shared/icons/IconInfo";
import DownloadIcon from "@/components/shared/icons/DownloadIcon";
import { saveElementAsImage } from "@/utils/captureImage";
import { useToast } from "@/hooks/useToast";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import {
  RARITY_GRADES,
  findRarityGrade,
  gradeRangeText,
  type RarityGrade,
} from "@/lib/rarityGrade";
import { TRAIT_AXES, dominantTrait } from "@/constants/traitAxes";
import { TAG_COLORS } from "@/constants/tagColors";
import type { OverviewOutput, UnboxingKitOutput } from "@/types/assessment";

interface ProductSpecProps {
  nickname: string;
  overview: OverviewOutput;
  unboxingKit: UnboxingKitOutput;
  canDo: string[];
  warnings: string[];
  resultCode: string;
  isMyResult: boolean;
}

/**
 * 결과를 한 장으로 압축한 사용설명서 카드.
 *
 * 테두리를 두르고 칸을 나누면 서식이 되지, 설명서가 되지 않는다. 여기서는 크림색 종이 위에
 * 왼쪽 정렬 제목 · 큰 제품 사진 · 굵은 본문으로 지면을 짜고, 귀여움은 기울어진 스티커와
 * 별, 손글씨 투 주석 같은 소품이 맡는다.
 *
 * 히어로도 같은 장난감을 쓰지만 그쪽은 방 안 연출샷에 말풍선 라벨이고 여기는 종이 위
 * 단독컷이라, 커머스의 연출컷과 누끼컷처럼 서로 다른 그림으로 읽힌다.
 */

const PAPER = "#FBFAF6";
const STICKER = "#FFF3C9";
// 라벨과 보조 글자에 쓰는 라벤더. 종이색 위에서 대비 4.5:1을 넘는 값으로 골랐다.
const MUTED = "#635C9E";
const BOX_TINT = "#F2F4FF";
// 저장한 그림에서 카드 바깥을 채우는 색. 화면의 페이지색(#f9fafb)을 그대로 쓰면 종이색과
// 거의 같아, 흰 배경 위에 올렸을 때 카드 테두리가 사라진다. 한 단계 눌러 카드를 띄운다.
const CAPTURE_MAT = "#E9ECF7";

/**
 * "A요. B요." 꼴에서 뒷문장만 꺼낸다. 한 문장뿐이면 통째로 쓴다.
 * 마침표로만 끊으므로 소수점이 섞인 문장에는 쓰지 않는다.
 */
function lastSentence(text: string | undefined): string | undefined {
  if (!text) return undefined;

  const sentences = text
    .split(".")
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  if (sentences.length === 0) return undefined;
  return sentences.length > 1 ? `${sentences[sentences.length - 1]}.` : text;
}

/**
 * 사양표에 쓸 모델 코드. 포장·도구 타입의 앞 두 글자를 따서 256조합을 한 줄로 압축한다.
 * 한 글자만 따면 minimal_box와 matryoshka_box가 둘 다 M이 되어 서로 다른 조합이 같은 코드로
 * 찍히므로, 손으로 예외를 두는 대신 두 글자로 고정한다.
 */
function modelCode(noun: string, packagingType: string, openingToolType: string): string {
  const initials = (type: string) => type.slice(0, 2).toUpperCase();
  return `${noun} ${initials(packagingType)}-${initials(openingToolType)}`;
}

/** 등급 보석. 게임 아이템처럼 보이게 윗면은 밝게, 아랫면은 진하게 깎아 둔다. */
function GemIcon({ gem }: { gem: RarityGrade["gem"] }) {
  return (
    <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden>
      <path d="M2 4.5 4 2h4l2 2.5Z" fill={gem.light} />
      <path d="M2 4.5h8L6 10.5Z" fill={gem.base} />
    </svg>
  );
}

/**
 * 결과 코드에서 뽑은 가짜 바코드. 읽히는 코드는 아니고, 같은 결과면 늘 같은 무늬가 나와
 * 카드가 "제품"으로 보이게 하는 장식이다.
 */
function Barcode({ seed }: { seed: string }) {
  const bars = Array.from(seed).flatMap((character) => {
    const code = character.charCodeAt(0);
    return [(code % 3) + 1, ((code >> 2) % 2) + 2, ((code >> 4) % 3) + 1];
  });

  return (
    <div className="flex h-5 items-stretch gap-[2px]" aria-hidden>
      {bars.map((width, index) => (
        <span key={index} className="bg-gray-08" style={{ width }} />
      ))}
    </div>
  );
}

interface NumberedItem {
  label: string;
  value: string;
}

export default function ProductSpec({
  nickname,
  overview,
  unboxingKit,
  canDo,
  warnings,
  resultCode,
  isMyResult,
}: ProductSpecProps) {
  // 등급 기준은 카드를 캡처할 때 같이 찍히면 안 되니 평소엔 접어두고, 눌렀을 때만 종이 위에
  // 덮어서 띄운다.
  const [isGuideOpen, setGuideOpen] = useState(false);
  const [isSaving, setSaving] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const { open: openToast } = useToast();
  const handleCopyLink = async () => {
    // 결과 코드가 경로에 담긴 실제 결과지 링크를 복사한다.
    const url = new URL(`/result/${resultCode}`, window.location.origin);

    url.searchParams.set("via", "result");
    trackEvent({ ...GA_EVENTS.RESULT.LINK_COPY, label: isMyResult ? "내결과" : "남의결과" });
    try {
      await copyForShare(url.toString(), { label: "result" }, "copy_link");
    } catch {
      openToast("결과지 링크를 복사하지 못했어요");
      return;
    }
    openToast("결과지 링크를 복사했어요");
  };

  // 카드만 이미지로 떨궈 바로 공유할 수 있게 한다. 화면에서만 쓰는 버튼과 안내 아이콘은
  // data-capture-hide로 표시해 두어 그림에는 찍히지 않는다.
  // 카드가 아니라 카드를 감싼 여백 틀을 찍는다. 카드를 바로 찍으면 둥근 모서리가 그림
  // 가장자리에 걸려 모서리만 흰색으로 남고 그림자도 잘려서, 카드가 아니라 잘린 화면처럼
  // 보인다. 틀이 페이지 색으로 사방을 두르면 그대로 한 장의 카드가 된다.
  const handleSave = async () => {
    const frame = frameRef.current;
    if (!frame || isSaving) return;

    setSaving(true);
    try {
      await saveElementAsImage(frame, `pakit-${resultCode}.png`, CAPTURE_MAT);
      trackEvent(GA_EVENTS.RESULT.IMAGE_SAVE);
    } catch {
      openToast("이미지를 만들지 못했어요. 잠시 후 다시 시도해주세요.");
    } finally {
      setSaving(false);
    }
  };

  const grade = findRarityGrade(overview.rarity);
  const charmPoint = lastSentence(canDo[3]);
  const { packaging, opening_tool, axis_scores } = unboxingKit;

  const parts = [
    { name: overview.noun, imageUrl: overview.image_url },
    { name: packaging.name, imageUrl: packaging.image_url },
    { name: opening_tool.name, imageUrl: opening_tool.image_url },
  ];

  const items: NumberedItem[] = [
    ...(charmPoint ? [{ label: "심쿵 버튼", value: charmPoint }] : []),
    ...(canDo[0] ? [{ label: "A/S 방법", value: canDo[0] }] : []),
  ];

  return (
    <section className="py-5">
      {/* 화면에서는 기존 여백(좌우 20px, 상하 40px) 그대로고, 그림에서는 이 틀이 카드를
          둘러싼 바탕이 된다. */}
      <div ref={frameRef} className="p-5">
        <div
          className="relative overflow-hidden rounded-[20px] border border-gray-02 px-5 pt-5 pb-4 shadow-[0_2px_10px_rgba(25,31,40,0.05)]"
          style={{ backgroundColor: PAPER }}
        >
          {/* ----- 제목 ----- */}
          <div className="flex items-start justify-between gap-3">
            <Typography
              variant="h1"
              as="h3"
              className="text-[22px] leading-[1.3] text-gray-09 break-keep"
            >
              {nickname} 사용설명서
            </Typography>

            <div data-capture-hide className="-mt-2 -mr-2 flex shrink-0 text-gray-06">
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                aria-label="사용설명서 이미지로 저장"
                className="grid size-11 place-items-center rounded-full hover:bg-gray-01 disabled:opacity-40"
              >
                <DownloadIcon className="size-5" />
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label="결과지 공유"
                title="결과지 링크 복사"
                className="grid size-11 place-items-center rounded-full hover:bg-gray-01 active:text-main"
              >
                <ShareNodesIcon aria-hidden className="size-5" />
              </button>
            </div>
          </div>

          {/* ----- 모델명 · 구성품 ----- */}
          <div
            className="mt-5 flex flex-col gap-3 rounded-2xl px-4 py-4"
            style={{ backgroundColor: BOX_TINT }}
          >
            <div className="flex items-baseline gap-3">
              <Typography
                variant="me4"
                as="span"
                className="w-12 shrink-0"
                style={{ color: MUTED }}
              >
                제품명
              </Typography>
              <Typography variant="me3" as="span" className="font-semibold text-gray-09 break-keep">
                {overview.adjective}
              </Typography>
            </div>
            <div className="flex items-baseline gap-3">
              <Typography
                variant="me4"
                as="span"
                className="w-12 shrink-0"
                style={{ color: MUTED }}
              >
                모델명
              </Typography>
              <Typography variant="me3" as="span" className="font-semibold text-gray-09">
                {modelCode(overview.noun, packaging.type, opening_tool.type)}
              </Typography>
            </div>
            <div className="flex items-center gap-3">
              <Typography
                variant="me4"
                as="span"
                className="w-12 shrink-0"
                style={{ color: MUTED }}
              >
                구성품
              </Typography>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {parts.map((part) => (
                  <span key={part.name} className="flex items-center gap-1">
                    <img src={part.imageUrl} alt="" className="size-6 object-contain" />
                    <Typography variant="me4" as="span" className="font-semibold text-gray-08">
                      {part.name}
                    </Typography>
                  </span>
                ))}
              </div>
            </div>

            {/* 등급 구분은 보석 색이 맡으므로 글자까지 색을 입히지 않는다. 누르면 기준이 뜬다. */}
            {grade && (
              <div className="flex items-baseline gap-3">
                <Typography
                  variant="me4"
                  as="span"
                  className="w-12 shrink-0"
                  style={{ color: MUTED }}
                >
                  생산수량
                </Typography>
                <button
                  type="button"
                  onClick={() => setGuideOpen((open) => !open)}
                  aria-expanded={isGuideOpen}
                  className="flex items-center gap-1.5"
                >
                  <GemIcon gem={grade.gem} />
                  <Typography variant="me3" as="span" className="font-semibold text-gray-09">
                    {grade.label}
                  </Typography>
                  <IconInfo className="size-3.5 text-gray-04" data-capture-hide />
                </button>
              </div>
            )}
          </div>

          {/* ----- 특징 ----- */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {overview.tags.map((tag, index) => (
              <Typography
                key={tag}
                variant="me4"
                as="span"
                className="rounded-lg px-2.5 py-1"
                style={{
                  backgroundColor: TAG_COLORS[index % TAG_COLORS.length].bg,
                  color: TAG_COLORS[index % TAG_COLORS.length].text,
                }}
              >
                {tag}
              </Typography>
            ))}
          </div>

          {/* ----- 성향 ----- */}
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-gray-02 pt-5">
            {TRAIT_AXES.map((axis) => (
              <div key={axis.key} className="flex items-baseline gap-2">
                <Typography
                  variant="me4"
                  as="span"
                  className="w-6 shrink-0"
                  style={{ color: MUTED }}
                >
                  {axis.shortName}
                </Typography>
                <Typography variant="me3" as="span" className="font-semibold text-gray-09">
                  {dominantTrait(axis, axis_scores[axis.key]).label}
                </Typography>
              </div>
            ))}
          </div>

          {/* ----- 번호 항목 ----- */}
          <ol className="mt-1 flex flex-col">
            {items.map((item) => (
              <li key={item.label} className="flex flex-col gap-1.5 border-t border-gray-02 py-4">
                <Typography variant="me4" as="span" style={{ color: MUTED }}>
                  {item.label}
                </Typography>
                <Typography
                  variant="me3"
                  as="span"
                  className="font-semibold text-gray-09 break-keep"
                >
                  {item.value}
                </Typography>
              </li>
            ))}
          </ol>

          {/* ----- 주의사항 ----- */}
          {warnings[0] && (
            <div
              className="flex gap-2.5 rounded-xl px-3.5 py-3.5"
              style={{ backgroundColor: STICKER }}
            >
              <Typography
                variant="me4"
                as="span"
                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white font-bold text-gray-07"
                aria-hidden
              >
                !
              </Typography>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Typography variant="me4" as="span" style={{ color: MUTED }}>
                  사용 시 주의사항
                </Typography>
                <Typography
                  variant="me3"
                  as="span"
                  className="font-semibold text-gray-09 break-keep"
                >
                  {warnings[0]}
                </Typography>
              </div>
            </div>
          )}

          {/* ----- 푸터 ----- */}
          <div className="mt-5 flex items-end justify-between gap-3 border-t border-dashed border-gray-03 pt-4">
            {/* 카드를 받은 사람이 들어올 수 있는 유일한 길이라 가장 크게 적는다. 결과 코드는
              받는 쪽에서 쓸 데가 없어 자리를 주소에 내준다. */}
            <Typography variant="sb4" className="text-main">
              pakit.kr
            </Typography>
            <Barcode seed={resultCode} />
          </div>

          {isGuideOpen && (
            <div
              className="absolute inset-0 z-10 flex items-center justify-center bg-gray-09/40 px-6"
              onClick={() => setGuideOpen(false)}
            >
              <div className="w-full rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(25,31,40,0.2)]">
                <Typography variant="sb4" className="text-gray-09">
                  등급 기준
                </Typography>
                <dl className="mt-3 flex flex-col gap-1">
                  {RARITY_GRADES.map((item, index) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${
                        item.label === grade?.label ? "bg-gray-01" : ""
                      }`}
                    >
                      <GemIcon gem={item.gem} />
                      <Typography
                        variant="me3"
                        as="dt"
                        className="flex-1 font-semibold text-gray-09"
                      >
                        {item.label}
                      </Typography>
                      <Typography variant="me4" as="dd" className="text-gray-06 tabular-nums">
                        {gradeRangeText(index)}
                      </Typography>
                    </div>
                  ))}
                </dl>
                <Typography variant="me4" className="mt-3 text-gray-05 break-keep">
                  MBTI 유형별 분포를 기준으로 나눠요
                </Typography>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
