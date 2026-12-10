import { cn } from "@/lib/cn";

type LockedPreviewProps = {
  /** 흐리게 깔 자리 채움 문장. 화면 낭독기에는 읽히지 않는다. */
  filler: string;
  /** 흐린 문장 아래에 보이는 링크 문구. */
  label: string;
  /** 버튼 전체의 접근성 이름. */
  ariaLabel: string;
  /** right: 흐린 줄 아래 오른쪽 끝 작은 링크(›). left: 흐린 줄 아래 왼쪽 링크 문구. */
  labelAlign?: "right" | "left";
  onClick: () => void;
  className?: string;
};

// 유료 설명서로 이어지는 흐린 미리보기. 흐린 문장과 링크 문구를 한 버튼으로 묶어
// 어디를 눌러도 같은 곳으로 이동한다.
export default function LockedPreview({
  filler,
  label,
  ariaLabel,
  labelAlign = "right",
  onClick,
  className,
}: LockedPreviewProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className={cn(
        "block w-full cursor-pointer rounded-[8px] text-left focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="text-gray-07 line-clamp-2 block text-[14px] leading-[1.5] font-medium tracking-[-0.56px] blur-[4px] select-none"
      >
        {filler}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "text-sub-4 block font-semibold",
          labelAlign === "right" ? "mt-1 text-right text-[13px]" : "mt-3 py-1 text-[14px]",
        )}
      >
        {labelAlign === "right" ? `${label} ›` : label}
      </span>
    </button>
  );
}
