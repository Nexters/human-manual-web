import { useState } from "react";
import Typography from "@/components/shared/Typography";

const messages = [
  { id: "chicken", text: "진짜 신박한 테스트 찾았다. 케미 80점 넘으면 치킨 콜? 🍗" },
  { id: "casual", text: "야 이거 해봐ㅋㅋ 우리 몇 점 나오는지 궁금함 👀" },
  { id: "curious", text: "나 이거 했는데 생각보다 너무 나야ㅋㅋ 너도 해봐 🤭" },
  { id: "relationship", text: "우리 잘 맞는 이유 여기서 알려준대ㅋㅋ 🫶" },
  { id: "challenge", text: "우리 케미 90점 넘을 것 같지 않냐 🔥" },
  { id: "group", text: "여기서 나랑 제일 잘 맞는 사람 누구임ㅋㅋ 🏆" },
  { id: "couple", text: "우리 맨날 같은 걸로 티격태격하는데 케미는 몇 점일까ㅋㅋ 💕" },
];

type FriendChemiTestModalProps = {
  url: string;
  onVariantChange: (variant: string) => void;
  onShare: (message: string, variant: string) => void;
  onCopyLink: () => void;
};

export default function FriendChemiTestModal({
  url,
  onVariantChange,
  onShare,
  onCopyLink,
}: FriendChemiTestModalProps) {
  const [index, setIndex] = useState(0);
  const selected = messages[index];
  const message = `${selected.text}\n${url}`;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <Typography variant="me2" className="text-gray-06 -mt-5 text-center break-keep">
        아래 문구를 복사해서 친구나 연인에게
        <br />
        또는 단톡방에 보내면 바로 초대돼요!
      </Typography>

      <div className="bg-gray-00 border-gray-02 w-full rounded-[12px] border px-4 pt-4 pb-1">
        <textarea
          readOnly
          value={message}
          aria-label="친구에게 보낼 문구"
          className="text-gray-08 block h-[108px] w-full resize-none break-keep bg-transparent [overflow-wrap:anywhere] text-[16px] leading-[1.5] font-medium tracking-[-0.64px] focus:outline-none"
        />
        <div className="flex items-center justify-between">
          <span
            className="text-gray-06 text-[13px] tabular-nums"
            aria-live="polite"
            aria-atomic="true"
          >
            {index + 1} / {messages.length}
            <span className="sr-only">{selected.text}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              const next = (index + 1) % messages.length;
              setIndex(next);
              onVariantChange(messages[next].id);
            }}
            className="text-main -mr-2 flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[14px] font-semibold active:opacity-60"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10a8 8 0 0 0-14-3L3 10m0-6v6h6M4 14a8 8 0 0 0 14 3l3-3m0 6v-6h-6" />
            </svg>
            멘트 바꾸기
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onShare(message, selected.id)}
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
