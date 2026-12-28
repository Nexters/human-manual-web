import ShareNodesIcon from "@/components/shared/icons/ShareNodesIcon";
import { useEffect, useRef, useState } from "react";
import DownloadIcon from "@/components/shared/icons/DownloadIcon";

import logo from "@/assets/img/logo.png";
import { saveElementAsImage } from "@/utils/captureImage";
import { CX, CY, layout, VISIBLE } from "./layout";
import styles from "./book.module.css";
import { useLocation } from "react-router-dom";

import Typography from "@/components/shared/Typography";
import { useModal } from "@/hooks/useModal";
import { useToast } from "@/hooks/useToast";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { canUseSystemShare, share } from "@/utils/share";
import type {
  CompatibilityArea,
  CompatibilityRankingItemOutput as Friend,
} from "@/types/compatibility";
import { AREAS, AREA_ORDER } from "./areas";

interface Props {
  /** GA 구분. 이 지도가 보는 사람 자신의 것인지. */
  mapOwner: "own" | "other";
  resultCode: string;
  nickname: string;
  /** 가운데에 놓이는 지도 주인의 장난감. */
  ownerImageUrl: string;
  friends: Friend[];
  onSelectFriend: (code: string) => void;
  /** 내 지도일 때만 있다. 남의 지도에는 초대·공유 버튼을 두지 않는다. */
  onInvite?: () => void;
}

const nameOf = (friend: Friend) => friend.nickname || friend.noun;
const position = (x: number, y: number) => ({
  left: (x / (2 * CX)) * 100 + "%",
  top: (y / (2 * CY)) * 100 + "%",
});

