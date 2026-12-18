import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCompatibilityRanking } from "@/hooks/useCompatibility";
import type { CompatibilityOutput } from "@/types/compatibility";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import CapsuleReveal from "./CapsuleReveal";
import styles from "./Gacha.module.css";

type Props = {
  mine: string;
  friend: string;
  data: CompatibilityOutput;
  missionId: string;
  question: string;
  myCode?: string;
  pending: boolean;
};

export default function ReceivedMission({
  mine,
  friend,
  data,
  missionId,
  question,
  myCode,
  pending,
}: Props) {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const { data: ranking } = useCompatibilityRanking(mine);
  const name = data.mine.nickname || data.mine.noun;
  const close = () => dialog.current?.close();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.result + " font-bold tracking-tight"}
      aria-label="받은 케미 미션"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <CapsuleReveal
        received
        name={name}
        prize={{ ...data.friend, score: data.synergy.score }}
        rankings={ranking?.rankings}
        friendCode={friend}
        opened={opened}
        onOpen={() => {
          trackEvent({ ...GA_EVENTS.MISSION.OPEN, missionId });
          setOpened(true);
        }}
        onClose={close}
      >
        <div className={styles.mission}>
          <div>
            <strong className="py-2">🎯 {name}님이 보낸 케미 미션</strong>
          </div>
          <p>{question}</p>
        </div>
        <button
          type="button"
          className={styles.send}
          onClick={() => {
            trackEvent({ ...GA_EVENTS.MISSION.DETAIL_CLICK, missionId });
            close();
          }}
        >
          우리 케미 자세히 보기
        </button>
        <div className={styles.actions}>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              trackEvent({
                ...GA_EVENTS.MISSION.DRAW_CLICK,
                missionId,
                label: myCode ? "gacha" : "test",
              });
              navigate(
                myCode
                  ? "/result/" + encodeURIComponent(myCode) + "#chemi-gacha"
                  : "/?friend=" + encodeURIComponent(mine) + "&start=1",
              );
            }}
          >
            나도 친구 뽑으러 가기 →
          </button>
        </div>
      </CapsuleReveal>
    </dialog>
  );
}
