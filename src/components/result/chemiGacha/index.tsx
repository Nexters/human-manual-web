// 지금 결과지에는 이 뽑기통 대신 장난감 지도(components/result/toyMap)를 그린다.
// 다른 자리에서 다시 쓸 수 있어 코드는 남겨 두었다. 받은 질문 화면(ReceivedMission)은 계속 쓴다.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import SectionTitle from "@/components/result/SectionTitle";
import CapsuleReveal from "./CapsuleReveal";
import { titles, zone } from "./tiers";
import { missions } from "./missions";
import { useModal } from "@/hooks/useModal";
import { useToast } from "@/hooks/useToast";
import { canUseSystemShare, copyForShare, share } from "@/utils/share";
import { useLocation } from "react-router-dom";
import type { CompatibilityRankingItemOutput as Friend } from "@/types/compatibility";
import styles from "./Gacha.module.css";

interface Props {
  gachaOwner: "own" | "other";
  resultCode: string;
  nickname: string;
  friends: Friend[];
  onSelectFriend: (code: string) => void;
  onInvite?: () => void;
}

// 서버 compatibility_headline의 점수 구간. 순위와 동점은 서버 값을 그대로 쓴다.
const BIN_LIMIT = 24;
const nameOf = (friend: Friend) => friend.nickname || friend.noun;

// 뽑기통 너비를 100으로 보고 각 칸(42 × 31)에 아래부터 엇갈려 쌓는다.
function position(count: number, index: number, bin: number) {
  const cols =
    count <= 2 ? count : count <= 4 ? 2 : count <= 8 ? 3 : count <= 14 ? 4 : count <= 22 ? 5 : 6;
  const rows = Math.ceil(count / cols);
  const size = Math.min(22, 42 / (cols + (rows > 1 ? 0.414 : 0)), 31 / (1 + 0.91 * (rows - 1)));
  const row = Math.floor(index / cols);
  // 마지막 줄이 비어 있는 쪽으로 뜨지 않도록 바로 아래 두 캡슐 사이에 놓는다.
  const remaining = count - row * cols;
  const stagger = rows === 1 ? 0 : 0.414 * size;
  const base = (42 - size * cols - stagger) / 2;
  const offset =
    base + (remaining < cols ? ((cols - remaining) * size) / 2 : ((row + bin) % 2) * stagger);
  return {
    "--d": size + "cqw",
    "--delay": index * 38 + "ms",
    "--tilt": [-13, 9, -5, 14, -10, 3, 8][(index + bin) % 7] + "deg",
    left: offset + size * (index % cols) + "cqw",
    bottom: row * size * 0.91 + "cqw",
  } as CSSProperties;
}

function Capsule({
  friend,
  onOpen,
  style,
  drop = false,
}: {
  onOpen: (friend: Friend) => void;
  friend: Friend;
  style?: CSSProperties;
  drop?: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.ball + " " + (drop ? styles.drop : "")}
      style={style}
      aria-label={
        drop ? nameOf(friend) + " 뽑기 결과 다시 보기" : nameOf(friend) + " " + friend.score + "점"
      }
      onClick={() => onOpen(friend)}
    >
      <img src={friend.image_url} alt="" />
      <span>{nameOf(friend)}</span>
    </button>
  );
}

