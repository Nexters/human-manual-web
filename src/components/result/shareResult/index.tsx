import { useParams } from "react-router-dom";
import Typography from "@/components/shared/Typography";
import Spinner from "@/components/shared/Spinner";
import { useToast } from "@/hooks/useToast";
import { useFriendNavigate } from "@/hooks/useFriendNavigate";
import { useTestStore } from "@/stores/testStore";
import { copyForShare } from "@/utils/share";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { entryState } from "@/lib/google-analytics/entry";
import friendBear from "@/assets/img/result/share/bear.png";
import questionMark from "@/assets/img/result/share/question.png";

interface ShareResultProps {
  /** 이 결과지 주인의 닉네임. 프로필 대결 왼쪽 라벨에 쓴다. */
  nickname: string;
  /** 내가 만든 결과인지. GA 에서 결과지 링크 복사를 나눠 본다. */
  isMyResult?: boolean;
  /** 초대받은 사람이 초대한 친구의 결과지를 구경 중인 경우. */
  invitation?: { hasMyResult: boolean; onStart: () => void };
  /** 이 결과지 주인의 장난감 이미지. 프로필 대결 왼쪽 자리에 들어간다. */
  imageUrl: string;
  /**
   * 친구 링크(?friend=)로 이 결과지에 이어진 상대의 닉네임.
   * 있으면 첫 버튼이 "공유하기" 대신 "○○님과 테스트 바로 확인"으로 바뀌고,
   * 프로필 대결 오른쪽 칸도 물음표 placeholder 대신 친구 정보로 채워진다.
   */
  friendNickname?: string;
  /** 친구의 장난감 이미지. friendNickname 이 있을 때 프로필 대결 오른쪽 자리에 들어간다. */
  friendImageUrl?: string;
  /** 케미 조회 중이면 첫 버튼을 스피너로 잠근다. */
  isCheckingChemi?: boolean;
  /** "친구에게 케미 테스트 공유하기" — 기존 공유 모달을 연다. */
  onSendChemiTest: () => void;
  /** friendNickname 이 있을 때, 케미 페이지로 바로 넘긴다. */
  onViewChemi?: () => void;
}

// 이 구간의 섹션 헤딩은 결과지의 다른 섹션 헤딩(SectionTitle, 24px)과 달리 Figma에서
// Pretendard Bold 20(=Typography h2)을 쓴다. 그래서 SectionTitle을 재사용하지 않는다.
function SectionHeading({
  title,
  subtitle,
  compact,
}: {
  title: string;
  subtitle: string;
  compact: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-[2px]">
      <Typography variant="h2" className="text-gray-09 text-center break-keep">
        {title}
      </Typography>
      <Typography variant={compact ? "sb4" : "sb3"} className="text-gray-06 text-center break-keep">
        {subtitle}
      </Typography>
    </div>
  );
}

