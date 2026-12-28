import type { CompatibilityArea } from "@/types/compatibility";

type AreaStyle = {
  name: string;
  /** 구역 바탕 위 글자와 선. */
  ink: string;
};

// 구역 이름은 화면 문구라 서버가 아니라 여기서 갖는다. 서버는 영역 키(best_area)만 내려준다.
// 안전지대는 임시 이름이다.
export const AREAS: Record<CompatibilityArea, AreaStyle> = {
  distance: {
    name: "안전지대",
    ink: "#B5497F",
  },
  conflict: {
    name: "대나무숲",
    ink: "#3F6A33",
  },
  care: {
    name: "내 편",
    ink: "#8A5D26",
  },
  pace: {
    name: "도파민 메이트",
    ink: "#6248B5",
  },
};

/** 지도에서 왼쪽 위부터 시계 방향. 서버의 동점 순서와도 같다. */
export const AREA_ORDER: CompatibilityArea[] = ["distance", "conflict", "care", "pace"];
