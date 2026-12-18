// 구역마다 그 이름을 대표하는 아이콘: 하트 방패, 대나무, 하트 퍼즐, 폭죽.
import distanceIcon from "@/assets/img/result/toyMap/distance.webp";
import conflictIcon from "@/assets/img/result/toyMap/conflict.webp";
import careIcon from "@/assets/img/result/toyMap/care.webp";
import paceIcon from "@/assets/img/result/toyMap/pace.webp";
import type { CompatibilityArea } from "@/types/compatibility";

type AreaStyle = {
  name: string;
  /** 친구 상세에서 이 구역 친구가 어떤 사람인지 한 줄로 말한다. */
  description: string;
  icon: string;
  /** 구역 바탕. 결과지 태그 색(constants/tagColors)의 파스텔과 같다. */
  background: string;
  /** 구역 바탕 위 글자와 선. */
  ink: string;
  /** 캡슐 아래 반쪽. 흰 이름이 올라가므로 바탕보다 진하다. */
  capsule: string;
};

// 구역 이름은 화면 문구라 서버가 아니라 여기서 갖는다. 서버는 영역 키(best_area)만 내려준다.
// 안전지대는 임시 이름이다.
export const AREAS: Record<CompatibilityArea, AreaStyle> = {
  distance: {
    name: "안전지대",
    description: "붙어 있든 떨어져 있든 마음 놓이는 사람",
    icon: distanceIcon,
    background: "#FBE4F0",
    ink: "#B5497F",
    capsule: "#ef769c",
  },
  conflict: {
    name: "대나무숲",
    description: "서운한 말도 편하게 꺼낼 수 있는 사람",
    icon: conflictIcon,
    background: "#E6F2DE",
    ink: "#3F6A33",
    capsule: "#74b45e",
  },
  care: {
    name: "내 편",
    description: "힘들 때 위로가 닿는 사람",
    icon: careIcon,
    background: "#FCEFD9",
    ink: "#8A5D26",
    capsule: "#eb9b4b",
  },
  pace: {
    name: "도파민 메이트",
    description: "같이 놀면 제일 신나는 사람",
    icon: paceIcon,
    background: "#EAE6FB",
    ink: "#6248B5",
    capsule: "#a489ea",
  },
};

/** 지도에서 왼쪽 위부터 시계 방향. 서버의 동점 순서와도 같다. */
export const AREA_ORDER: CompatibilityArea[] = ["distance", "conflict", "care", "pace"];
