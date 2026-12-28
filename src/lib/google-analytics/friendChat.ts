import { send } from "./index";

type ChatStep =
  | "friend_chat_view"
  | "friend_chat_kakao_attempt"
  | "friend_chat_sdk_error"
  | "friend_chat_sdk_retry"
  | "friend_chat_kakao_error"
  | "friend_chat_recheck"
  | "friend_chat_unlock_view"
  | "friend_chat_kakao_success"
  | "friend_chat_complete";

export function chatStep(action: ChatStep, count: number) {
  send(action, {
    event_category: "friend_chat",
    event_label: String(count),
    share_method: "kakao",
    message_variant: "invite_feed_v1",
  });
}

// 카카오 앱 전환 중 페이지가 종료될 수 있다. 이 브라우저에서 시도한 뒤 서버가
// 새로 인정한 단계만 집계한다. 결과 코드는 로컬 키로만 쓰고 GA에는 보내지 않는다.
const memory = new Map<string, string>();
function pending(code: string, value?: string) {
  const key = "pakit:chat-pending:" + code;
  if (value !== undefined) memory.set(key, value);
  try {
    if (value === undefined) return localStorage.getItem(key);
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    return memory.get(key);
  }
}

function attempts(code: string) {
  return (pending(code) || "").split(",").filter((entry) => {
    const [time, id] = entry.split(":");
    const age = Date.now() - Number(time);
    return age >= 0 && age < 86400000 && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
  });
}

export function pendingHeaders(code: string) {
  const ids = attempts(code).map((entry) => entry.split(":")[1]);
  return ids.length ? { "X-Pakit-Share-Ids": ids.join(",") } : undefined;
}

export function rememberChatAttempt(code: string, count: number, id: string) {
  pending(code, [...attempts(code), Date.now() + ":" + id].slice(-10).join(","));
  chatStep("friend_chat_kakao_attempt", count + 1);
}

export function observeChatCredits(code: string, count: number, confirmed: string[]) {
  const saved = attempts(code);
  const remaining = saved.filter((entry) => !confirmed.includes(entry.split(":")[1]));
  const matched = saved.length - remaining.length;
  if (!matched) return;
  pending(code, count === 3 ? "" : remaining.join(","));
  for (let step = count - matched + 1; step <= count; step++) {
    chatStep("friend_chat_kakao_success", step);
    send("share", { method: "kakao", content_type: "friend_chat", share_method: "kakao" });
    if (step === 3) chatStep("friend_chat_complete", step);
  }
}
