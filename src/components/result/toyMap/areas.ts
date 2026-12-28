import type { CompatibilityArea } from "@/types/compatibility";

type AreaStyle = {
  name: string;
  hint: string;
  /** 구역 바탕 위 글자와 선. */
  ink: string;
};

// 구역 이름은 화면 문구라 서버가 아니라 여기서 갖는다. 서버는 영역 키(best_area)만 내려준다.
// 안전지대는 임시 이름이다.
export const AREAS: Record<CompatibilityArea, AreaStyle> = {
  distance: {
    name: "안전지대",
    hint: "반년 만에 연락해도\n“야, 뭐 해?” 한마디면\n되는 친구는?",
    ink: "#B5497F",
  },
  conflict: {
    name: "대나무숲",
    hint: "“이건 너한테만 말할게”\n제일 먼저 떠오른 친구는?",
    ink: "#3F6A33",
  },
  care: {
    name: "내 편",
    hint: "“너 울었지?”\n목소리만 듣고도\n알아채는 친구는?",
    ink: "#8A5D26",
  },
  pace: {
    name: "도파민 메이트",
    hint: "“밥만 먹고 헤어지자”\n그래 놓고 밤새 노는\n친구는?",
    ink: "#6248B5",
  },
};

/** 지도에서 왼쪽 위부터 시계 방향. 서버의 동점 순서와도 같다. */
export const AREA_ORDER: CompatibilityArea[] = ["distance", "conflict", "care", "pace"];