function Mission({
  mine,
  friend,
  owner,
  gachaOwner,
  index,
  onNext,
}: {
  mine: string;
  friend: Friend;
  owner: string | null;
  gachaOwner: Props["gachaOwner"];
  index: number;
  onNext: () => void;
}) {
  const [status, setStatus] = useState<"ready" | "copying" | "copied" | "manual">("ready");
  const url = new URL("/compatibility", window.location.origin);
  url.searchParams.set("mine", mine);
  url.searchParams.set("friend", friend.result_code);
  url.searchParams.set("mission", missions[index].id);
  // 질문은 링크 미리보기 카드가 크게 보여주므로 문구에는 다시 적지 않는다.
  const message = [
    ...(owner === null
      ? ["나 케미 뽑기 돌렸는데 너 나옴ㅋㅋㅋ", "이거 답해줘 👇"]
      : [
          (owner || "장난감 주인") + "님과 " + nameOf(friend) + "님의 케미 뽑기",
          "둘에게 질문이 도착했대 💬",
        ]),
    "",
    url.href,
  ].join("\n");

  const missionId = missions[index].id;
  const lastViewed = useRef<string | null>(null);
  useEffect(() => {
    if (lastViewed.current === missionId) return;
    lastViewed.current = missionId;
    trackEvent({ gachaOwner, ...GA_EVENTS.MISSION.VIEW, missionId });
  }, [missionId, gachaOwner]);

  async function copy() {
    trackEvent({ gachaOwner, ...GA_EVENTS.MISSION.SHARE, missionId, shareMethod: "copy_text" });
    setStatus("copying");
    try {
      await copyForShare(message, { label: "mission", missionId, gachaOwner }, "copy_text");
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return (
    <>
      <div className={styles.mission}>
        <div>
          <strong>💬 {nameOf(friend)}님에게 물어볼 질문</strong>
          <button
            type="button"
            disabled={status === "copying"}
            onClick={() => {
              trackEvent({ gachaOwner, ...GA_EVENTS.MISSION.CHANGE, missionId });
              onNext();
              setStatus("ready");
            }}
          >
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 10a8 8 0 1 0-1 6M20 4v6h-6" />
            </svg>
            다른 질문
          </button>
        </div>
        <p>{missions[index].question}</p>
        {status === "manual" && (
          <textarea
            aria-label="직접 복사할 문구와 케미 링크"
            readOnly
            rows={5}
            onFocus={(event) => event.target.select()}
            value={message}
          />
        )}
      </div>
      <button type="button" className={styles.send} onClick={copy} disabled={status === "copying"}>
        {status === "copied"
          ? "복사 완료! 대화방에 붙여넣기"
          : status === "manual"
            ? "다시 복사하기"
            : "질문 보내기 ↗"}
      </button>
    </>
  );
}

export default function ChemiGacha({
  resultCode,
  nickname,
  friends,
  onSelectFriend,
  onInvite,
  gachaOwner,
}: Props) {
  const { open, close } = useModal();
  const toast = useToast();
  const section = useRef<HTMLElement>(null);
  const { hash } = useLocation();
  useEffect(() => {
    if (hash !== "#chemi-gacha") return;
    const frame = requestAnimationFrame(() => section.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [hash, resultCode]);
  const [drawing, setDrawing] = useState<Friend | null>(null);
  const [prize, setPrize] = useState<Friend | null>(null);
  const [dispensed, setDispensed] = useState<Friend | null>(null);
  const [missionByCode, setMissionByCode] = useState<Record<string, number>>({});
  const busy = !!drawing;
  const empty = !friends.length;
  const bins = titles.map((_, i) => friends.filter((f) => zone(f.score) === i));

  const [opened, setOpened] = useState(false);

  const result = useRef<HTMLDialogElement>(null);
  const seen = useRef(new Set<number>());
  function drawMission(code: string) {
    const current = missionByCode[code];
    const candidates = missions.map((_, i) => i).filter((i) => i !== current);
    let pool = candidates.filter((i) => !seen.current.has(i));
    if (!pool.length) {
      seen.current.clear();
      pool = candidates;
    }
    const next = pool[Math.floor(Math.random() * pool.length)];
    seen.current.add(next);
    setMissionByCode({ ...missionByCode, [code]: next });
  }

  function reopenPrize(friend: Friend) {
    if (busy) return;
    trackEvent({
      gachaOwner,
      ...GA_EVENTS.GACHA.REOPEN,
      missionId: missions[missionByCode[friend.result_code]].id,
    });
    setPrize(friend);
    setOpened(true);
    result.current?.showModal();
  }

  function draw(again = false) {
    trackEvent({ gachaOwner, ...(again ? GA_EVENTS.GACHA.REDRAW : GA_EVENTS.GACHA.DRAW) });
    const pool =
      again && friends.length > 1
        ? friends.filter((f) => f.result_code !== prize?.result_code)
        : friends;
    result.current?.close();
    setOpened(false);
    setPrize(null);
    setDispensed(null);
    const friend = pool[Math.floor(Math.random() * pool.length)];
    drawMission(friend.result_code);
    setDrawing(friend);
  }
  useEffect(() => {
    if (!drawing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = window.setTimeout(
      () => {
        setDispensed(drawing);
        setPrize(drawing);
      },
      reduced ? 0 : 650,
    );
    const finish = window.setTimeout(
      () => {
        setDrawing(null);
        result.current?.showModal();
      },
      reduced ? 180 : 1250,
    );
    return () => {
      clearTimeout(reveal);
      clearTimeout(finish);
    };
  }, [drawing]);

  function selectFriend(friend: Friend, label: string) {
    trackEvent({ gachaOwner, ...GA_EVENTS.GACHA.FRIEND_CLICK, label });
    onSelectFriend(friend.result_code);
  }

  function ranking(list: Friend[], title: string) {
    trackEvent({
      gachaOwner,
      ...GA_EVENTS.GACHA.RANKING_OPEN,
      label: list === friends ? "all" : "tier",
    });
    open({
      title,
      contents: (
        <div className="max-h-[58dvh] w-full overflow-y-auto">
          {list.map((f) => (
            <button
              key={f.result_code}
              type="button"
              className="flex w-full items-center gap-2 border-b border-gray-02 py-3 text-left"
              onClick={() => {
                close();
                selectFriend(f, "ranking");
              }}
            >
              <span className="min-w-8 text-sm font-bold text-gray-07">{f.rank}위</span>
              <img className="size-11 object-contain" alt="" src={f.image_url} />
              <span className="min-w-0 flex-1">
                <strong className="block truncate">
                  {nameOf(f)} <span className="text-xs text-point">{f.noun}</span>
                </strong>
                <span className="block truncate text-xs text-gray-06">{f.result_name}</span>
              </span>
              <strong className="text-sub-1">{f.score}점</strong>
            </button>
          ))}
        </div>
      ),
      confirmLabel: "닫기",
      onConfirm: close,
    });
  }

  async function shareGacha() {
    const url = new URL(
      "/result/" + encodeURIComponent(resultCode) + "#chemi-gacha",
      window.location.origin,
    );
    url.searchParams.set("via", "gacha");
    trackEvent({
      gachaOwner,
      ...GA_EVENTS.GACHA.SHARE,
      shareMethod: canUseSystemShare() ? "system" : "copy_link",
    });
    try {
      await share({ text: "", url: url.href }, { label: "gacha", gachaOwner });
      if (!canUseSystemShare()) toast.open("뽑기통 링크를 복사했어요");
    } catch {
      toast.open("뽑기통 링크를 복사하지 못했어요. 다시 시도해주세요.");
    }
  }

  return (
    <section
      ref={section}
      id="chemi-gacha"
      aria-label="케미 뽑기"
      className="mx-auto w-full max-w-[440px] scroll-mt-[124px] px-3 py-8 font-bold tracking-tight"
    >
      <div className="px-2 pb-2">
        <div className="pb-6 [overflow-wrap:anywhere]">
          <SectionTitle
            title={(nickname ? nickname + "님의 " : "") + "케미 뽑기통"}
            subtitle={
              empty
                ? "친구와 케미를 보면 이곳에 하나씩 모여요"
                : "손잡이를 돌려 오늘의 친구를 뽑아보세요!"
            }
          />
        </div>
        <div className={styles.machine} inert={busy}>
          {titles.map((title, i) => {
            const list = bins[i];
            // 한 칸에 몰려도 작은 캡슐 대신 구간 제목으로 전체 명단을 열 수 있다.
            const visible = list.slice(0, BIN_LIMIT);
            return (
              <div key={title} className={styles.bin + " " + styles["bin" + i]}>
                <button
                  type="button"
                  disabled={!list.length}
                  className={styles.cap}
                  onClick={() => ranking(list, title + " · 전체 순위")}
                >
                  {title} <small>· {list.length}명</small>
                </button>
                <div className={styles.pile}>
                  {visible.map((friend, k) => (
                    <Capsule
                      key={friend.result_code}
                      friend={friend}
                      style={position(visible.length, k, i)}
                      onOpen={(selected) => selectFriend(selected, "capsule")}
                    />
                  ))}
                  {!list.length && onInvite && (
                    <button
                      data-capture-hide
                      type="button"
                      className={styles.empty}
                      onClick={onInvite}
                    >
                      + 초대하기
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          <button
            type="button"
            aria-label="랜덤 케미 뽑기"
            disabled={empty || busy}
            className={styles.dial + " " + (drawing ? styles.turn : "")}
            onClick={() => draw()}
          />
          {dispensed && (
            <div className={styles.prize + " " + styles["bin" + zone(dispensed.score)]}>
              <Capsule
                friend={dispensed}
                drop
                style={{ "--tilt": "-8deg" } as CSSProperties}
                onOpen={reopenPrize}
              />
            </div>
          )}
        </div>
      </div>
      {!empty && (
        <div className="flex items-center justify-between gap-2 px-2">
          <p aria-live="polite" className={styles.hint + " text-gray-06 break-keep text-balance"}>
            {drawing
              ? prize
                ? "캡슐이 나왔어요!"
                : "캡슐을 뽑고 있어요…"
              : bins.some((list) => list.length > BIN_LIMIT)
                ? "칸마다 상위 " + BIN_LIMIT + "명까지 보여요. 조합 이름을 눌러 모두 확인해요"
                : "뽑기통 안의 캡슐을 누르면 친구와의 케미를 볼 수 있어요"}
          </p>
          <button
            type="button"
            disabled={busy}
            className="flex min-h-11 shrink-0 items-center gap-0.5 pl-1 text-[14px] text-gray-08"
            onClick={() => ranking(friends, "전체 케미 순위")}
          >
            전체 순위
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path
                d="m6 3 5 5-5 5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      )}
      {onInvite && (
        <div className="mt-2 flex gap-2 px-2">
          <button
            type="button"
            disabled={busy}
            className="flex h-[52px] flex-1 items-center justify-center gap-1.5 rounded-[15px] bg-main text-white"
            onClick={onInvite}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 4v16M4 12h16" />
            </svg>{" "}
            케미 캡슐 더 모으기
          </button>
          {!empty && (
            <button
              type="button"
              className="flex items-center justify-center gap-1 rounded-[15px] border border-gray-02 bg-white px-3 text-[14px] text-gray-08"
              disabled={busy}
              onClick={shareGacha}
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2" />
              </svg>{" "}
              뽑기통 공유
            </button>
          )}
        </div>
      )}

      <dialog
        ref={result}
        className={styles.result}
        aria-label="케미 뽑기 결과"
        onClose={() => {
          if (!drawing && !result.current?.open) setPrize(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) result.current?.close();
        }}
      >
        {prize && (
          <CapsuleReveal
            prize={prize}
            name={nameOf(prize)}
            opened={opened}
            onOpen={() => {
              trackEvent({
                gachaOwner,
                ...GA_EVENTS.GACHA.OPEN,
                missionId: missions[missionByCode[prize.result_code]].id,
              });
              setOpened(true);
            }}
            onClose={() => result.current?.close()}
            rankings={friends}
            friendCode={prize.result_code}
          >
            <Mission
              gachaOwner={gachaOwner}
              index={missionByCode[prize.result_code]}
              onNext={() => drawMission(prize.result_code)}
              mine={resultCode}
              friend={prize}
              owner={onInvite ? null : nickname}
            />
            <div className={styles.actions}>
              {friends.length > 1 && (
                <button type="button" onClick={() => draw(true)}>
                  다시 뽑기
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  result.current?.close();
                  selectFriend(prize, "mission");
                }}
              >
                케미 자세히 보기
              </button>
            </div>
          </CapsuleReveal>
        )}
      </dialog>
    </section>
  );
}
