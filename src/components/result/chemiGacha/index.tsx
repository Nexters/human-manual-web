import { useEffect, useRef, useState, type CSSProperties } from "react";
import ChemiScoreBadge from "@/components/compatibility/ChemiScoreBadge";
import { useModal } from "@/hooks/useModal";
import { useToast } from "@/hooks/useToast";
import { saveElementAsImage } from "@/utils/captureImage";
import type { CompatibilityRankingItemOutput as Friend } from "@/types/compatibility";
import styles from "./Gacha.module.css";

interface Props {
  nickname: string;
  friends: Friend[];
  onSelectFriend: (code: string) => void;
  onInvite?: () => void;
}

// 서버 compatibility_headline의 점수 구간. 순위와 동점은 서버 값을 그대로 쓴다.
const BIN_LIMIT = 24;
const titles = ["환상의 조합", "찰떡궁합", "설명서 필독", "환장의 조합"];
const stamps = ["한정판", null, null, "취급주의"];
const zone = (score: number) => (score >= 88 ? 0 : score >= 76 ? 1 : score >= 64 ? 2 : 3);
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
  onSelectFriend,
  style,
  drop = false,
}: Pick<Props, "onSelectFriend"> & { friend: Friend; style?: CSSProperties; drop?: boolean }) {
  return (
    <button
      type="button"
      className={styles.ball + " " + (drop ? styles.drop : "")}
      style={style}
      aria-label={nameOf(friend) + " " + friend.score + "점"}
      onClick={() => onSelectFriend(friend.result_code)}
    >
      <img src={friend.image_url} alt="" />
      <span>{nameOf(friend)}</span>
    </button>
  );
}

