import type { AxisScoresOutput } from "@/types/assessment";

export interface TraitAxis {
  key: keyof AxisScoresOutput;
  /** 이 축이 무엇을 재는지 한 단어로. 우세한 쪽 이름만 적으면 무슨 질문의 답인지 안 보인다. */
  shortName: string;
  /** 축의 0점 방향 라벨 */
  leftLabel: string;
  /** 축의 100점 방향 라벨 */
  rightLabel: string;
  leftDescription: string;
  rightDescription: string;
}

/**
 * 성향 축 네 개. 성향 분석 슬라이더와 제품 사양 카드가 같은 라벨을 써야 해서 여기 모은다.
 * axis_scores 값은 항상 rightLabel(100점 방향)의 강도를 뜻한다.
 */
export const TRAIT_AXES: TraitAxis[] = [
  {
    key: "attachment",
    shortName: "거리",
    leftLabel: "독립형",
    rightLabel: "친밀형",
    leftDescription: "각자의 시간은 꼭 필요해요",
    rightDescription: "함께 있는 시간이 힘이 돼요",
  },
  {
    key: "expression",
    shortName: "말투",
    leftLabel: "신중",
    rightLabel: "돌직구",
    leftDescription: "돌려서 말하는 게 편해요",
    rightDescription: "속마음을 숨김없이 말해요",
  },
  {
    key: "routine",
    shortName: "변화",
    leftLabel: "도파민",
    rightLabel: "안정지향",
    leftDescription: "새로운 도전이 제일 재밌어요",
    rightDescription: "익숙한 게 편하고 안심돼요",
  },
  {
    key: "egen",
    shortName: "매너",
    leftLabel: "테토",
    rightLabel: "에겐",
    leftDescription: "표현은 서툴러도 마음은 진심이에요",
    rightDescription: "감정도 섬세하게 표현하는 편이에요",
  },
];

/**
 * 축 점수에서 우세한 쪽의 라벨·설명과 그 강도(50~100)를 꺼낸다.
 * 50점은 100점 쪽(rightLabel) 성향으로 분류한다.
 */
export function dominantTrait(axis: TraitAxis, value: number) {
  const isRight = value >= 50;
  return {
    isRight,
    label: isRight ? axis.rightLabel : axis.leftLabel,
    description: isRight ? axis.rightDescription : axis.leftDescription,
    percent: isRight ? value : 100 - value,
  };
}
