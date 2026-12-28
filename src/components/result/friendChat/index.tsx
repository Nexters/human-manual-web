import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import kakaoSymbol from "@/assets/svgs/auth/kakao-symbol.svg";
import {
  chatStep,
  observeChatCredits,
  pendingHeaders,
  rememberChatAttempt,
} from "@/lib/google-analytics/friendChat";
import { firstInSession } from "@/lib/google-analytics/firstInSession";
import { invite, loadKakao } from "./kakao";

interface Chat {
  javascript_key: string;
  messages: string[];
  confirmed?: string[];
}

interface Props {
  nickname?: string | null;
  resultCode: string;
}

const speakers = ["🐥", "🐻", "🐰", "🐻"];

function opening(nickname?: string | null) {
  const name = nickname?.trim();
  if (!name || !/[가-힣]$/.test(name))
    return `야 어제 ${name || "얘"} 얘기하다가 진짜 웃긴 거 생각났어ㅋㅋ`;
  const hasBatchim = (name.charCodeAt(name.length - 1) - 0xac00) % 28 !== 0;
  const familiar = hasBatchim ? name + "이" : name;
  return `야 어제도 ${familiar}가 ${familiar} 했잖아ㅋㅋ`;
}

export default function FriendChat({ nickname, resultCode }: Props) {
  const [attempt, setAttempt] = useState<{ count: number; until: number }>();
  const [failed, setFailed] = useState(false);
  const chat = useQuery({
    queryKey: ["friend-chat", resultCode],
    queryFn: async () =>
      (
        await apiClient.get<Chat | null>(`/api/results/${resultCode}/friend-chat`, {
          headers: pendingHeaders(resultCode),
        })
      ).data,
    refetchOnWindowFocus: "always",
    retry: 1,
    refetchInterval: ({ state }) =>
      attempt && Date.now() < attempt.until && state.data?.messages.length === attempt.count
        ? 2000
        : false,
  });
  const visible = chat.data?.messages.length ?? 0;
  const key = chat.data?.javascript_key;
  const sdk = useQuery({
    queryKey: ["kakao-sdk", key],
    enabled: !!key && visible < 3,
    queryFn: () => loadKakao(key!),
    staleTime: Infinity,
    retry: false,
  });
  const previous = useRef<number | undefined>(undefined);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = section.current;
    if (!node || !chat.data) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.25) return;
        if (firstInSession(`friend-chat:${resultCode}`)) chatStep("friend_chat_view", visible);
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [chat.data, resultCode, visible]);

  useEffect(() => {
    if (sdk.isError && firstInSession(`chat-sdk-error:${resultCode}`))
      chatStep("friend_chat_sdk_error", visible);
  }, [sdk.isError, resultCode, visible]);

  useEffect(() => {
    if (!chat.data) return;
    observeChatCredits(resultCode, visible, chat.data.confirmed ?? []);
    if (previous.current !== undefined && visible > previous.current)
      chatStep("friend_chat_unlock_view", visible);
    previous.current = visible;
  }, [chat.data, resultCode, visible]);

  if (!chat.data) return null;
  const lines = [opening(nickname), ...Array.from({ length: 3 }, (_, i) => chat.data?.messages[i])];
  function share() {
    if (!sdk.data) {
      chatStep("friend_chat_sdk_retry", visible);
      void sdk.refetch();
      return;
    }
    try {
      const shareId = invite(sdk.data, resultCode, nickname);
      setFailed(false);
      setAttempt({ count: visible, until: Date.now() + 30000 });
      rememberChatAttempt(resultCode, visible, shareId);
    } catch {
      chatStep("friend_chat_kakao_error", visible + 1);
      setFailed(true);
    }
  }
  return (
    <section
      ref={section}
      aria-labelledby="friend-chat-title"
      id="friend-chat"
      className="mx-5 my-6 scroll-mt-20 rounded-[24px] bg-[#eaf1ff] p-5"
    >
      <h2
        id="friend-chat-title"
        className="break-keep [overflow-wrap:anywhere] text-xl font-extrabold tracking-tight text-gray-09"
      >
        🤫 {nickname?.trim() ? nickname.trim() + "님" : "내가"} 없는 단톡방,
        <br />
        친구들은 뭐라고 할까?
      </h2>
      <p className="mt-1 text-[13px] text-gray-07">테스트 결과로 상상해 본 친구들의 대화예요</p>
      <ol className="mt-4 flex flex-col gap-3" aria-live="polite">
        {lines.map((line, i) => (
          <li key={i} className="flex items-start gap-2">
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-full bg-white/70 text-xl"
            >
              {speakers[i]}
            </span>
            {i <= visible ? (
              <p className="rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-[15px] leading-[1.5] font-medium tracking-tight break-keep text-gray-09">
                {line}
              </p>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl rounded-tl-sm bg-white px-3.5 py-3">
                <span aria-hidden className="flex flex-col gap-1.5 blur-[3px]">
                  <span
                    className={
                      i === 2 ? "h-2 w-24 rounded bg-slate-300" : "h-2 w-32 rounded bg-slate-300"
                    }
                  />
                  <span className="h-2 w-16 rounded bg-slate-300" />
                </span>
                <span aria-label={`서로 다른 채팅방 ${i}곳에 공유 후 공개`} role="img">
                  🔒
                </span>
              </div>
            )}
          </li>
        ))}
      </ol>
      {visible < lines.length - 1 && (
        <>
          <p className="mt-5 mb-2 text-center text-sm font-medium text-gray-07">
            새 채팅방에 보낼 때마다 한 줄씩 열려요
            <span className="block text-xs mt-1">나와의 채팅과 이미 공유한 방은 제외돼요</span>
          </p>
          <button
            type="button"
            onClick={share}
            disabled={sdk.isPending}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#fee500] py-3 text-[15px] font-bold text-[#191919] disabled:opacity-60"
          >
            <img src={kakaoSymbol} alt="" width="18" height="18" />
            {sdk.isError
              ? "카카오톡 공유 다시 불러오기"
              : `카카오톡으로 공유하고 ${visible === 2 ? "마지막" : "다음"} 톡 보기`}
          </button>
          {failed || sdk.isError ? (
            <p role="alert" className="mt-2 text-center text-sm">
              카카오톡을 열지 못했어요. 다시 시도해 주세요.
            </p>
          ) : (
            attempt?.count === visible && (
              <div className="mt-3 text-center text-sm text-gray-07" role="status">
                전송 후에도 잠겨 있다면
                <button
                  type="button"
                  className="ml-1 underline"
                  disabled={chat.isFetching}
                  onClick={() => {
                    chatStep("friend_chat_recheck", visible + 1);
                    void chat.refetch();
                  }}
                >
                  {chat.isFetching ? "확인 중…" : "공유 결과 다시 확인"}
                </button>
              </div>
            )
          )}
        </>
      )}
    </section>
  );
}
