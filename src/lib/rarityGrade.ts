// PRD의 "등급: 레어 (전체의 7.3%만 보유)" 형식에서 등급 부분을 쓴다.
// 레어/초레어처럼 같은 어근을 변주하면 네 단계가 서로 구분되지 않아서, 네 단어가 어근을
// 하나도 공유하지 않게 잡았다. 흔한 쪽도 깎아내리는 말 대신 많이 쓰인다는 뜻의 말을 쓴다.
// 서버가 주는 비율은 MBTI 인구 분포라 1.5~13.5%에 걸쳐 있고, 이 구간으로 나누면
// 16유형이 4/4/5/3으로 갈려 한쪽에 쏠리지 않는다. 구간이라 나중에 비율 산출 방식이
// 바뀌어도 등급은 거의 그대로 유지된다.
export interface RarityGrade {
  /** 이 등급의 상한(미만). 마지막 등급은 Infinity. */
  limit: number;
  label: string;
  /**
   * 게임 아이템 등급처럼 보석 색으로 단계를 구분한다. 보라 → 파랑 → 초록 → 회색은
   * 게임에서 흔한 순서라 설명 없이도 어느 쪽이 위인지 읽힌다. 등급 이름은 색을 입히지
   * 않는다 — 보석이 이미 구분을 맡고 있어서 글자까지 물들이면 목록이 시끄러워진다.
   */
  gem: { base: string; light: string };
}

export const RARITY_GRADES: RarityGrade[] = [
  { limit: 3, label: "초레어템", gem: { base: "#6D28D9", light: "#C4B5FD" } },
  { limit: 5, label: "한정판", gem: { base: "#1D4ED8", light: "#93C5FD" } },
  { limit: 9, label: "인기템", gem: { base: "#15803D", light: "#86EFAC" } },
  { limit: Infinity, label: "국민 장난감", gem: { base: "#6B7684", light: "#D1D6DB" } },
];

/**
 * "희귀도 3.2%" 같은 문구에서 등급을 찾는다.
 * 숫자를 읽지 못하면 null을 돌려주므로, 호출하는 쪽에서 등급 줄을 빼면 된다.
 */
export function findRarityGrade(rarity: string): RarityGrade | null {
  const percent = Number(rarity.match(/[\d.]+/)?.[0]);
  if (!Number.isFinite(percent)) return null;
  return RARITY_GRADES.find((grade) => percent < grade.limit) ?? null;
}

/**
 * 등급 안내에 쓸 구간 문구. 임계값에서 직접 만들어야 기준을 바꿨을 때 설명이 어긋나지 않는다.
 */
export function gradeRangeText(index: number): string {
  const lower = index === 0 ? null : RARITY_GRADES[index - 1].limit;
  const upper = RARITY_GRADES[index].limit;

  if (lower === null) return `${upper}% 미만`;
  if (!Number.isFinite(upper)) return `${lower}% 이상`;
  return `${lower}~${upper}%`;
}
