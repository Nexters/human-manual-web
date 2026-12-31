import QuestionCtaButton from "@/components/question/QuestionCtaButton";
import Typography from "@/components/shared/Typography";
import bearSilhouette from "@/assets/img/result/share/bear.png";
import questionMark from "@/assets/img/result/share/question.png";
import styles from "./InvitePreviewStep.module.css";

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
  const previewItems = [
    "나를 닮은 장난감과 나 사용 설명서",
    `${friendNickname}님과 케미 몇 점?`,
    "우리는 환상의 장난감? 환장의 장난감?",
    "우리 사이에 서운함이 생기는 이유",
    "서로에게 꼭 필요한 한마디",
  ];

  return (
    <div className={styles.page}>
      <div className="text-center">
        <p className="text-[16px] font-medium text-gray-07">
          {friendNickname}님이 함께 케미를 보고 싶어 해요
        </p>
        <h1 className={styles.title}>우리 둘의 케미는 몇 점일까?</h1>
      </div>

      <section aria-labelledby="invite-benefits">
        <div className={styles.match}>
          <div className={styles.face}>
            <img src={friendImageUrl} alt={`${friendNoun} 캐릭터`} />
          </div>
          <div className={styles.score} role="img" aria-label="케미 점수 미공개">
            <span>
              ??<small>점</small>
            </span>
          </div>
          <div className={styles.face}>
            <img src={bearSilhouette} alt="" />
            <img src={questionMark} alt="" className="absolute h-[32%] w-auto" />
          </div>
          <span className="col-start-1 truncate">{friendNickname}님</span>
          <span className="col-start-3">나</span>
        </div>
        <div>
          <Typography variant="me3" className="mb-2.5 flex items-center justify-center gap-1.5">
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            >
              <circle cx="8" cy="8" r="6.25" />
              <path d="M8 4.5V8l2.5 1.5" />
            </svg>
            약 3분 · 회원가입 없이 무료
          </Typography>
          <QuestionCtaButton className="rounded-xl" onClick={onStart}>
            테스트하고 케미 보기
          </QuestionCtaButton>
        </div>

        <div className={styles.links}>
          <button
            type="button"
            onClick={onRestoreResult}
            disabled={restorePending}
            aria-describedby="restore-guide"
          >
            {restorePending ? "결과를 확인하고 있어요…" : "이미 테스트 했다면?"}
          </button>
          <span aria-hidden="true" className="h-3 shrink-0 border-l border-gray-03" />
          <button type="button" onClick={onViewFriendResult}>
            {friendNickname}님 결과지 보기
          </button>
        </div>
        <p className="sr-only" id="restore-guide">
          로그인하면 계정에 보관한 결과로 케미를 볼 수 있어요.
        </p>
        {restoreHint && (
          <p role="status" className="mt-2 text-center text-sm">
            {restoreHint}
          </p>
        )}
        <div className={styles.benefits}>
          <Typography id="invite-benefits" as="h2" variant="h3" className="text-gray-09">
            테스트하면 이런 걸 알 수 있어요
          </Typography>
          <ul>
            {previewItems.map((text) => (
              <li key={text}>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
