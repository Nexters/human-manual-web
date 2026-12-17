import type { CSSProperties, ReactNode } from "react";
import ChemiScoreBadge from "@/components/compatibility/ChemiScoreBadge";
import type { CompatibilityRankingItemOutput as Friend } from "@/types/compatibility";
import { titles, zone } from "./tiers";
import styles from "./Gacha.module.css";

const stamps = ["한정판", "품질보증", "조립필요", "취급주의"];

type Props = {
  prize: Pick<Friend, "score" | "noun" | "image_url">;
  name: string;
  rankings?: Friend[];
  friendCode: string;
  received?: boolean;
  opened: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
};

export default function CapsuleReveal({
  prize,
  name,
  rankings,
  friendCode,
  received,
  opened,
  onOpen,
  onClose,
  children,
}: Props) {
  const tier = zone(prize.score);
  const rank = rankings?.find((f) => f.result_code === friendCode)?.rank;
  const champion = opened && rank === 1 && rankings && rankings.length > 1;
  return (
    <div
      className={[
        styles["bin" + tier],
        opened ? styles.opened : styles.sealed,
        champion && styles.champion,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <button className={styles.close} aria-label="닫기" type="button" onClick={onClose}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M4 4l12 12M4 16L16 4"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
          />
        </svg>
      </button>
      <div className={styles.stage}>
        <div className={styles.reveal}>
          {opened &&
            Array.from({ length: 12 }, (_, k) => (
              <i
                aria-hidden="true"
                key={k}
                style={
                  {
                    "--angle": 15 + k * 30 + "deg",
                    "--wait": (k % 4) * 65 + "ms",
                    "--tilt": (k % 2 ? 1 : -1) * (18 + k * 3) + "deg",
                  } as CSSProperties
                }
              />
            ))}
          {champion && (
            <div className={styles.celebration} aria-hidden="true">
              {Array.from({ length: 20 }, (_, i) => (
                <span
                  key={i}
                  style={
                    {
                      "--angle": i * 18 + "deg",
                      "--wait": (i % 4) * 65 + "ms",
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          )}
          <div className={styles.shell}>
            {champion && <span className={styles.crown} role="img" aria-label="케미 1위 왕관" />}
            <div className={styles.bowl} />
            <img alt={prize.noun} src={prize.image_url} />
            <div className={styles.front} />
            <div className={styles.lid} />
          </div>
        </div>
      </div>
      {!opened ? (
        <button type="button" className={styles.tap} onClick={onOpen}>
          {received && <strong className={styles.sender}>{name}님이 나를 뽑았어요!</strong>}
          <span>
            {received ? "캡슐을 톡 눌러 미션을 확인해보세요" : "캡슐을 톡 눌러 열어보세요"}
          </span>
        </button>
      ) : (
        <div className={styles.ticket} aria-live="polite">
          <div className={styles.summary}>
            <div>
              <h3>{name}님과의 케미</h3>
              <div className={styles.headline}>
                <span className={styles.label}>{titles[tier]}</span>
                <span className={styles.stamp}>{stamps[tier]}</span>
              </div>
              {rank && rankings && (
                <p className={styles.rankLine}>
                  {received ? name + "님의 친구" : "전체"} {rankings.length}명 중{" "}
                  <strong>
                    {rankings.filter((f) => f.rank === rank).length > 1 ? "공동 " : ""}
                    {rank}위
                  </strong>
                </p>
              )}
            </div>
            <ChemiScoreBadge score={prize.score} className="size-[88px] shadow-none" />
          </div>
          {children}
        </div>
      )}
    </div>
  );
}
