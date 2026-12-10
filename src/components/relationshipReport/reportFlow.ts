// ------- 성별 선택 → 설명서 소개 → 주문 확인 → 카카오페이 결제 → 설명서 흐름 ------

// 케미 페이지의 결제 카드에서 출발했는지. 이미 판매 카드를 본 사람에게는 소개 화면을 짧게 보여준다.
export const FROM_CARD = "card";

const pairQuery = (mine: string, friend: string, from?: string | null) =>
  `mine=${encodeURIComponent(mine)}&friend=${encodeURIComponent(friend)}` +
  (from === FROM_CARD ? `&from=${FROM_CARD}` : "");

export const reportPaths = {
  checkout: (mine: string, friend: string) => `/compatibility/checkout?${pairQuery(mine, friend)}`,
  gender: (mine: string, friend: string, from?: string | null) =>
    `/compatibility/report/gender?${pairQuery(mine, friend, from)}`,
  sample: "/compatibility/report/sample",
  intro: (mine: string, friend: string, from?: string | null) =>
    `/compatibility/report/intro?${pairQuery(mine, friend, from)}`,
};
