import type { ReactNode } from "react";
import Typography from "@/components/shared/Typography";
import { cn } from "@/lib/cn";

type MatchupProfileCardProps = {
  nickname: ReactNode;
  image: string;
  imageAlt: string;
  onViewResult: () => void;
  /** 버튼 이름. 기본은 화면 글자(사진 설명 + 닉네임 + 결과지 보기)를 그대로 읽는다. */
  ariaLabel?: string;
  className?: string;
};

// 결과지 보기는 보조 동작이라 버튼 대신 작은 회색 글자로 두고, 프로필 전체를 누를 수 있게 한다.
// 두 사람과 가운데 점수가 먼저 읽히도록.
export default function MatchupProfileCard({
  nickname,
  image,
  imageAlt,
  onViewResult,
  ariaLabel,
  className,
}: MatchupProfileCardProps) {
  return (
    <button
      type="button"
      onClick={onViewResult}
      aria-label={ariaLabel}
      className={cn(
        "group flex min-w-0 flex-col items-center gap-[10px] rounded-3xl transition-opacity active:opacity-80",
        className,
      )}
    >
      <span className="mb-[2px] flex size-[134px] items-center justify-center rounded-full bg-white shadow-[0_4px_15px_rgba(0,0,0,0.06)]">
        <img src={image} alt={imageAlt} className="size-[105px] object-contain" />
      </span>

      <span className="flex max-w-full flex-col items-center">
        <Typography variant="h2" as="span" className="text-gray-09 max-w-full truncate">
          {nickname}님
        </Typography>
        <Typography
          variant="me3"
          as="span"
          className="text-gray-06 group-hover:text-gray-08 group-hover:underline underline-offset-4"
        >
          결과지 보기 ›
        </Typography>
      </span>
    </button>
  );
}
