export const titles = ["환상의 조합", "찰떡궁합", "설명서 필독", "환장의 조합"];
export const zone = (score: number) => (score >= 88 ? 0 : score >= 76 ? 1 : score >= 64 ? 2 : 3);
