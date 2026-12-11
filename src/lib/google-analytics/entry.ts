// 테스트 시작과 케미 조회가 "어디서 왔는지"를 다음 화면에 넘기는 값.
// 주소에 붙이면 공유 링크에 섞여 나가므로 라우터 state 로만 전달한다.
type EntryState = { entry?: string } | null;

export const entryState = (entry: string) => ({ entry });

export const readEntry = (state: unknown): string | undefined =>
  (state as EntryState)?.entry || undefined;