// ------- ShareResult UI ------
// 궁합(Compatible) 데이터와 무관하게 결과 코드(id)만으로 동작하는 공유 UI라 별도 섹션으로 분리했다.
//
// 결과지를 케미 허브로 쓴다. 친구를 부르는 길은 "친구에게 케미 테스트 공유하기"(공유 모달) 하나로
// 모았다. 모달이 보내는 링크(/?friend=<내코드>)로 친구가 들어와 테스트를 마치면 그 화면에서 케미가 열린다.
export default function ShareResult({
  nickname,
  invitation,
  isMyResult = false,
  imageUrl,
  friendNickname,
  friendImageUrl,
  isCheckingChemi = false,
  onSendChemiTest,
  onViewChemi,
}: ShareResultProps) {
  const { id } = useParams<{ id: string }>();
  const inviteCode = id ?? "";
  const { open: openToast } = useToast();
  const navigate = useFriendNavigate();
  const resetTest = useTestStore((state) => state.reset);

  // 남의 결과지를 열었을 수도 있으므로 "내 것" 이라고 부르지 않는다. 주인 이름을 붙여 둔다.
  const ownerLabel = nickname ? `${nickname}님` : "나";
  // 친구 링크로 들어와 테스트를 마친 경우: 첫 버튼이 케미 페이지로 바로 넘기는 버튼이 된다.
  const hasFriend = Boolean(friendNickname);
  const showInvitePreview = !invitation && !hasFriend;
  // 상대 결과지에서는 주인이, 내 결과지에서는 초대한 친구가 케미 상대다.
  const partnerLabel = invitation
    ? invitation.hasMyResult
      ? ownerLabel
      : null
    : friendNickname
      ? `${friendNickname}님`
      : null;

  const handleCopyLink = async () => {
    // 결과 코드가 경로에 담긴 실제 결과지 링크를 복사한다.
    const url = new URL(`/result/${inviteCode}`, window.location.origin);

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

  const handleRetry = () => {
    resetTest();
    navigate("/?start=1", { state: entryState("결과지") });
  };

  const resultShareButton = (
    <button
      type="button"
      onClick={handleCopyLink}
      className="border-main-light text-main flex h-[54px] w-full items-center justify-center rounded-[10px] border-[1.5px] bg-white transition-opacity hover:opacity-90 active:opacity-80"
    >
      <Typography variant="h2" as="span">
        {invitation ? "↗ 이 결과지 공유" : "↗ 내 결과지 공유"}
      </Typography>
    </button>
  );

  return (
    <div
      id="chemi-share"
      className={`flex flex-col items-center px-5 pb-8 ${showInvitePreview ? "-mt-5" : "pt-6"}`}
    >
      {showInvitePreview && <div className="mb-12 w-full">{resultShareButton}</div>}

      {/* ------- 1. 케미 초대 ------ */}
      <SectionHeading
        compact={showInvitePreview}
        title={
          partnerLabel
            ? "두 사람의 케미 분석이 끝났어요!"
            : invitation
              ? `${ownerLabel}과 나의 케미를 알아볼까요?`
              : "친구와의 진짜 케미를 알아볼까요?"
        }
        subtitle={
          partnerLabel
            ? "우리 얼마나 잘 맞을까요?"
            : invitation
              ? "테스트를 마치면 둘의 케미가 바로 열려요."
              : "친구가 테스트를 마치면 둘의 케미가 공개돼요"
        }
      />

      {/* 프로필 대결 — 왼쪽은 이 결과지 주인, 오른쪽은 아직 모르는 친구 자리 */}
      <div
        className={`flex items-start justify-center gap-4 ${showInvitePreview ? "mt-6" : "mt-8"}`}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="flex size-[93px] items-center justify-center rounded-full bg-white">
            <img src={imageUrl} alt="" className="size-[72px] object-contain" />
          </div>
          <Typography variant="sb4" className="text-gray-07">
            {ownerLabel}
          </Typography>
        </div>

        <div className="flex h-[93px] items-center">
          <Typography variant="me3" as="span" className="text-gray-04">
            ×
          </Typography>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="relative flex size-[93px] items-center justify-center rounded-full bg-white">
            {hasFriend && friendImageUrl ? (
              <img src={friendImageUrl} alt="" className="size-[72px] object-contain" />
            ) : (
              <>
                <img src={friendBear} alt="" className="size-[78px] object-contain" />
                {/* 물음표 원본 비율(24x41)을 유지하도록 높이만 지정하고 너비는 auto */}
                <img src={questionMark} alt="" className="absolute h-[18px] w-auto" />
              </>
            )}
          </div>
          <Typography variant="sb4" className="text-gray-07">
            {hasFriend && friendNickname ? `${friendNickname}님` : invitation ? "나" : "친구"}
          </Typography>
        </div>
      </div>

      {showInvitePreview && (
        <ul
          aria-label="친구와의 케미 미리보기"
          className="text-gray-08 mt-6 flex w-full flex-col gap-3 rounded-2xl bg-white p-5 text-base leading-[1.4] font-medium tracking-[-0.04em] break-keep shadow-[0_4px_16px_rgba(24,41,101,0.05)] max-[380px]:px-3 max-[380px]:text-[15px] max-[359px]:text-sm [&>li]:flex [&>li]:items-center [&>li]:gap-2.5"
        >
          <li>
            <span aria-hidden="true">🧸</span>
            <strong className="text-gray-09">우리는 환상의 장난감? 환장의 장난감?</strong>
          </li>
          <li>
            <span aria-hidden="true">💭</span>우리 사이에 서운함이 생기는 이유
          </li>
          <li>
            <span aria-hidden="true">💌</span>서로에게 꼭 필요한 한마디
          </li>
          <li>
            <span aria-hidden="true">🤝</span>우리가 잘 지내려면 꼭 알아야 할 것
          </li>
        </ul>
      )}

      {/* ------- 2. 행동 버튼 ------ */}
      <div className={`flex w-full flex-col gap-3 ${showInvitePreview ? "mt-6" : "mt-8"}`}>
        {partnerLabel || invitation ? (
          <button
            type="button"
            onClick={partnerLabel ? onViewChemi : invitation?.onStart}
            disabled={isCheckingChemi}
            className="bg-main flex min-h-[54px] w-full items-center justify-center rounded-[10px] px-4 py-3 text-white transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-60"
          >
            {isCheckingChemi ? (
              <Spinner className="size-6" />
            ) : (
              <Typography variant="h2" as="span">
                {partnerLabel ? `💞 ${partnerLabel}과 케미 확인하기` : "나도 테스트하고 케미 보기"}
              </Typography>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onSendChemiTest}
            className="bg-main flex h-[54px] w-full items-center justify-center rounded-[10px] text-white transition-opacity hover:opacity-90 active:opacity-80"
          >
            <Typography variant="h2" as="span">
              친구에게 케미 테스트 공유하기
            </Typography>
          </button>
        )}

        {/* 결과가 이미 있는 사람에게만 다시 테스트하는 길을 옆에 둔다. Figma 폭 비율 129:210 ≈ 37:63.
            결과가 없는 사람은 위 버튼이 이미 테스트로 보내므로 같은 곳으로 가는 버튼을 또 두지 않는다.
            내 결과지: 이미 테스트를 마쳤으니 "테스트 하기" 없이 공유만 둔다. */}
        {invitation?.hasMyResult ? (
          <div className="flex w-full gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="border-gray-04 text-gray-06 flex h-[54px] flex-[37] items-center justify-center rounded-[10px] border-[1.5px] bg-white transition-opacity hover:opacity-90 active:opacity-80"
            >
              <Typography variant="h2" as="span">
                테스트 하기
              </Typography>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="border-main-light text-main flex h-[54px] flex-[63] items-center justify-center rounded-[10px] border-[1.5px] bg-white transition-opacity hover:opacity-90 active:opacity-80"
            >
              <Typography variant="h2" as="span">
                ↗ 이 결과지 공유
              </Typography>
            </button>
          </div>
        ) : (
          !showInvitePreview && resultShareButton
        )}
      </div>
    </div>
  );
}
