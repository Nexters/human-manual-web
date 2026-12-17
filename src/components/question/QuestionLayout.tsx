import { useEffect, useRef, type ReactNode } from "react";
import DevFillAnswersButton from "@/components/question/DevFillAnswersButton";
import ProgressBar from "@/components/question/ProgressBar";
import ChevronLeftIcon from "@/components/shared/icons/ChevronLeftIcon";
import Typography from "@/components/shared/Typography";
import { TOTAL_STEPS } from "@/constants/questions";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useFriendCode } from "@/hooks/useFriendCode";
import { cn } from "@/lib/cn";

type QuestionLayoutProps = {
  order: number;
  title: string;
  hint?: string;
  background?: "gray" | "white";
  titleAlign?: "left" | "center";
  onSeek?: (order: number) => void;
  maxOrder?: number;
  onBack: () => void;
  onReset: () => void;
  children: ReactNode;
  footer: ReactNode;
};

function inviteMessage(order: number, nickname: string) {
  const progress = order / TOTAL_STEPS;
  const name = <strong className="text-gray-08 truncate font-semibold">{nickname}님</strong>;
  if (progress >= 0.75) return <>{name}과의 케미 공개까지 조금만!</>;
  if (progress >= 0.5) return <>벌써 절반! {name}과 닮았을까?</>;
  if (progress >= 0.25) return <>{name}과 나의 성향 비교 중</>;
  return <>{name}과의 케미를 알아보는 중</>;
}

const QuestionLayout = ({
  order,
  title,
  hint,
  background = "gray",
  titleAlign = "left",
  onSeek,
  maxOrder,
  onBack,
  onReset,
  children,
  footer,
}: QuestionLayoutProps) => {
  const friendCode = useFriendCode();
  const { data: friend } = useAssessmentResult(friendCode ?? "");
  const contentRef = useRef<HTMLDivElement>(null);

  // 문항이 바뀔 때마다 선택지 영역에 포커스를 옮겨둔다.
  // 그래야 첫 Tab 이 뒤로가기·다시하기·진행바를 건너뛰고 선택지로 바로 들어간다.
  useEffect(() => {
    contentRef.current?.focus({ preventScroll: true });
  }, [order]);

  return (
    <div
      className={cn(
        "flex flex-1 flex-col px-5 pb-[max(16px,env(safe-area-inset-bottom))]",
        background === "white" ? "bg-white" : "bg-gray-00",
      )}
    >
      <div className="relative flex h-12 shrink-0 items-center [@media(max-height:740px)]:h-10">
        <button
          type="button"
          onClick={onBack}
          aria-label="이전 문항으로"
          className="text-gray-09 flex size-[30px] items-center justify-center"
        >
          <ChevronLeftIcon className="w-[10px]" />
        </button>

        <div className="ml-auto flex items-center gap-[10px]">
          {import.meta.env.DEV && (
            <>
              <DevFillAnswersButton />
              <Typography variant="me3" as="span" className="text-gray-03" aria-hidden>
                |
              </Typography>
            </>
          )}
          <button type="button" onClick={onReset} className="text-gray-06">
            <Typography variant="me3" as="span">
              검사 다시하기
            </Typography>
          </button>
        </div>
      </div>

      <div className="mt-1">
        <ProgressBar current={order} total={TOTAL_STEPS} onSeek={onSeek} maxOrder={maxOrder}>
          {friend && (
            <div className="mb-3 flex items-center gap-2 text-sm leading-5 tracking-[-0.03em] max-[359px]:gap-1 max-[359px]:text-[13px]">
              <img
                src={friend.overview.image_url}
                alt=""
                className="size-7 shrink-0 object-contain"
              />
              <span className="text-gray-07 flex min-w-0 items-center font-medium whitespace-pre">
                {inviteMessage(order, friend.participant.nickname)}
              </span>
              <span className="text-gray-06 ml-auto shrink-0 text-[13px] font-medium tabular-nums">
                {order}/{TOTAL_STEPS}
              </span>
            </div>
          )}
        </ProgressBar>
      </div>

      <Typography
        variant="h1"
        className={cn(
          "mt-[6px] whitespace-pre-line text-black",
          titleAlign === "center" ? "w-full text-center" : "max-w-[322px]",
        )}
      >
        {title}
      </Typography>

      {hint && (
        <Typography variant="sb4" className="text-gray-06 mt-[6px]">
          {hint}
        </Typography>
      )}

      <div
        ref={contentRef}
        tabIndex={-1}
        className={cn(
          "flex flex-1 flex-col outline-none",
          footer
            ? "justify-center py-4 [@media(max-height:740px)]:py-2"
            : "pt-[clamp(20px,calc(15dvh-80px),48px)]",
        )}
      >
        {children}
      </div>

      {footer && <div className="mt-auto">{footer}</div>}
    </div>
  );
};

export default QuestionLayout;
