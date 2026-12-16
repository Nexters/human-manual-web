import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Typography from "@/components/shared/Typography";
import QuestionCtaButton from "@/components/question/QuestionCtaButton";
import { cn } from "@/lib/cn";
import type { GenderSelection } from "@/lib/paymentFlow";
import type { RelationshipKind } from "@/lib/relationshipKind";

const RELATIONSHIPS: { value: RelationshipKind; label: string }[] = [
  { value: "romantic", label: "썸·연인" },
  { value: "friend", label: "친구" },
];

const CONCERN_MAX = 300;

const GENDERS = ["여자", "남자"] as const;
type Gender = (typeof GENDERS)[number];

const isGender = (value: string | undefined): value is Gender =>
  GENDERS.some((gender) => gender === value);

const GENDER_STYLE: Record<Gender, { button: string; toy: string }> = {
  여자: { button: "border-sub-4 bg-[#fff3f8] text-sub-4", toy: "bg-[#fff3f8]" },
  남자: { button: "border-main bg-[#f2f6ff] text-main", toy: "bg-[#f2f6ff]" },
};

type Person = { nickname: string; noun: string; image_url: string; gender: Gender | null };

type GenderSheetProps = {
  mine: Person;
  friend: Person;
  initial: GenderSelection | null;
  onClose: () => void;
  onConfirm: (selection: GenderSelection) => void;
};

// 설명서 소개를 본 뒤 결제 직전에 두 사람의 성별을 받는 바텀시트.
// 가격과 내용을 먼저 보여주고, 사기로 마음먹은 다음에 입력을 받는다.
export default function GenderSheet({
  mine,
  friend,
  initial,
  onClose,
  onConfirm,
}: GenderSheetProps) {
  // 테스트에서 이미 고른 성별이 있으면 그 값으로 켜두되, 여기서 바꿀 수 있다.
  const [mineGender, setMineGender] = useState<Gender | null>(() =>
    isGender(initial?.mineGender) ? initial.mineGender : mine.gender,
  );
  const [partnerGender, setPartnerGender] = useState<Gender | null>(() =>
    isGender(initial?.partnerGender) ? initial.partnerGender : friend.gender,
  );
  const [relationshipKind, setRelationshipKind] = useState<RelationshipKind | null>(
    () => initial?.relationshipKind ?? null,
  );
  const [concern, setConcern] = useState(() => initial?.concern ?? "");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const modalRoot = document.getElementById("modal-root");
  if (!modalRoot) return null;

  const people = [
    { person: mine, isMine: true, value: mineGender, onChange: setMineGender },
    { person: friend, isMine: false, value: partnerGender, onChange: setPartnerGender },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center">
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 bg-black/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gender-sheet-title"
        className="relative w-full max-w-[480px] rounded-t-[24px] bg-white px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)]"
      >
        <span aria-hidden="true" className="bg-gray-02 mx-auto block h-1 w-10 rounded-full" />
        <Typography
          id="gender-sheet-title"
          variant="h2"
          as="h2"
          className="text-gray-09 mt-5 break-keep"
        >
          두 분에 대해 알려주세요
        </Typography>
        <Typography variant="me3" className="text-gray-06 mt-1.5 break-keep">
          알려주신 만큼 두 분에게 맞는 설명서를 만들어요.
        </Typography>

        <div className="mt-5 flex flex-col gap-2.5">
          {people.map(({ person, isMine, value, onChange }) => (
            <section
              key={isMine ? "mine" : "friend"}
              aria-label={`${person.nickname}님의 성별`}
              className="border-gray-02 grid grid-cols-[52px_1fr] items-center gap-3 rounded-[18px] border px-3.5 py-3"
            >
              <span
                className={cn(
                  "grid size-[52px] place-items-center rounded-full transition-colors",
                  value ? GENDER_STYLE[value].toy : "bg-[#f7f8fa]",
                )}
              >
                <img src={person.image_url} alt="" className="size-[44px] object-contain" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Typography
                    variant="sb4"
                    as="h3"
                    className="text-gray-09 truncate font-extrabold"
                  >
                    {person.nickname}님
                  </Typography>
                  {isMine && (
                    <span className="text-gray-05 shrink-0 rounded-full bg-[#f5f6f8] px-[7px] py-0.5 text-[10px] font-extrabold">
                      나
                    </span>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-[7px]">
                  {GENDERS.map((gender) => (
                    <button
                      key={gender}
                      type="button"
                      aria-pressed={value === gender}
                      onClick={() => onChange(gender)}
                      className={cn(
                        "h-10 cursor-pointer rounded-[11px] border text-[14px] font-extrabold transition-colors",
                        value === gender
                          ? GENDER_STYLE[gender].button
                          : "border-gray-02 text-gray-05 bg-white",
                      )}
                    >
                      {gender}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>

        <p className="mx-1 mt-[11px] text-[11px] leading-[1.45] tracking-[-0.25px] text-[#9aa3ad]">
          각자 따로 선택할 수 있어요. 같은 성별 조합도 가능해요.
        </p>

        <section aria-label="두 사람의 관계" className="mt-5">
          <Typography variant="sb4" as="h3" className="text-gray-09 font-extrabold">
            두 분은 어떤 사이인가요?
          </Typography>
          <div className="mt-2.5 grid grid-cols-2 gap-[7px]">
            {RELATIONSHIPS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={relationshipKind === value}
                onClick={() => setRelationshipKind(value)}
                className={cn(
                  "h-11 cursor-pointer rounded-[11px] border text-[14px] font-extrabold transition-colors",
                  relationshipKind === value
                    ? "border-sub-4 bg-[#fff3f8] text-sub-4"
                    : "border-gray-02 text-gray-05 bg-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section aria-label="고민되는 부분" className="mt-5">
          <div className="flex items-baseline gap-1.5">
            <Typography variant="sb4" as="h3" className="text-gray-09 font-extrabold">
              요즘 고민되는 부분이 있나요?
            </Typography>
            <Typography variant="me4" className="text-gray-05">
              선택
            </Typography>
          </div>
          <textarea
            value={concern}
            onChange={(e) => setConcern(e.target.value.slice(0, CONCERN_MAX))}
            maxLength={CONCERN_MAX}
            rows={3}
            placeholder="예) 서운한 걸 말 못 하고 넘어가요"
            className="border-gray-02 text-gray-09 placeholder:text-gray-04 focus:border-sub-4 mt-2.5 w-full resize-none rounded-[11px] border px-3.5 py-3 text-[14px] leading-[1.5] outline-none"
          />
          <p className="mx-1 mt-[7px] text-right text-[11px] tracking-[-0.25px] text-[#9aa3ad]">
            {concern.length} / {CONCERN_MAX}
          </p>
        </section>

        <div className="mt-5">
          <QuestionCtaButton
            type="button"
            tone="point"
            disabled={!mineGender || !partnerGender || !relationshipKind}
            onClick={() => {
              if (!mineGender || !partnerGender || !relationshipKind) return;
              onConfirm({ mineGender, partnerGender, relationshipKind, concern: concern.trim() });
            }}
          >
            다음
          </QuestionCtaButton>
        </div>
      </div>
    </div>,
    modalRoot,
  );
}
