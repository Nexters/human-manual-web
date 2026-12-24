import type { RelationshipKind } from "@/lib/relationshipKind";
import { DISCOUNT_PERCENT, LIST_PRICE, SALE_PRICE } from "@/constants/price";
import type { CompatibilityDetailOutput } from "@/types/compatibility";
import Typography from "@/components/shared/Typography";
import SampleReportLink from "@/components/relationshipReport/SampleReportLink";

type RelationshipGuidePurchaseCardProps = {
  mineNickname: string;
  friendNickname: string;
  weakestDetail?: CompatibilityDetailOutput;
  relationshipKind?: RelationshipKind;
  hasPurchased?: boolean;
  mineIsLegacy?: boolean;
  friendIsLegacy?: boolean;
  onPurchase: () => void;
  onRetestMine: () => void;
  onRequestFriendRetest: () => void;
};

const lockedTopics = [
  {
    title: "왜 같은 상황을 서로 다르게 받아들일까요?",
    description: "같은 말이 서로 다르게 들리는 이유",
  },
  {
    title: "서운함이 쌓일 때 어디서 멈춰야 할까요?",
    description: "두 사람만의 갈등 루프와 멈춤 지점",
  },
  {
    title: "서로에게 어떤 말과 행동이 가장 잘 닿을까요?",
    description: "각자에게 해주면 좋은 구체적인 방법",
  },
] as const;

// 네 축 중 점수가 가장 낮은 축, 즉 두 사람이 실제로 가장 많이 엇갈리는 지점의 장면을 보여준다.
// 누가 어느 쪽인지는 응답에서 알 수 없어 말풍선에 이름은 붙이지 않는다.
type Scene = { ask: string; reply?: string; silence?: string };

/** 유료 설명서가 연인용과 친구용으로 나뉘므로, 장면도 같은 축에서 관계별로 고른다. */
const SCENE_BY_KIND: Record<RelationshipKind, Record<CompatibilityDetailOutput["key"], Scene>> = {
  romantic: {
    distance: { ask: "이번 주도 못 보는 거야?", reply: "나도 혼자 충전할 시간이 필요해" },
    conflict: { ask: "우리 지금 얘기 좀 하자", silence: "5시간째 답장 없음" },
    care: { ask: "보고 싶다는 말 한 번을 안 하네", reply: "꼭 말로 해야 알아?" },
    pace: {
      ask: "오늘도 집데이트야? 새로운 데 가보자",
      reply: "나가면 피곤하잖아, 그냥 집에서 쉬자",
    },
  },
  // 연인 장면에는 '못 보다', '보고 싶다', '집데이트'처럼 연인만 쓰는 말이 들어 있다.
  // 친구 쪽도 친구만 쓰는 말을 하나씩 박아야 자기 얘기로 읽힌다.
  friend: {
    distance: { ask: "왜 이렇게 카톡을 안보냐!", reply: "난 원래 연락 잘 안 하는 편이야" },
    conflict: { ask: "아까 애들 앞에서 그렇게 말하는 건 아니지", silence: "하루째 안읽씹" },
    care: { ask: "나 힘들다고 했을 때 말 한마디가 없더라", reply: "기프티콘 보냈잖아" },
    pace: { ask: "다 같이 보는 자리엔 꼭 빠지더라", reply: "사람 많은 데 불편한 거 알잖아" },
  },
};

const includedContents = [
  {
    title: "반복되는 갈등과 오해의 흐름",
    description: "누가 잘못했는지가 아니라 둘 사이에서 커지는 과정을 분석해요.",
  },
  {
    title: "서로에게 바로 해주면 좋은 행동",
    description: "각자에게 필요한 말과 타이밍을 구체적으로 제안해요.",
  },
  {
    title: "둘만의 관계 규칙 3~5개",
    description: "다음에 같은 장면이 왔을 때 써볼 약속을 만들어요.",
  },
] as const;

function LockedTopic({ title, description }: (typeof lockedTopics)[number]) {
  return (
    <li className="flex items-center gap-3 px-4 py-3.5">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#fff0f8] text-[13px]"
      >
        🔒
      </span>
      <div className="min-w-0">
        <Typography variant="me3" className="text-gray-08 font-semibold break-keep">
          {title}
        </Typography>
        <Typography variant="me4" className="text-gray-05 mt-1">
          {description}
        </Typography>
      </div>
    </li>
  );
}

function IncludedContent({ title, description }: (typeof includedContents)[number]) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className="bg-sub-4 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white"
      >
        ✓
      </span>
      <div className="min-w-0">
        <Typography variant="sb4" className="text-gray-09 break-keep">
          {title}
        </Typography>
        <Typography variant="me3" className="mt-0.5 text-gray-05 break-keep">
          {description}
        </Typography>
      </div>
    </li>
  );
}

