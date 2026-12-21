import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import SectionTitle from "@/components/result/SectionTitle";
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
  /** GA 구분. 이 지도가 보는 사람 자신의 것인지. 이전 뽑기통 이벤트 이름을 그대로 쓴다. */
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

// 관계도 좌표계. 가운데가 지도 주인이고, 네 구역은 왼쪽 위부터 시계 방향이다.
const W = 340;
const H = 392;
const CX = W / 2;
const CY = H / 2;
const HALF_W = W / 2;
const HALF_H = H / 2;
// 구역 뱃지가 칸 위·아래 테두리에 반쯤 걸쳐 나가도록 그림 위아래에 남겨 두는 자리.
const BADGE = 24;
const PAD = BADGE / 2;
const CAPSULE = 27;
const DIAGONAL: Record<CompatibilityArea, number> = {
  distance: -135,
  conflict: -45,
  care: 45,
  pace: 135,
};
const CORNER: Record<CompatibilityArea, [number, number]> = {
  distance: [0, 0],
  conflict: [HALF_W, 0],
  care: [HALF_W, HALF_H],
  pace: [0, HALF_H],
};
// 한 구역에 이보다 많으면 VISIBLE - 1 명만 펼치고 나머지는 +N 으로 접는다.
// 그 전까지는 캡슐을 조금씩 줄이고 겹쳐서라도 모두 지도에 올린다.
// 겹친 캡슐은 마우스를 올리거나 키보드로 고르면 맨 앞으로 나와 커진다.
const VISIBLE = 40;
// 한 구역에서 캡슐이 쓸 수 있는 넓이(이름표 띠와 가운데 원을 뺀 대략값)를 나눠 쓴다.
const radiusOf = (count: number) =>
  Math.min(CAPSULE, Math.max(17, Math.sqrt((22000 * 0.55) / (count * Math.PI))));

const nameOf = (friend: Friend) => friend.nickname || friend.noun;
const at = (degree: number, radius: number): [number, number] => {
  const angle = (degree * Math.PI) / 180;
  return [CX + radius * Math.cos(angle), CY + radius * Math.sin(angle)];
};
// 케미가 좋을수록 가운데에 가깝다(95점 → 80, 60점 → 185). 구역 모서리까지 쓴다.
const distanceOf = (score: number) => Math.max(80, Math.min(190, 80 + (95 - score) * 3));
// 케미가 좋을수록 선이 굵다.
const strokeOf = (score: number) => 1 + Math.max(0, (score - 60) / 9);

/** 점수만큼 떨어진 자리에서 시작해, 겹치는 캡슐끼리 밀어내고 구역 안에 가둔다. */
function layout(area: CompatibilityArea, friends: Friend[], r: number): [number, number][] {
  const fan = Math.min(38, 26 + friends.length);
  const spread =
    friends.length === 1 ? [0] : friends.map((_, k) => -fan + (2 * fan * k) / (friends.length - 1));
  const positions = friends.map((friend, k) =>
    at(DIAGONAL[area] + spread[k], distanceOf(friend.score)),
  );
  const [qx, qy] = CORNER[area];
  const top = area === "distance" || area === "conflict";
  const minX = qx + r + 3;
  const maxX = qx + HALF_W - r - 3;
  // 구역 이름표가 있는 바깥쪽 가장자리를 비워 둔다.
  const minY = qy + (top ? 24 + r : r - 1);
  const maxY = qy + HALF_H - (top ? r + 3 : 24 + r);
  // 친구가 많으면 캡슐끼리 조금 겹치는 것까지 허용한다.
  const gap = r * 2 + (r < CAPSULE ? 0 : 8);
  // 가운데 지도 주인 원과 겹치지 않을 거리.
  const inner = 38 + r + 9;
  for (let step = 0; step < 150; step++) {
    for (let u = 0; u < positions.length; u++) {
      for (let v = 0; v < positions.length; v++) {
        if (u === v) continue;
        const dx = positions[u][0] - positions[v][0];
        const dy = positions[u][1] - positions[v][1];
        const d = Math.hypot(dx, dy) || 1;
        if (d < gap) {
          positions[u][0] += (dx / d) * (gap - d) * 0.25;
          positions[u][1] += (dy / d) * (gap - d) * 0.25;
        }
      }
      const dx = positions[u][0] - CX;
      const dy = positions[u][1] - CY;
      const d = Math.hypot(dx, dy) || 1;
      if (d < inner) {
        positions[u][0] = CX + (dx / d) * inner;
        positions[u][1] = CY + (dy / d) * inner;
      }
      positions[u][0] = Math.min(maxX, Math.max(minX, positions[u][0]));
      positions[u][1] = Math.min(maxY, Math.max(minY, positions[u][1]));
    }
  }
  return positions;
}

