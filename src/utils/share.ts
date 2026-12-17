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
export async function share(data: ShareData) {
  if (canUseSystemShare()) {
    try {
      await navigator.share(data);
    } catch {
      // 사용자가 공유를 취소한 경우 등은 무시한다.
    }
    return;
  }

  await navigator.clipboard.writeText(data.url ?? data.text);
}
