import SectionTitle from "@/components/result/SectionTitle";
import TraitSlider from "./TraitSlider";
import TraitTypeCard from "./TraitTypeCard";
import { TRAIT_AXES } from "@/constants/traitAxes";
import type { UnboxingKitOutput } from "@/types/assessment";

interface UnboxingKitProps {
  unboxingKit: UnboxingKitOutput;
}

// ------- UnboxingKit UI ------
export default function UnboxingKit({ unboxingKit }: UnboxingKitProps) {
  const { axis_scores, packaging, opening_tool } = unboxingKit;

  const traits = [
    {
      title: packaging.name,
      description: packaging.reason,
      image: packaging.image_url,
    },
    {
      title: opening_tool.name,
      description: opening_tool.reason,
      image: opening_tool.image_url,
    },
  ];

  return (
    <>
      {/* ----- 언박싱 키트 섹션 ----- */}
      <div className="flex flex-col gap-6 px-5 py-8 mt-[30px]">
        <SectionTitle title="언박싱 키트" subtitle="내 포장 상자와, 그걸 여는 도구에요" />

        {/* ----- 성향 타입 카드 ----- */}
        <div className="flex flex-col gap-4">
          {traits.map((trait) => (
            <TraitTypeCard
              key={trait.title}
              title={trait.title}
              description={trait.description}
              image={trait.image}
            />
          ))}
        </div>
      </div>

      {/* ----- 성향 분석 섹션 ----- */}
      <div className="flex flex-col gap-6 px-5 py-8">
        <SectionTitle title="성향 분석" subtitle="나는 이런 사람이에요" />

        {/* ----- 성향 슬라이더 -----
            라벨은 제품 사양 카드와 같아야 해서 TRAIT_AXES 한 곳에서 읽는다. */}
        <div className="flex flex-col gap-6">
          {TRAIT_AXES.map((axis) => (
            <TraitSlider
              key={axis.key}
              leftLabel={axis.leftLabel}
              rightLabel={axis.rightLabel}
              value={axis_scores[axis.key]}
              leftDescription={axis.leftDescription}
              rightDescription={axis.rightDescription}
            />
          ))}
        </div>
      </div>
    </>
  );
}