export default function RelationshipGuidePurchaseCard({
  mineNickname,
  friendNickname,
  weakestDetail,
  relationshipKind = "romantic",
  hasPurchased = false,
  mineIsLegacy = false,
  friendIsLegacy = false,
  onPurchase,
  onRetestMine,
  onRequestFriendRetest,
}: RelationshipGuidePurchaseCardProps) {
  if (hasPurchased) {
    return (
      <section className="border-point rounded-[24px] border bg-gradient-to-b from-white to-[#fff9fc] px-5 py-7 text-center">
        <div className="bg-sub-5 text-sub-4 inline-flex max-w-full rounded-full px-3 py-2 text-[12px] leading-none font-semibold tracking-[-0.48px]">
          <span className="truncate">
            ✦ {mineNickname}님과 {friendNickname}님의 관계 사용법
          </span>
        </div>

        <Typography variant="h1" className="mt-5 text-gray-09 break-keep">
          결제한 맞춤 관계 설명서가 있어요
        </Typography>
        <Typography variant="me3" className="mt-2 text-gray-06 break-keep">
          두 사람만의 관계 흐름과 더 편해지는 방법을 다시 확인해보세요.
        </Typography>

        <button
          type="button"
          onClick={onPurchase}
          className="bg-sub-4 mt-6 flex h-[58px] w-full items-center justify-center rounded-[14px] text-white shadow-[0_10px_22px_rgba(255,58,180,0.18)] transition-opacity hover:opacity-90 active:opacity-80"
        >
          <Typography variant="h2" as="span">
            맞춤 관계 설명서 바로 보기
          </Typography>
        </button>
      </section>
    );
  }

  if (mineIsLegacy || friendIsLegacy) {
    const bothNeedRetest = mineIsLegacy && friendIsLegacy;
    const versionNoticeTitle = bothNeedRetest
      ? "두 사람의 테스트가 업데이트 이전 버전이에요"
      : mineIsLegacy
        ? `${mineNickname}님의 테스트가 업데이트 이전 버전이에요`
        : `${friendNickname}님의 테스트가 업데이트 이전 버전이에요`;
    const nextStep = bothNeedRetest
      ? `먼저 ${mineNickname}님이 3분 테스트를 완료한 뒤 ${friendNickname}님에게 요청할 수 있어요.`
      : mineIsLegacy
        ? `${friendNickname}님은 다시 하지 않아도 돼요. ${mineNickname}님만 3분 테스트를 하면 바로 이어서 볼 수 있어요.`
        : `${mineNickname}님은 다시 하지 않아도 돼요. ${friendNickname}님만 3분 테스트를 하면 바로 이어서 볼 수 있어요.`;
    const actionLabel = mineIsLegacy
      ? bothNeedRetest
        ? "내 3분 테스트 먼저 하기"
        : "내 3분 테스트 다시 하기"
      : `${friendNickname}님에게 3분 테스트 부탁하기`;
    const onAction = mineIsLegacy ? onRetestMine : onRequestFriendRetest;

    return (
      <section className="border-point overflow-hidden rounded-[24px] border bg-gradient-to-b from-white to-[#fff9fc] px-5 py-7">
        <div className="bg-sub-5 text-sub-4 inline-flex max-w-full rounded-full px-3 py-2 text-[12px] leading-none font-semibold tracking-[-0.48px]">
          <span className="truncate">
            ✦ {mineNickname}님과 {friendNickname}님의 관계 사용법
          </span>
        </div>

        <Typography variant="h1" className="mt-5 text-gray-09 break-keep">
          지금 점검 안 하면
          <br />
          <span className="text-sub-4">그 삐걱임, 내년에도 그대로예요</span>
        </Typography>

        <Typography variant="me3" className="mt-3 text-gray-07 break-keep">
          {mineNickname}님과 {friendNickname}님이 함께 있을 때만 보이는 관계의 흐름이 있어요.
          반복되는 서운함부터 서로에게 잘 닿는 말과 행동까지 두 사람의 답변으로 자세히 풀어드려요.
        </Typography>

        <ul className="mt-6 flex flex-col gap-2">
          {lockedTopics.map((topic) => (
            <LockedTopic key={topic.title} {...topic} />
          ))}
        </ul>

        <div className="mt-6 rounded-[18px] border border-[#f1e5ec] bg-white px-4 py-5">
          <Typography variant="h2" className="text-gray-09 break-keep">
            {versionNoticeTitle}
          </Typography>
          <Typography variant="me3" className="mt-2 text-gray-06 break-keep">
            무료 케미는 요약 결과로 볼 수 있지만, 맞춤 설명서는 최신 테스트의 상세 답변을 함께
            분석해 만들어요.
          </Typography>

          <div className="mt-4 flex flex-col gap-2 rounded-[14px] bg-[#fff7fb] px-3.5 py-3">
            <div className="flex items-start gap-2">
              <span aria-hidden="true" className="text-sub-4 mt-px text-[14px] font-bold">
                ✓
              </span>
              <Typography variant="me4" className="text-gray-07 break-keep">
                지금 본 무료 케미는 그대로 유지돼요.
              </Typography>
            </div>
            <div className="flex items-start gap-2">
              <span aria-hidden="true" className="text-sub-4 mt-px text-[14px] font-bold">
                →
              </span>
              <Typography variant="me4" className="text-gray-07 break-keep">
                {nextStep}
              </Typography>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onAction}
          className="bg-sub-4 mt-5 flex h-[58px] w-full items-center justify-center rounded-[14px] px-3 text-white shadow-[0_10px_22px_rgba(255,58,180,0.18)] transition-opacity hover:opacity-90 active:opacity-80"
        >
          <Typography variant="h2" as="span" className="break-keep">
            {actionLabel}
          </Typography>
        </button>

        <Typography variant="me4" className="mt-3 text-center text-gray-04 break-keep">
          새 결과가 생기면 이 케미에서 바로 설명서를 만들 수 있어요
        </Typography>
      </section>
    );
  }

  return (
    <section className="border-point overflow-hidden rounded-[24px] border bg-gradient-to-b from-white to-[#fff9fc] px-5 py-7">
      <Typography variant="h1" className="text-gray-09 break-keep">
        지금 점검 안 하면
        <br />
        <span className="text-sub-4">그 삐걱임, 내년에도 그대로예요</span>
      </Typography>

      {weakestDetail && (
        <>
          <Typography variant="me3" className="text-gray-07 mt-5 break-keep">
            {mineNickname}님 {friendNickname}님의 관계에서 이런 상황이 종종 있지 않았나요?
          </Typography>

          <div className="mt-3 flex flex-col gap-2.5">
            <div className="flex justify-start">
              <div className="border-gray-02 max-w-[82%] rounded-[18px] border bg-white px-4 py-3 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                <Typography variant="me3" className="text-gray-08 break-keep">
                  {SCENE_BY_KIND[relationshipKind][weakestDetail.key].ask}
                </Typography>
              </div>
            </div>

            {SCENE_BY_KIND[relationshipKind][weakestDetail.key].reply && (
              <div className="flex justify-end">
                <div className="bg-sub-4/12 max-w-[82%] rounded-[18px] px-4 py-3">
                  <Typography variant="me3" className="text-gray-08 break-keep">
                    {SCENE_BY_KIND[relationshipKind][weakestDetail.key].reply}
                  </Typography>
                </div>
              </div>
            )}

            {/* 답이 없는 게 장면의 핵심이라, 답장이 올 자리를 빈 채로 남겨둔다. */}
            {SCENE_BY_KIND[relationshipKind][weakestDetail.key].silence && (
              <div className="flex justify-end">
                <div className="border-gray-04 max-w-[82%] rounded-[18px] border border-dashed px-4 py-3">
                  <Typography variant="me3" className="text-gray-05 break-keep">
                    {SCENE_BY_KIND[relationshipKind][weakestDetail.key].silence}
                  </Typography>
                </div>
              </div>
            )}
          </div>

          {/* 세 번째 항목은 아래 체크 목록과 겹쳐서 뺀다. */}
          <ul className="mt-5 divide-y divide-[#f6edf2] overflow-hidden rounded-2xl border border-[#f1e5ec] bg-white/70">
            {lockedTopics.slice(0, 2).map((topic) => (
              <LockedTopic key={topic.title} {...topic} />
            ))}
          </ul>

          <Typography variant="me3" className="text-gray-09 mt-5 font-bold break-keep">
            맞춤 관계 설명서를 열면 이런 상황이 왜 반복되는지, 다음엔 어떻게 하면 좋을지 알려드려요.
          </Typography>
        </>
      )}

      <ul className="mt-5 flex flex-col gap-4">
        {includedContents.map((content) => (
          <IncludedContent key={content.title} {...content} />
        ))}
      </ul>

      <div className="border-gray-02 mt-7 border-t pt-5">
        {/* 이름을 한 줄로 빼서, 배지와 가격이 좌우로 또렷하게 마주 보게 한다. */}
        <Typography variant="me3" className="text-gray-06 break-keep">
          {mineNickname}님과 {friendNickname}님의 관계 설명서
        </Typography>

        <div className="mt-3 flex items-end justify-between gap-3">
          <span className="bg-sub-4 shrink-0 rounded-full px-3 py-1.5 text-[13px] leading-none font-bold text-white">
            🎉 오픈 특가 {DISCOUNT_PERCENT}% 할인
          </span>
          <div className="shrink-0 text-right">
            <span className="text-gray-05 block text-[15px] leading-none font-medium line-through">
              {LIST_PRICE.toLocaleString()}원
            </span>
            <span className="text-gray-09 mt-1.5 block text-[38px] leading-none font-bold tracking-[-1.5px]">
              {SALE_PRICE.toLocaleString()}원
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onPurchase}
          className="bg-sub-4 mt-5 flex h-[58px] w-full items-center justify-center rounded-[14px] text-white shadow-[0_10px_22px_rgba(255,58,180,0.18)] transition-opacity hover:opacity-90 active:opacity-80"
        >
          <Typography variant="h2" as="span">
            맞춤 관계 설명서 열기
          </Typography>
        </button>

        <SampleReportLink />

        <div className="mt-3 text-center text-gray-05">
          <Typography variant="me4" className="break-keep">
            🔒 기본은 나만 보기 · 원하는 부분만 골라 공유할 수 있어요
          </Typography>
        </div>
      </div>
    </section>
  );
}
