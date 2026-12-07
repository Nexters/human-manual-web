/**
 * 지금 켜야 할 시즌 테마를 고른다.
 *
 * 순수 표현 계층 전용이다. 결과 스냅샷에는 생성 시점의 image_url 이 그대로 저장되므로,
 * 시즌이 저장되는 데이터에 닿으면 과거 결과까지 바뀌거나 12월에 만든 결과가 영구히
 * 크리스마스로 굳는다. 그래서 여기서 고른 값은 화면을 칠하는 데에만 쓴다.
 */
export type Season = "xmas";

/** 시즌별 노출 기간(끝나는 날 포함). 해가 바뀌면 의도적으로 다시 열어야 한다. */
const SCHEDULE: Record<Season, { from: string; to: string }> = {
  xmas: { from: "2026-12-01", to: "2026-12-31" },
};

const SEASONS = Object.keys(SCHEDULE) as Season[];

function isSeason(value: string): value is Season {
  return (SEASONS as string[]).includes(value);
}

/** 로컬 자정에 시즌이 바뀌도록 UTC 가 아니라 기기 시계 기준으로 YYYY-MM-DD 를 만든다. */
function localDate(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function scheduledSeason(now: Date): Season | null {
  const date = localDate(now);
  return (
    SEASONS.find((season) => SCHEDULE[season].from <= date && date <= SCHEDULE[season].to) ?? null
  );
}

/**
 * 기본값은 꺼짐이고, 기간에 들어오면 켜진다.
 *
 * QA 때 기기 날짜를 바꾸지 않아도 되도록 수동 강제를 함께 지원한다. 우선순위는
 * 쿼리파라미터 > 환경변수(VITE_SEASON) > 기간이고, 시즌 이름이면 강제로 켜고
 * 그 밖의 값(`?season=off` 등)이면 강제로 끈다.
 */
export function activeSeason(now: Date = new Date()): Season | null {
  const query =
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("season");
  const forced = query || import.meta.env.VITE_SEASON;
  if (forced) return isSeason(forced) ? forced : null;
  return scheduledSeason(now);
}
