import Spinner from "@/components/shared/Spinner";
import Typography from "@/components/shared/Typography";
import { cn } from "@/lib/cn";

interface FloatingChemiButtonProps {
  /** 버튼에 그대로 찍히는 문구. 이모지를 붙일지는 호출부가 정한다. */
  label: string;
  visible: boolean;
  loading?: boolean;
  onClick: () => void;
}

// 결과지가 길어 맨 아래 케미 버튼까지 못 내려가는 사람이 많다. 히어로를 지나면 화면 아래에 띄우고,
// 케미 섹션이 보이기 시작하면 같은 버튼이 두 개 보이지 않게 숨긴다.
// "맨 위로" 버튼은 이 버튼이 떠 있는 동안 위로 비켜서므로 좌우 여백은 20px 이다.
// 가장 긴 문구(6자 이름 + "님과 케미 결과 나왔어요")가 360px 화면에서도 잘리지 않는다.
export default function FloatingChemiButton({
  label,
  visible,
  loading = false,
  onClick,
}: FloatingChemiButtonProps) {
  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+20px)] z-30 flex justify-center px-5 transition-all duration-300",
        visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
      )}
      aria-hidden={!visible}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        tabIndex={visible ? 0 : -1}
        className={cn(
          "bg-main flex h-12 max-w-full min-w-[180px] items-center justify-center gap-1.5 rounded-full px-6 text-white shadow-[0_8px_24px_rgba(18,49,255,0.35)] transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60",
          visible && "pointer-events-auto",
        )}
      >
        {loading ? (
          <Spinner className="size-5" />
        ) : (
          <Typography variant="sb4" as="span" className="truncate">
            {label}
          </Typography>
        )}
      </button>
    </div>
  );
}
