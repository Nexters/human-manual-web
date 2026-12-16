import Button from "@/components/shared/Button";
import { cn } from "@/lib/cn";
import type { Gender } from "@/types/assessment";
import Typography from "@/components/shared/Typography";
import TextField from "@/components/shared/TextField";
import SpeechBubble from "@/components/onboarding/SpeechBubble";
import notebookBg from "@/assets/img/notebook-bg.jpg";

const GENDERS = ["여자", "남자"] as const;

// 결제 직전에 다시 묻는 화면과 같은 색을 써서, 같은 질문이라는 게 보이게 한다.
const GENDER_STYLE: Record<Gender, string> = {
  여자: "border-sub-4 bg-[#fff3f8] text-sub-4",
  남자: "border-main bg-[#f2f6ff] text-main",
};

type NameInputStepProps = {
  name: string;
  gender: Gender | null;
  onNameChange: (name: string) => void;
  onGenderChange: (gender: Gender) => void;
  onNext: () => void;
};

export default function NameInputStep({
  name,
  gender,
  onNameChange,
  onGenderChange,
  onNext,
}: NameInputStepProps) {
  const canGoNext = Boolean(name.trim()) && gender !== null;

  return (
    <div className="relative flex h-full min-h-dvh flex-col overflow-hidden">
      <img src={notebookBg} alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-black/30" />
      <div className="relative flex flex-1 flex-col px-5 pt-[95px] pb-10">
        <SpeechBubble
          chipAlign="center"
          message={
            <div className="flex flex-col items-center gap-1 text-center break-keep">
              <Typography variant="h3">배송 전에 몇 가지만 확인할게요!</Typography>
              <Typography variant="sb4" className="text-gray-07 font-normal">
                이름과 성별을 알려주세요
              </Typography>
            </div>
          }
        />
        <div className="flex-1" />
        <div className="flex flex-col gap-2.5">
          <TextField
            placeholder="이름을 입력해주세요"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            onKeyDown={(e) => {
              // 한글은 Enter 로 조합을 확정한다. 그 Enter 까지 받으면 마지막 글자가
              // 확정되기 전에 넘어가 이름이 잘린다.
              if (e.nativeEvent.isComposing) return;
              if (e.key !== "Enter" || !canGoNext) return;
              onNext();
            }}
            enterKeyHint="next"
            maxLength={6}
            className="text-center"
          />
          <div role="group" aria-label="성별" className="grid grid-cols-2 gap-2.5">
            {GENDERS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={gender === option}
                onClick={() => onGenderChange(option)}
                className={cn(
                  "h-[60px] cursor-pointer rounded-2xl border-2 text-[17px] font-bold transition-colors",
                  gender === option
                    ? GENDER_STYLE[option]
                    : "text-gray-05 border-transparent bg-white/95",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1" />
      </div>
      <div className="relative px-5 pb-10">
        <Button className="w-full" disabled={!canGoNext} onClick={onNext}>
          다음
        </Button>
      </div>
    </div>
  );
}
