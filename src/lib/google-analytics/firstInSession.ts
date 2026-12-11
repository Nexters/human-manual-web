const PREFIX = "pakit-tracked:";
const seen = new Set<string>();

/**
 * 이 탭에서 처음이면 true. 뒤로가기·새로고침·로그인 왕복으로 같은 화면이 다시 열려도
 * 조회나 구매를 한 번만 세는 데 쓴다.
 */
export function firstInSession(key: string): boolean {
  if (seen.has(key)) return false;
  seen.add(key);
  try {
    if (sessionStorage.getItem(PREFIX + key)) return false;
    sessionStorage.setItem(PREFIX + key, "1");
  } catch {
    /* 저장소가 막힌 환경에서는 새로고침 전까지만 중복을 막는다. */
  }
  return true;
}