export default function ChemiGacha({ nickname, friends, onSelectFriend, onInvite }: Props) {
  const { open, close } = useModal();
  const toast = useToast();
  const card = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const [drawing, setDrawing] = useState<Friend | null>(null);
  const [prize, setPrize] = useState<Friend | null>(null);
  const busy = !!drawing || sharing;
  const empty = !friends.length;
  const bins = titles.map((_, i) => friends.filter((f) => zone(f.score) === i));

  const [opened, setOpened] = useState(false);
  const stamp = prize && stamps[zone(prize.score)];
  const champion = opened && friends.length > 1 && prize?.rank === 1;
  const result = useRef<HTMLDialogElement>(null);
  function draw(again = false) {
    const pool =
      again && friends.length > 1
        ? friends.filter((f) => f.result_code !== prize?.result_code)
        : friends;
    result.current?.close();
    setOpened(false);
    setPrize(null);
    setDrawing(pool[Math.floor(Math.random() * pool.length)]);
  }
  useEffect(() => {
    if (!drawing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = window.setTimeout(() => setPrize(drawing), reduced ? 0 : 650);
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

  function ranking(list: Friend[], title: string) {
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
                onSelectFriend(f.result_code);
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

  async function share() {
    if (!card.current || busy) return;
    setSharing(true);
    try {
      // 내려오는 중에 공유해도 모든 캡슐이 제자리에 담기도록 한다.
      for (const animation of card.current.getAnimations({ subtree: true })) animation.finish();
      await saveElementAsImage(card.current, "pakit-capsules.png");
    } catch {
      toast.open("뽑기통 이미지를 만들지 못했어요. 다시 시도해주세요.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <section
      aria-label="케미 뽑기"
      className="mx-auto w-full max-w-[440px] px-3 py-8 font-bold tracking-tight"
    >
      <div ref={card} className="rounded-[26px] bg-white p-2 shadow-sm">
        <div className="flex items-center justify-between gap-1 px-2 pt-2.5 pb-4">
          <div className="min-w-0">
            <h2 className="truncate text-[clamp(18px,5.4vw,23px)]">
              {nickname ? nickname + "님의 " : ""}케미 뽑기
            </h2>
            <p className="mt-1 text-[13px] text-gray-06">
              {empty
                ? "친구와 케미를 보면 이곳에 하나씩 모여요"
                : "친구 " + friends.length + "명과 모은 케미 캡슐"}
            </p>
          </div>
          {!empty && (
            <button
              data-capture-hide
              type="button"
              disabled={busy}
              className="flex shrink-0 items-center gap-1 rounded-full bg-gray-01 px-3 py-2 text-[13px] text-gray-07"
              onClick={() => ranking(friends, "전체 케미 순위")}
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
                <path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2c0 4 1 6 4.5 6M18 5h4c0 4-1 6-4.5 6M12 15v5m-4 1h8" />
              </svg>{" "}
              전체 순위
            </button>
          )}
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
                      onSelectFriend={onSelectFriend}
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
          {prize && (
            <div className={styles.prize + " " + styles["bin" + zone(prize.score)]}>
              <Capsule
                friend={prize}
                drop
                style={{ "--tilt": "-8deg" } as CSSProperties}
                onSelectFriend={onSelectFriend}
              />
            </div>
          )}
        </div>
        {!empty && (
          <p
            data-capture-hide
            aria-live="polite"
            className={styles.hint + " mt-3 mb-1 text-center text-gray-06"}
          >
            {drawing
              ? prize
                ? "캡슐이 나왔어요!"
                : "캡슐을 뽑고 있어요…"
              : bins.some((list) => list.length > BIN_LIMIT)
                ? "칸마다 상위 " + BIN_LIMIT + "명까지 보여요. 조합 이름을 눌러 모두 확인해요"
                : "캡슐을 누르거나 노란 손잡이로 랜덤 뽑기를 해보세요"}
          </p>
        )}
      </div>
      {onInvite && (
        <div className="mt-3 flex gap-2">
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
              <rect x="2" y="4.5" width="20" height="15" rx="3" />
              <path d="m3 6 9 7 9-7" />
            </svg>{" "}
            케미 도전장 보내기
          </button>
          {!empty && (
            <button
              type="button"
              className="flex items-center justify-center gap-1 rounded-[15px] border border-gray-02 bg-white px-3 text-[14px] text-gray-08"
              disabled={busy}
              onClick={share}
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
              {sharing ? "준비 중…" : "뽑기통 공유"}
            </button>
          )}
        </div>
      )}

      <dialog
        ref={result}
        className={styles.result}
        aria-label="케미 뽑기 결과"
        onClick={(event) => {
          if (event.target === event.currentTarget) result.current?.close();
        }}
      >
        {prize && (
          <div
            className={[
              styles["bin" + zone(prize.score)],
              opened ? styles.opened : styles.sealed,
              champion && styles.champion,
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <button
              className={styles.close}
              aria-label="닫기"
              type="button"
              onClick={() => result.current?.close()}
            >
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
                  {champion && (
                    <span className={styles.crown} role="img" aria-label="케미 1위 왕관" />
                  )}
                  <div className={styles.bowl} />
                  <img alt={prize.noun} src={prize.image_url} />
                  <div className={styles.front} />
                  <div className={styles.lid} />
                </div>
              </div>
            </div>
            {!opened ? (
              <button type="button" className={styles.tap} onClick={() => setOpened(true)}>
                <span>캡슐을 톡 눌러 열어보세요</span>
              </button>
            ) : (
              <div className={styles.ticket} aria-live="polite">
                <div className={styles.summary}>
                  <div>
                    <h3>{nameOf(prize)}님과의 케미</h3>
                    <div className={styles.headline}>
                      <span className={styles.label}>{titles[zone(prize.score)]}</span>
                      {stamp && <span className={styles.stamp}>{stamp}</span>}
                    </div>
                    <p className={styles.rankLine}>
                      전체 {friends.length}명 중{" "}
                      <strong>
                        {friends.filter((f) => f.rank === prize.rank).length > 1 ? "공동 " : ""}
                        {prize.rank}위
                      </strong>
                    </p>
                  </div>
                  <ChemiScoreBadge score={prize.score} className="size-[88px] shadow-none" />
                </div>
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
                      onSelectFriend(prize.result_code);
                    }}
                  >
                    케미 자세히 보기
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