export default function ToyMap({
  mapOwner,
  resultCode,
  nickname,
  ownerImageUrl,
  friends,
  onSelectFriend,
  onInvite,
}: Props) {
  const { open, close } = useModal();
  const toast = useToast();
  const frame = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const section = useRef<HTMLElement>(null);
  const [highlight, setHighlight] = useState<string>();
  const [fresh, setFresh] = useState<string[]>([]);
  const { hash } = useLocation();
  // 예전 뽑기통 공유 링크(#chemi-gacha)도 이 지도로 내려온다.
  useEffect(() => {
    if (hash !== "#chemi-gacha" && hash !== "#chemi-map") return;
    const frame = requestAnimationFrame(() => section.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [hash, resultCode]);

  const own = Boolean(onInvite);
  const owner = nickname ? nickname + "님" : "나";
  const byArea: Record<CompatibilityArea, Friend[]> = {
    distance: [],
    conflict: [],
    care: [],
    pace: [],
  };
  for (const friend of friends) {
    // 이전 서버 응답에는 축 점수가 없어 재계산할 수 없다. 구역이 비면 첫 구역에 표시한다.
    const area = AREA_ORDER.includes(friend.best_area) ? friend.best_area : AREA_ORDER[0];
    byArea[area].push(friend);
  }
  const stickers = AREA_ORDER.flatMap((area) => layout(area, byArea[area]));

  // 실제로 펼쳐 본 내 지도만 기억한다. 첫 방문은 기준점으로 삼는다.
  useEffect(() => {
    const book = frame.current;
    if (!own || !book) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const key = "pakit:stickers:" + resultCode;
        const codes = friends.map((f) => f.result_code);
        try {
          const previous = JSON.parse(localStorage.getItem(key) ?? "null");
          if (Array.isArray(previous)) {
            const seen = new Set(previous);
            setFresh(codes.filter((code) => !seen.has(code)));
          }
          localStorage.setItem(key, JSON.stringify(codes));
        } catch {
          // 저장소가 차단돼도 지도는 그대로 사용할 수 있다.
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(book);
    return () => observer.disconnect();
  }, [own, friends, resultCode]);

  async function saveBook() {
    const book = frame.current;
    if (!book || saving) return;
    setFresh([]);
    setSaving(true);
    try {
      await document.fonts.ready;
      const saved = await saveElementAsImage(book, "pakit-stickerbook.png", "#f8f9fb");
      if (saved) trackEvent({ ...GA_EVENTS.MAP.IMAGE_SAVE, mapOwner });
    } catch {
      toast.open("이미지를 만들지 못했어요. 잠시 후 다시 시도해주세요.");
    } finally {
      setSaving(false);
    }
  }

  function selectFriend(friend: Friend, label: "capsule" | "area_list") {
    // 궁합 프로필이 없는 이전 결과는 상세 조회가 불가능하다.
    if (friend.headline === null) {
      toast.open(
        `이전 테스트 결과는 케미 점수만 볼 수 있어요. 마지막 점수는 ${friend.score}점이에요.`,
      );
      return;
    }
    trackEvent({ mapOwner, ...GA_EVENTS.MAP.FRIEND_CLICK, label });
    onSelectFriend(friend.result_code);
  }

  function openArea(area: CompatibilityArea) {
    trackEvent({ ...GA_EVENTS.MAP.AREA_OPEN, mapOwner, label: area });
    const list = byArea[area];
    open({
      title: `${AREAS[area].name} · ${list.length}명`,
      contents: (
        <div className="max-h-[58dvh] w-full overflow-y-auto">
          {list.map((friend) => (
            <button
              key={friend.result_code}
              type="button"
              className="flex w-full items-center gap-2 border-b border-gray-02 py-3 text-left"
              onClick={() => {
                close();
                selectFriend(friend, "area_list");
              }}
            >
              <img className="size-11 object-contain" alt="" src={friend.image_url} />
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-gray-09">{nameOf(friend)}</strong>
                <span className="block truncate text-xs text-gray-06">{friend.result_name}</span>
              </span>
            </button>
          ))}
        </div>
      ),
      confirmLabel: "닫기",
      onConfirm: close,
    });
  }

  async function shareMap() {
    const url = new URL(
      "/result/" + encodeURIComponent(resultCode) + "#chemi-map",
      window.location.origin,
    );
    url.searchParams.set("via", "map");
    trackEvent({
      mapOwner,
      ...GA_EVENTS.MAP.SHARE,
      shareMethod: canUseSystemShare() ? "system" : "copy_link",
    });
    try {
      await share({ text: "", url: url.href }, { label: "map", mapOwner });
      if (!canUseSystemShare()) toast.open("장난감 지도 링크를 복사했어요");
    } catch {
      toast.open("장난감 지도 링크를 복사하지 못했어요. 다시 시도해주세요.");
    }
  }

  return (
    <section
      ref={section}
      id="chemi-map"
      aria-label="장난감 지도"
      className="mx-auto w-full max-w-[440px] scroll-mt-[124px] py-5"
    >
      <div ref={frame} className={styles.frame} data-saving={saving}>
        <div className={styles.book}>
          <div className={styles.binding} aria-hidden>
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <div className={styles.title}>
            <h2>
              {nickname && (
                <>
                  <em>{nickname}</em>님의{" "}
                </>
              )}
              장난감 지도
            </h2>
            <p className="mt-1.5 text-center text-sm font-semibold text-gray-06">
              {friends.length
                ? "가까울수록, 선이 굵을수록 케미가 좋아요"
                : "친구와 케미를 보면 이곳에 하나씩 모여요"}
            </p>
            {friends.length > 0 && !saving && (
              <p
                data-capture-hide
                className="mx-auto mt-2 w-fit rounded-full bg-[#eef2ff] px-3 py-2 text-center text-sm font-bold text-main break-keep"
              >
                <span aria-hidden>👇 </span>친구를 눌러 둘의 케미를 확인해 보세요!
              </p>
            )}
          </div>
          <div
            className={styles.map}
            role="group"
            aria-label={
              owner + "의 친구 " + friends.length + "명이 가장 잘 맞는 구역에 모여 있어요"
            }
          >
            {AREA_ORDER.map((area) => {
              const style = AREAS[area],
                count = byArea[area].length;
              return (
                <div key={area} className={styles.zone} data-area={area}>
                  <button
                    type="button"
                    disabled={!count && !own}
                    className={!count && own ? styles.inviteZone : undefined}
                    aria-label={
                      !count && own
                        ? style.name + " 친구 초대하기"
                        : style.name + " " + count + "명 모두 보기"
                    }
                    onClick={() => {
                      if (count) return openArea(area);
                      if (!onInvite) return;
                      trackEvent({
                        action: "chemi_map_empty_invite",
                        category: "chemi_map",
                        mapOwner,
                        label: area,
                      });
                      onInvite();
                    }}
                  >
                    {style.name}
                  </button>
                  {!count && (
                    <div className={styles.empty}>
                      <span aria-hidden style={{ color: style.ink }}>
                        <svg
                          viewBox="0 0 24 24"
                          width="22"
                          height="22"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <rect x="5" y="10" width="14" height="11" rx="3" />
                          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
                        </svg>
                      </span>
                      {own ? style.hint : "첫 친구를 기다리는 중"}
                    </div>
                  )}
                </div>
              );
            })}
            <svg className={styles.lines} aria-hidden viewBox="0 0 344 496">
              <g fill="none" stroke="#fff" strokeWidth="1.4">
                {[85, 146, 206].map((r) => (
                  <circle key={r} cx={CX} cy={CY} r={r} />
                ))}
              </g>
              {stickers.map(({ friend, x, y, area }) => (
                <path
                  key={friend.result_code}
                  d={`M${CX} ${CY} L ${x} ${y - 5}`}
                  fill="none"
                  stroke={AREAS[area].ink}
                  strokeOpacity={
                    saving || !highlight ? 0.2 : highlight === friend.result_code ? 0.85 : 0.08
                  }
                  strokeWidth={Math.max(0.75, 1 + (friend.score - 60) / 13)}
                />
              ))}
            </svg>
            {stickers.map(({ friend, area, x, y, width, size }) => {
              const name = nameOf(friend),
                index = fresh.indexOf(friend.result_code);
              return (
                <button
                  key={friend.result_code}
                  type="button"
                  className={styles.friend}
                  onPointerEnter={() => setHighlight(friend.result_code)}
                  onPointerLeave={() => setHighlight(undefined)}
                  onFocus={() => setHighlight(friend.result_code)}
                  onBlur={() => setHighlight(undefined)}
                  style={{ ...position(x, y), width: (width / 344) * 100 + "%" }}
                  aria-label={name + ", " + AREAS[area].name}
                  onClick={() => selectFriend(friend, "capsule")}
                >
                  <span
                    className={index >= 0 ? styles.fresh : undefined}
                    style={
                      index >= 0 ? { animationDelay: Math.min(5, index) * 85 + "ms" } : undefined
                    }
                  >
                    <span
                      className="mx-auto aspect-square"
                      style={{ width: (size / width) * 100 + "%" }}
                    >
                      <img data-capture-draw src={friend.image_url} alt="" />
                    </span>
                    <strong style={{ fontSize: size < 27 ? "2.7cqw" : undefined }}>{name}</strong>
                  </span>
                </button>
              );
            })}
            {AREA_ORDER.map(
              (area) =>
                byArea[area].length > VISIBLE && (
                  <button
                    key={area}
                    type="button"
                    className={styles.more}
                    data-area={area}
                    onClick={() => openArea(area)}
                  >
                    +{byArea[area].length - VISIBLE}
                  </button>
                ),
            )}
            <div className={styles.me}>
              <div className="size-[76%]">
                <img data-capture-draw src={ownerImageUrl} alt="" />
              </div>
              <b title={nickname}>{nickname || (own ? "나" : "주인")}</b>
            </div>
          </div>
          <div className={styles.tools}>
            <span className={styles.logo}>
              <img data-capture-draw src={logo} alt="Pakit" />
            </span>
            <span>
              친구 <b>{friends.length}명</b>
            </span>
          </div>
        </div>
      </div>
      <div className="px-5">
        <div className="flex gap-2">
          {onInvite && (
            <button
              type="button"
              className="flex h-[54px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-main text-white transition-opacity hover:opacity-90 active:opacity-80"
              onClick={() => {
                trackEvent({ action: "chemi_map_button_invite", category: "chemi_map", mapOwner });
                onInvite();
              }}
            >
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="size-5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M3 10h14M10 3v14" />
              </svg>
              <Typography variant="sb2" as="span">
                내 지도에 친구 추가하기
              </Typography>
            </button>
          )}
          {own && friends.length > 0 && (
            <div className={styles.actions}>
              <button
                type="button"
                onClick={saveBook}
                disabled={saving}
                aria-label="장난감 지도 이미지로 저장"
                title="이미지로 저장"
              >
                <DownloadIcon className="size-5" />
              </button>
              <button
                type="button"
                onClick={shareMap}
                aria-label="내 장난감 지도 공유"
                title="내 장난감 지도 공유"
              >
                <ShareNodesIcon className="size-5" aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
