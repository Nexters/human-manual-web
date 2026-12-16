export type RelationshipKind = "romantic" | "friend";

/**
 * 연인인지 친구인지는 테스트 어디에서도 묻지 않는다. 결제 직전에 직접 고르게 하되,
 * 그 전까지 카드는 성별만 보고 짐작한다. 다르면 연인, 같으면 친구.
 * 동성 커플이나 이성 친구는 빗나가지만, 아무 말도 못 거는 것보다는 낫다.
 * 성별을 묻기 전에 만들어진 결과는 알 길이 없어 연인 쪽으로 둔다.
 */
export function guessRelationshipKind(
  mineGender: string | null,
  friendGender: string | null,
): RelationshipKind {
  if (!mineGender || !friendGender) return "romantic";
  return mineGender === friendGender ? "friend" : "romantic";
}
