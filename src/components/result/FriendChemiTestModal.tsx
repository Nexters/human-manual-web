import Typography from "@/components/shared/Typography";

type FriendChemiTestModalProps = {
  url: string;
  onShare: (message: string, variant: string) => void;
  onCopyLink: () => void;
};

export default function FriendChemiTestModal({
  url,
  onShare,
  onCopyLink,
}: FriendChemiTestModalProps) {
  const message = `진짜 신박한 테스트 찾았다. 케미 80점 넘으면 치킨 콜? 🍗\n${url}`;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <Typography variant="me2" className="text-gray-06 -mt-5 text-center break-keep">
        아래 문구를 복사해서 친구나 연인에게
        <br />
        또는 단톡방에 보내면 바로 초대돼요!
      </Typography>

      <div className="bg-gray-00 border-gray-02 w-full rounded-[12px] border p-4">
        <textarea
          readOnly
          value={message}
          aria-label="친구에게 보낼 문구"
          className="text-gray-08 block h-24 w-full resize-none break-keep bg-transparent [overflow-wrap:anywhere] text-[16px] leading-[1.5] font-medium tracking-[-0.64px] focus:outline-none"
        />
      </div>

      <button
        type="button"
        onClick={() => onShare(message, "chicken")}
        className="bg-main mt-2 flex h-[54px] w-full items-center justify-center rounded-[10px] text-white transition-opacity hover:opacity-90 active:opacity-80"
      >
        <Typography variant="h2" as="span">
          복사 후 친구에게 공유
        </Typography>
      </button>

      {/* 문구와 링크가 한 문자열이면 주소창에 붙여넣어도 이동할 수 없다. 링크만 복사할 길을 남긴다. */}
      <button type="button" onClick={onCopyLink} className="text-gray-05 underline">
        <Typography variant="me3" as="span">
          링크만 복사하기
        </Typography>
      </button>
    </div>
  );
}
