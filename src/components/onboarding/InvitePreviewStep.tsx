import QuestionCtaButton from "@/components/question/QuestionCtaButton";
import Typography from "@/components/shared/Typography";
import MatchupProfileCard from "@/components/compatibility/MatchupProfileCard";
import ChemiScoreBadge from "@/components/compatibility/ChemiScoreBadge";
import bearSilhouette from "@/assets/img/result/share/bear.png";
import questionMark from "@/assets/img/result/share/question.png";

type InvitePreviewStepProps = {
  friendNickname: string;
  friendNoun: string;
  friendImageUrl: string;
  onStart: () => void;
  onRestoreResult: () => void;
  restorePending?: boolean;
  restoreHint?: string;
  onViewFriendResult: () => void;
};

/**
 * 친구 초대 링크로 들어온 첫 화면.
 * 케미 페이지와 같은 매치업(두 사람 + 가운데 점수 배지)을 점수만 "??" 로 잠근 채 보여줘서,
 * 테스트를 마치면 어떤 화면이 열리는지 한눈에 보이게 한다.
 * 위에서부터 "누가 보냈나 → 우리 둘 → 시작 버튼"만 첫 화면에 들어오도록 나머지는 아래로 둔다.
 */
export default function InvitePreviewStep({
  friendNickname,
  friendNoun,
  friendImageUrl,
  onStart,
  onRestoreResult,
  restorePending = false,
  restoreHint,
  onViewFriendResult,
}: InvitePreviewStepProps) {
  // 케미 페이지에 실제로 나오는 내용(관계 이름·점수·서로에게 해줄 말·갈등 패턴)을 질문으로 보여줘
  // 답이 궁금해지게 한다. 없는 내용을 약속하지 않도록 케미 페이지와 맞춰 둔다.
  const previewItems = [
    { emoji: "🧸", text: "나를 닮은 장난감은?" },
    { emoji: "💯", text: `${friendNickname}님과 케미 몇 점?` },
    { emoji: "✨", text: "우리는 환상의 장난감? 환장의 장난감?" },
    { emoji: "💌", text: `${friendNickname}님을 대할 때 기억할 한 가지` },
    { emoji: "⚡", text: "우리가 자꾸 부딪히는 지점" },
  ];

  return (
    <div className="bg-gray-00 flex min-h-dvh flex-col items-center px-5 pt-10 pb-10">
      {/* ------- 헤드라인 ------ */}
      <div className="flex flex-col items-center gap-1 text-center">
        <Typography variant="me2" className="text-gray-06 break-keep">
          {friendNickname}님이 함께 케미를 보고 싶어 해요
        </Typography>
        <Typography variant="h1" className="text-gray-09 break-keep">
          우리 케미, <span className="text-main">몇 점</span>일까?
        </Typography>
      </div>

      {/* ------- 매치업: 친구 × ?? × 나 (케미 페이지와 같은 배치) ------ */}
      <div className="mt-8 flex items-start justify-center">
        <MatchupProfileCard
          nickname={friendNickname}
          image={friendImageUrl}
          imageAlt={`${friendNoun} 캐릭터`}
          onViewResult={onViewFriendResult}
          ariaLabel={`${friendNickname}님 결과지 보기`}
        />
        <div className="relative z-10 -mx-4 flex h-[134px] items-center justify-center">
          <ChemiScoreBadge score={null} />
        </div>
        <div className="flex min-w-0 flex-col items-center gap-[10px]">
          <span className="relative mb-[2px] flex size-[134px] items-center justify-center rounded-full bg-white shadow-[0_4px_15px_rgba(0,0,0,0.06)]">
            <img src={bearSilhouette} alt="" className="size-[105px] object-contain" />
            <img src={questionMark} alt="" className="absolute h-[24px] w-auto opacity-70" />
          </span>
          <span className="flex flex-col items-center">
            <Typography variant="h2" as="span" className="text-gray-09">
              나
            </Typography>
            <Typography variant="me3" as="span" className="text-gray-06">
              테스트하면 공개
            </Typography>
          </span>
        </div>
      </div>

      {/* ------- 시작 버튼: 짧은 화면(인앱 브라우저)에서도 바로 보이도록 아래에 붙인다 ------ */}
      <div className="from-gray-00/0 to-gray-00 sticky bottom-0 z-20 -mx-5 mt-4 w-[calc(100%+40px)] bg-gradient-to-b to-30% px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <Typography variant="me3" className="text-gray-07 mb-2 text-center">
          약 3분 · 회원가입 없이 무료
        </Typography>
        <QuestionCtaButton tone="point" onClick={onStart}>
          테스트하고 케미 보기
        </QuestionCtaButton>
      </div>

      {/* ------- 테스트하면 받는 것 ------ */}
      <div className="mt-4 flex w-full flex-col items-center">
        <Typography variant="sb3" className="text-gray-08 text-center break-keep">
          테스트하면 이런 걸 알 수 있어요
        </Typography>
        <div className="mt-3 flex w-full flex-col gap-3 rounded-[10px] bg-white px-6 py-5 shadow-[0_4px_15px_rgba(0,0,0,0.04)]">
          {previewItems.map(({ emoji, text }) => (
            <div key={text} className="flex items-center gap-3">
              <span aria-hidden className="w-6 shrink-0 text-center text-[18px] leading-none">
                {emoji}
              </span>
              <Typography variant="me2" as="span" className="text-gray-08 break-keep">
                {text}
              </Typography>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex w-full flex-col items-center gap-3">
        <button
          type="button"
          onClick={onRestoreResult}
          disabled={restorePending}
          className="border-point text-sub-4 flex min-h-[54px] w-full items-center justify-center rounded-[10px] border bg-white px-4 py-3 transition-opacity active:opacity-90 disabled:opacity-50"
        >
          <Typography variant="h2" as="span">
            {restorePending ? "결과를 확인하고 있어요…" : "이미 테스트 했다면?"}
          </Typography>
        </button>
        <Typography variant="me3" className="text-gray-06 text-center break-keep">
          로그인하면 계정에 보관한 결과로 케미를 볼 수 있어요.
        </Typography>
        {restoreHint && (
          <p role="status" className="text-gray-07 text-center text-sm break-keep">
            {restoreHint}
          </p>
        )}
      </div>
    </div>
  );
}
