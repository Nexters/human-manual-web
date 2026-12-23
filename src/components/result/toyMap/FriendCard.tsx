import ChemiScoreBadge from "@/components/compatibility/ChemiScoreBadge";
import Button from "@/components/shared/Button";
import Typography from "@/components/shared/Typography";
import type { CompatibilityRankingItemOutput } from "@/types/compatibility";
import type { AREAS } from "./areas";
import s from "./friendCard.module.css";

interface Props {
  owner: string;
  ownerImage: string;
  name: string;
  friend: CompatibilityRankingItemOutput;
  area: (typeof AREAS)[keyof typeof AREAS];
  onClose: () => void;
  onDetail: () => void;
}

export default function FriendCard({
  owner,
  ownerImage,
  name,
  friend,
  area,
  onClose,
  onDetail,
}: Props) {
  const words = friend.headline?.trim().split(/\s+/) ?? [];
  const noun = words.pop();
  return (
    <div className="text-gray-09 relative w-full text-center break-keep">
      <button
        type="button"
        onClick={onClose}
        aria-label="닫기"
        className="text-gray-07 absolute top-1 right-1 z-10 grid size-11 place-items-center rounded-full"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
      <div className={s.stage} style={{ backgroundColor: area.background }}>
        <div className={s.pair}>
          <div className={s.toy}>
            <img src={ownerImage} alt="" />
          </div>
          <ChemiScoreBadge
            score={friend.score}
            className="z-10 -mx-[4cqw] size-[25cqw] shadow-none"
          />
          <div className={s.toy}>
            <img src={friend.image_url} alt="" />
          </div>
        </div>
      </div>
      <div className="px-5 pb-5">
        {noun && (
          <div className="mb-5 border-b border-gray-02 pb-5">
            <Typography variant="h1" as="h2" className="text-balance">
              <span className="text-sub-4">{words.join(" ")}</span> {noun}
            </Typography>
            {friend.preview && (
              <Typography
                variant="me2"
                className="text-gray-07 mt-1 text-balance whitespace-pre-line"
              >
                {friend.preview.replace(". ", ".\n")}
              </Typography>
            )}
          </div>
        )}
        <Typography
          variant="sb4"
          as="h2"
          id="map-friend-title"
          className="text-balance [overflow-wrap:anywhere]"
        >
          {name}님은 {owner}의 <b style={{ color: area.ink }}>{area.name}</b>
        </Typography>
        <Typography variant="me3" className="text-gray-06 mt-0.5 text-balance">
          {area.description}
        </Typography>
        <Button type="button" className="mt-6 h-[54px] w-full rounded-[10px]" onClick={onDetail}>
          둘의 케미 자세히 보기
        </Button>
      </div>
    </div>
  );
}