function onEnterOrSpace(action: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    action();
  };
}

/** 뽑기통 캡슐과 같은 모양: 위는 투명한 돔 안에 장난감, 아래는 구역 색 반쪽에 이름. */
function Capsule({
  id,
  x,
  y,
  friend,
  area,
  r,
  active,
  ghost = false,
  onActive,
  onOpen,
}: {
  id: string;
  x: number;
  y: number;
  friend: Friend;
  area: CompatibilityArea;
  r: number;
  /** 마우스나 키보드로 고른 캡슐. 맨 앞에 그려지고 커진다. */
  active: boolean;
  /** 고른 캡슐을 다른 캡슐 위에 한 번 더 그리는 그림. 누를 수 없고 읽히지 않는다. */
  ghost?: boolean;
  onActive: (on: boolean) => void;
  onOpen: () => void;
}) {
  const name = nameOf(friend);
  // 기본 크기(CAPSULE) 대비 비율. 친구가 많은 구역일수록 작아진다.
  const k = r / CAPSULE;
  const seam = y + 5 * k;
  return (
    <g
      {...(ghost
        ? { "aria-hidden": true, pointerEvents: "none" }
        : { role: "button", tabIndex: 0, "aria-label": `${name}, ${AREAS[area].name}` })}
      className="cursor-pointer outline-none transition-transform duration-150 ease-out focus-visible:[&>circle:last-of-type]:stroke-point"
      style={{
        transformBox: "view-box",
        transformOrigin: `${x}px ${y}px`,
        transform: active ? `scale(${Math.max(1.15, 30 / r)})` : undefined,
      }}
      onPointerEnter={() => onActive(true)}
      onPointerLeave={() => onActive(false)}
      onFocus={() => onActive(true)}
      onBlur={() => onActive(false)}
      onClick={onOpen}
      onKeyDown={onEnterOrSpace(onOpen)}
    >
      <defs>
        <clipPath id={id}>
          <circle cx={x} cy={y} r={r} />
        </clipPath>
        <radialGradient id={id + "-glass"} cx="45%" cy="32%" r="70%">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".7" stopColor="#f7f8fb" />
          <stop offset="1" stopColor="#e6e9f0" />
        </radialGradient>
      </defs>
      <circle
        cx={x}
        cy={y + 2}
        r={r}
        fill="#1b2b4a"
        opacity={0.12}
        style={{ filter: "blur(2px)" }}
      />
      <g clipPath={`url(#${id})`}>
        <circle cx={x} cy={y} r={r} fill={`url(#${id}-glass)`} />
        <image
          href={friend.image_url}
          x={x - 19 * k}
          y={y - 25 * k}
          width={38 * k}
          height={38 * k}
        />
        <path
          d={`M${x - r} ${seam} Q${x} ${seam + 7 * k} ${x + r} ${seam} V${y + r} H${x - r}Z`}
          fill={AREAS[area].capsule}
        />
        <path
          d={`M${x - r} ${seam} Q${x} ${seam + 7 * k} ${x + r} ${seam}`}
          fill="none"
          stroke="#fff"
          strokeOpacity={0.75}
          strokeWidth={1.6 * k}
        />
        <ellipse
          cx={x - 9 * k}
          cy={y - 16 * k}
          rx={7 * k}
          ry={3 * k}
          fill="#fff"
          opacity={0.85}
          transform={`rotate(-28 ${x - 9 * k} ${y - 16 * k})`}
        />
      </g>
      <circle
        cx={x}
        cy={y}
        r={r - 0.8 * k}
        fill="none"
        stroke="#fff"
        strokeWidth={Math.max(1, 1.6 * k)}
      />
      <text
        x={x}
        y={y + 20 * k}
        textAnchor="middle"
        fontSize={(name.length > 3 ? 10 : 11.5) * Math.max(0.85, k)}
        fontWeight={700}
        fill="#fff"
        className="pointer-events-none"
      >
        {name.length > 5 ? name.slice(0, 4) + "…" : name}
      </text>
    </g>
  );
}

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
  const idPrefix = useId().replace(/:/g, "");
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const { hash } = useLocation();
  // 예전 뽑기통 공유 링크(#chemi-gacha)도 이 지도로 내려온다.
  useEffect(() => {
    if (hash !== "#chemi-gacha" && hash !== "#chemi-map") return;
    const frame = requestAnimationFrame(() => section.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [hash, resultCode]);

  const own = Boolean(onInvite);
  const owner = nickname ? nickname + "님" : "나";
  const placed = friends.filter((friend) => friend.best_area);
  const byArea = Object.fromEntries(
    AREA_ORDER.map((area) => [area, placed.filter((friend) => friend.best_area === area)]),
  ) as Record<CompatibilityArea, Friend[]>;

  function selectFriend(friend: Friend, label: string) {
    trackEvent({ mapOwner, ...GA_EVENTS.MAP.FRIEND_CLICK, label });
    onSelectFriend(friend.result_code);
  }

  function openFriend(friend: Friend, area: CompatibilityArea) {
    trackEvent({ ...GA_EVENTS.MAP.FRIEND_OPEN, mapOwner, label: area });
    const style = AREAS[area];
    open({
      contents: (
        <div className="flex w-full flex-col items-center text-center">
          <div className="flex items-center gap-1.5">
            <img src={ownerImageUrl} alt="" className="size-[84px] object-contain" />
            <span className="text-gray-04 font-bold">×</span>
            <img src={friend.image_url} alt="" className="size-[84px] object-contain" />
          </div>
          <span
            className="mt-3 inline-flex items-center gap-1 rounded-[5px] py-0.5 pr-2 pl-1"
            style={{ backgroundColor: style.background, color: style.ink }}
          >
            <img src={style.icon} alt="" className="size-[22px] object-contain" />
            <Typography variant="me3" as="span">
              {style.name}
            </Typography>
          </span>
          <Typography variant="h2" className="mt-2 text-gray-09 break-keep">
            {nameOf(friend)}님은 {owner}의 {style.name}
          </Typography>
          <Typography variant="me2" className="mt-1 text-gray-07 break-keep">
            {style.description}
          </Typography>
        </div>
      ),
      confirmLabel: "둘의 케미 자세히 보기",
      onConfirm: () => {
        close();
        selectFriend(friend, "capsule");
      },
    });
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

  const lines: ReactNode[] = [];
  const nodes: ReactNode[] = [];
  // 고른 캡슐은 다른 캡슐에 가리지 않게 마지막에 그린다.
  let raised: ReactNode = null;
  for (const area of AREA_ORDER) {
    const style = AREAS[area];
    const list = byArea[area];
    if (!list.length) {
      // 빈 구역은 버튼 없이 물음표 자리만 둔다. 초대는 아래 버튼이 맡는다.
      const [x, y] = at(DIAGONAL[area], 104);
      nodes.push(
        <g key={area} aria-hidden="true">
          <line
            x1={CX}
            y1={CY}
            x2={x}
            y2={y}
            stroke="#d1d6db"
            strokeWidth={1.5}
            strokeDasharray="3 5"
          />
          <circle
            cx={x}
            cy={y}
            r={23}
            fill="#fff"
            stroke="#d1d6db"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          <text x={x} y={y + 7} textAnchor="middle" fontSize={20} fontWeight={700} fill="#b0b8c1">
            ?
          </text>
        </g>,
      );
      continue;
    }
    const shown = list.length > VISIBLE ? list.slice(0, VISIBLE - 1) : list;
    const r = radiusOf(shown.length);
    const positions = layout(area, shown, r);
    const zone: ReactNode[] = [];
    shown.forEach((friend, k) => {
      const [x, y] = positions[k];
      const bend = area === "conflict" || area === "care" ? -10 : 10;
      const lift = area === "distance" || area === "conflict" ? 10 : -10;
      lines.push(
        <path
          key={friend.result_code}
          d={`M${CX} ${CY} Q${(CX + x) / 2 + bend} ${(CY + y) / 2 + lift} ${x} ${y}`}
          fill="none"
          stroke={style.ink}
          strokeOpacity={0.55}
          strokeWidth={1 + ((strokeOf(friend.score) - 1) * r) / CAPSULE}
          strokeLinecap="round"
        />,
      );
      const capsule = (ghost: boolean) => (
        <Capsule
          key={friend.result_code}
          ghost={ghost}
          id={`${idPrefix}-${friend.result_code}${ghost ? "-top" : ""}`}
          x={x}
          y={y}
          friend={friend}
          area={area}
          r={r}
          active={active === friend.result_code}
          onActive={(on) =>
            setActive((current) =>
              on ? friend.result_code : current === friend.result_code ? null : current,
            )
          }
          onOpen={() => openFriend(friend, area)}
        />
      );
      // 진짜 캡슐은 자리를 지키고(옮기면 누르는 도중 클릭이 사라진다), 위에 그림만 한 번 더 그린다.
      zone.push(capsule(false));
      if (active === friend.result_code) raised = capsule(true);
    });
    // 겹칠 때는 케미가 좋은 친구가 위에 오게 점수 낮은 순으로 그린다.
    nodes.push(...zone.reverse());
    if (list.length > shown.length) {
      const [x, y] = at(DIAGONAL[area] + 34, 150);
      nodes.push(
        <g
          key={area + "-more"}
          role="button"
          tabIndex={0}
          aria-label={`${style.name} ${list.length}명 모두 보기`}
          className="cursor-pointer"
          onClick={() => openArea(area)}
          onKeyDown={onEnterOrSpace(() => openArea(area))}
        >
          <circle cx={x} cy={y} r={15} fill="#fff" />
          <text
            x={x}
            y={y + 4.5}
            textAnchor="middle"
            fontSize={12}
            fontWeight={700}
            fill={style.ink}
          >
            +{list.length - shown.length}
          </text>
        </g>,
      );
    }
  }

  return (
    <section
      ref={section}
      id="chemi-map"
      aria-label="장난감 지도"
      className="mx-auto w-full max-w-[440px] scroll-mt-[124px] px-5 py-8"
    >
      <div className="pb-5 [overflow-wrap:anywhere]">
        <SectionTitle
          title={(nickname ? nickname + "님의 " : "") + "장난감 지도"}
          subtitle={
            placed.length
              ? own
                ? "가까울수록, 선이 굵을수록 케미가 좋아요"
                : `${owner} 친구들이 모인 곳이에요`
              : "친구와 케미를 보면 이곳에 하나씩 모여요"
          }
        />
      </div>

      <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
        <Typography variant="me3" className="px-4 pt-3.5 text-right text-gray-07">
          친구 <strong className="text-gray-09">{placed.length}명</strong>
        </Typography>
        <svg
          viewBox={`0 ${-PAD} ${W} ${H + PAD * 2}`}
          className="block w-full px-2 pt-1 pb-3 font-sans tracking-[-0.4px]"
          role="group"
          aria-label={`${owner}의 친구 ${placed.length}명이 가장 잘 맞는 구역에 모여 있어요`}
        >
          {AREA_ORDER.map((area) => {
            const [qx, qy] = CORNER[area];
            const filled = byArea[area].length > 0;
            return (
              <rect
                key={area}
                x={qx + 2}
                y={qy + 2}
                width={HALF_W - 4}
                height={HALF_H - 4}
                rx={16}
                fill={filled ? AREAS[area].background : "#f9fafb"}
                stroke={filled ? "none" : "#d1d6db"}
                strokeWidth={1.5}
                strokeDasharray={filled ? undefined : "5 4"}
              />
            );
          })}
          {[110, 175].map((r) => (
            <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke="#fff" strokeWidth={2} />
          ))}
          {lines}
          {AREA_ORDER.map((area) => {
            const style = AREAS[area];
            const count = byArea[area].length;
            const left = area === "distance" || area === "pace";
            const top = area === "distance" || area === "conflict";
            const [qx, qy] = CORNER[area];
            // 아이콘·이름·인원을 한 묶음의 흰 뱃지로. 칸의 바깥 테두리에 반쯤 걸친다.
            return (
              <foreignObject
                key={area}
                x={qx + 14}
                y={(top ? qy + 2 : qy + HALF_H - 2) - PAD}
                width={HALF_W - 28}
                height={BADGE}
              >
                <div className={`flex h-full ${left ? "justify-start" : "justify-end"}`}>
                  <span
                    className="inline-flex h-full items-center gap-0.5 rounded-full border bg-white py-0.5 pr-2 pl-1 shadow-[0_2px_6px_rgba(0,0,0,0.06)] whitespace-nowrap"
                    style={{
                      borderColor: count ? style.capsule : "#d1d6db",
                      opacity: count ? 1 : 0.75,
                    }}
                  >
                    <img src={style.icon} alt="" className="size-4 object-contain" />
                    <span className="text-[11px] leading-none font-bold tracking-[-0.4px] text-gray-09">
                      {style.name}
                    </span>
                    <span
                      className="text-[10px] leading-none font-semibold"
                      style={{ color: count ? style.ink : "#8b95a1" }}
                    >
                      ({count}명)
                    </span>
                  </span>
                </div>
              </foreignObject>
            );
          })}
          {nodes}
          {/* 지도 주인도 친구들과 같은 캡슐 모양. 아래 반쪽은 Pakit 파랑. */}
          <defs>
            <clipPath id={idPrefix + "-me"}>
              <circle cx={CX} cy={CY} r={38} />
            </clipPath>
          </defs>
          <circle
            cx={CX}
            cy={CY}
            r={38}
            fill="#fff"
            style={{ filter: "drop-shadow(0 3px 8px rgba(0,0,0,.14))" }}
          />
          <g clipPath={`url(#${idPrefix}-me)`}>
            <image href={ownerImageUrl} x={CX - 27} y={CY - 36} width={54} height={54} />
            <path
              d={`M${CX - 38} ${CY + 10} Q${CX} ${CY + 19} ${CX + 38} ${CY + 10} V${CY + 38} H${CX - 38}Z`}
              fill="#0131ff"
            />
          </g>
          <circle cx={CX} cy={CY} r={37} fill="none" stroke="#fff" strokeWidth={2} />
          <text x={CX} y={CY + 31} textAnchor="middle" fontSize={13} fontWeight={700} fill="#fff">
            {own ? "나" : nickname.slice(0, 4) || "주인"}
          </text>
          {raised}
        </svg>
      </div>

      {onInvite && (
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            className="flex h-[54px] w-full items-center justify-center rounded-[10px] bg-main text-white transition-opacity hover:opacity-90 active:opacity-80"
            onClick={onInvite}
          >
            <Typography variant="sb2" as="span">
              내 지도에 친구 데려오기
            </Typography>
          </button>
          {placed.length > 0 && (
            <button
              type="button"
              className="flex h-[54px] w-full items-center justify-center rounded-[10px] border-[1.5px] border-main bg-white text-main transition-opacity hover:opacity-90 active:opacity-80"
              onClick={shareMap}
            >
              <Typography variant="sb2" as="span">
                내 장난감 지도 공유
              </Typography>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
