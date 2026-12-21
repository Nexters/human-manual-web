import { trackEvent, type GaEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";

type ShareContext = Pick<
  GaEvent,
  "label" | "mapOwner" | "gachaOwner" | "missionId" | "messageVariant"
>;

export async function copyForShare(
  text: string,
  context: ShareContext,
  method: "copy_text" | "copy_link",
) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    trackEvent({ ...GA_EVENTS.SHARE.COPY_FAIL, ...context, shareMethod: method });
    throw error;
  }
  trackEvent({ ...GA_EVENTS.SHARE.COPY_SUCCESS, ...context, shareMethod: method });
}

export type ShareData = {
  /**
   * 채팅 앱은 title 을 메시지 맨 앞에 그대로 이어붙인다.
   * 문구가 그 자체로 완결된 경우엔 넘기지 않는다.
   */
  title?: string;
  text: string;
  /**
   * 문구(text)에 링크가 이미 들어있으면 넘기지 않는다.
   * 시스템 공유 시트가 text 와 url 을 어떻게 합칠지는 받는 앱이 정하는데,
   * 카카오톡은 url 을 앞에 놓고 구분자도 넣지 않아 문구 첫 글자가 URL 에 눌러붙는다.
   */
  url?: string;
};

/** Web Share API(시스템 공유 시트) 사용 가능 여부. */
export function canUseSystemShare() {
  return typeof navigator.share === "function";
}

/**
 * Web Share API를 지원하면 시스템 공유 시트를 띄우고,
 * 지원하지 않으면 URL을 클립보드로 복사한다.
 */
export async function share(data: ShareData, context: ShareContext) {
  if (canUseSystemShare()) {
    try {
      await navigator.share(data);
    } catch (error) {
      const event =
        error instanceof Error && error.name === "AbortError"
          ? GA_EVENTS.SHARE.SYSTEM_CANCEL
          : GA_EVENTS.SHARE.SYSTEM_FAIL;
      trackEvent({ ...event, ...context, shareMethod: "system" });
      return;
    }
    // 공유 시트 처리 완료이며 실제 메시지 전달 여부는 알 수 없다.
    trackEvent({ ...GA_EVENTS.SHARE.SYSTEM_COMPLETE, ...context, shareMethod: "system" });
    return;
  }

  await copyForShare(data.url ?? data.text, context, data.url ? "copy_link" : "copy_text");
}
