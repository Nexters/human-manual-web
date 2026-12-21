import type {
  CompatibilityArea,
  CompatibilityRankingItemOutput as Friend,
} from "@/types/compatibility";

// 344 × 496 모눈종이에서 중앙으로부터의 거리로 자리를 정하고, 구역별로 반전한다.
export const CX = 172;
export const CY = 248;
export const VISIBLE = 40;

// 중심에서 바깥으로 펼쳐지는 스티커 자리. 좌표는 중심 기준이며 이름이 들어갈 세로 여백을 포함한다.
const spreads: Record<number, [number, number][]> = {
  2: [
    [47, 78],
    [122, 151],
  ],
  3: [
    [46, 68],
    [128, 95],
    [68, 170],
  ],
  4: [
    [44, 68],
    [128, 54],
    [55, 165],
    [129, 149],
  ],
  5: [
    [41, 72],
    [123, 40],
    [108, 113],
    [42, 170],
    [134, 183],
  ],
  6: [
    [38, 71],
    [121, 38],
    [57, 132],
    [128, 111],
    [34, 188],
    [115, 181],
  ],
  7: [
    [38, 69],
    [105, 33],
    [95, 103],
    [146, 78],
    [33, 166],
    [89, 181],
    [143, 160],
  ],
  8: [
    [32, 68],
    [92, 34],
    [143, 54],
    [83, 103],
    [137, 118],
    [32, 157],
    [82, 177],
    [139, 181],
  ],
  9: [
    [31, 65],
    [83, 31],
    [141, 43],
    [77, 94],
    [136, 108],
    [29, 127],
    [86, 156],
    [139, 175],
    [34, 187],
  ],
  10: [
    [30, 68],
    [79, 28],
    [139, 34],
    [87, 83],
    [136, 89],
    [31, 126],
    [80, 137],
    [141, 142],
    [31, 184],
    [109, 187],
  ],
};

export function layout(area: CompatibilityArea, friends: Friend[]) {
  const list = friends.slice(0, VISIBLE);
  const n = list.length;
  if (!n) return [];
  const right = area === "conflict" || area === "care";
  const below = area === "pace" || area === "care";
  const spread = spreads[n];
  if (spread) {
    const width = n <= 5 ? 67 : n <= 6 ? 60 : 49;
    const baseSize = n <= 5 ? 55 : n <= 6 ? 46 : n <= 8 ? 42 : 36;
    const sorted = [...spread].sort(([x, y], [u, v]) => Math.hypot(x, y) - Math.hypot(u, v));
    return list.map((friend, i) => {
      const [dx, dy] = sorted[i];
      return {
        friend,
        area,
        x: CX + (right ? dx : -dx),
        y: CY + (below ? dy : -dy),
        width,
        size: baseSize - Math.round((6 * i) / (n - 1)),
      };
    });
  }
  const columns = n <= 6 ? 2 : n <= 12 ? 3 : n <= 20 ? 4 : n <= 30 ? 5 : 6;
  const rows = Math.ceil(n / columns);
  const rowHeight = 202 / rows;
  const width = 162 / columns;
  const size = Math.min(57, width - 10, rowHeight - 16);
  const slots: { dx: number; dy: number; step: number; distance: number }[] = [];
  for (let row = 0; row < rows; row++) {
    // 중앙 스티커와 겹치는 줄만 안쪽 여백을 확보한다.
    const inset = row === 0 ? 46 : row * rowHeight < 46 ? 38 : 0;
    const count = Math.floor((n + row) / rows);
    for (let col = 0; col < count; col++) {
      const step = (162 - inset) / count;
      const dx = 6 + inset + step * (col + 0.5);
      const dy = 6 + (row + 0.5) * rowHeight;
      slots.push({ dx, dy, step, distance: Math.hypot(dx, dy) });
    }
  }
  slots.sort((a, b) => a.distance - b.distance);
  // API의 케미 점수 내림차순을 유지하고, 동점일 때도 같은 자리에 둔다.
  return list.map((friend, i) => {
    const { dx, dy, step } = slots[i];
    const distance = Math.min(138, Math.max(60, 60 + (95 - friend.score) * 2));
    return {
      friend,
      area,
      x: CX + (right ? 1 : -1) * (n === 1 ? distance : dx),
      y: CY + (below ? 1 : -1) * (n === 1 ? distance : dy),
      size: Math.min(size, step - 5),
      width: step - 1,
    };
  });
}
