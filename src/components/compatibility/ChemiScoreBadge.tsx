import { useCountUpOnVisible } from "@/hooks/useCountUpOnVisible";
import { cn } from "@/lib/cn";

type ChemiScoreBadgeProps = {
  /** null 이면 아직 모르는 점수라 "??" 로 잠가 둔다(초대 미리보기). */
  score: number | null;
  className?: string;
};

const SIZE = 76;
const STROKE_WIDTH = 5;
const RADIUS = (SIZE - STROKE_WIDTH) / 2 - 4;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// 두 사람 프로필 사이(예전 "×" 자리)에 걸치는 케미 점수 배지.
// 헤드라인·설명과 따로 놀던 게이지 카드를 없애고, 점수를 두 사람을 잇는 자리에 둔다.
export default function ChemiScoreBadge({ score, className }: ChemiScoreBadgeProps) {
  const locked = score === null;
  const target = locked ? 0 : Math.min(Math.max(score, 0), 100);
  const { value: animatedScore, ref } = useCountUpOnVisible<HTMLDivElement>(target);
  const offset = CIRCUMFERENCE * (1 - animatedScore / 100);

  return (
    <div
      ref={ref}
      {...(locked
        ? { role: "img", "aria-label": "케미 점수 미공개" }
        : {
            role: "meter",
            "aria-label": "케미 점수",
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-valuenow": target,
          })}
      className={cn(
        "relative flex size-[76px] shrink-0 items-center justify-center rounded-full bg-white shadow-[0_4px_15px_rgba(0,0,0,0.08)]",
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden="true"
        className="absolute inset-0 size-full -rotate-90"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--color-main)"
          strokeOpacity={0.15}
          strokeWidth={STROKE_WIDTH}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--color-main)"
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          className={cn(locked && "hidden")}
        />
      </svg>
      <span aria-hidden="true" className="relative flex flex-col items-center leading-none">
        <span className="text-gray-06 text-[10px] font-semibold tracking-[-0.2px]">케미</span>
        <span className="text-main mt-0.5 text-[22px] font-bold tracking-[-0.8px]">
          {locked ? "??" : animatedScore}
        </span>
      </span>
    </div>
  );
}
