import type { Season } from "@/lib/season";
import XmasDecor from "./XmasDecor";

/**
 * 시즌 장식을 그린다. 시즌이 없으면 아무것도 렌더링하지 않는다.
 *
 * 시즌을 추가할 때는 장식 컴포넌트 하나와 `src/styles/season-<이름>.css` 한 쌍을 만들고
 * 여기에 분기 한 줄만 더한다. 뺄 때는 그 두 파일과 분기를 지우면 끝난다.
 */
export default function SeasonDecor({ season }: { season: Season | null }) {
  if (season === "xmas") return <XmasDecor />;
  return null;
}
