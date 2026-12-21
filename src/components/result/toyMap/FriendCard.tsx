import { useState } from "react";
import logo from "@/assets/img/logo.png";
import type { CompatibilityRankingItemOutput } from "@/types/compatibility";
import { missions } from "../chemiGacha/missions";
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
  const [back, setBack] = useState(false);
  const [index, setIndex] = useState(() => Math.floor(Math.random() * missions.length));
  return (
    <div className={s.card}>
      <div className={s.paper} style={{ backgroundColor: area.background, color: area.ink }}>
        <img className={s.brand} src={logo} alt="Pakit" />
        <button type="button" onClick={onClose} aria-label="닫기" className={s.close}>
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
        {back ? (
          <div className={s.question}>
            <p aria-live="polite">{missions[index].question}</p>
            <button type="button" onClick={() => setIndex((index + 1) % missions.length)}>
              다른 질문 뽑기
            </button>
          </div>
        ) : (
          <div className={s.toys}>
            <img src={ownerImage} alt="" />
            <img src={friend.image_url} alt="" />
            <strong className={s.stamp}>
              케미 <span>{friend.score}점</span>
            </strong>
          </div>
        )}
      </div>
      <h2 id="map-friend-title">
        {name}님은 {owner}의 <span style={{ color: area.ink }}>{area.name}</span>
      </h2>
      <p>{area.description}</p>
      <button type="button" className={s.turn} onClick={() => setBack(!back)}>
        <svg
          aria-hidden
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M7 7V4h10v3M7 15v5h10v-5M18 9c6 2 4 6-6 6S0 11 6 9m-3-1 4 1-2 4" />
        </svg>
        {back ? "앞면으로 돌아가기" : "뒤집어서 질문 보기"}
      </button>
      <button
        type="button"
        className="h-[50px] w-full rounded-[10px] bg-main text-white text-[17px] font-bold active:opacity-80"
        onClick={onDetail}
      >
        둘의 케미 자세히 보기
      </button>
    </div>
  );
}
