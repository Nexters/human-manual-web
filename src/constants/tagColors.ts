// 태그 배지 색. 옅은 배경에 같은 계열의 진한 글자를 써서 작은 글씨의 대비를 확보한다.
// 분홍 → 보라 → 초록 → 살구 순으로, 결과 페이지의 파스텔 톤에 맞춘 낮은 채도만 쓴다.
// 글자색은 모두 자기 배경 위에서 대비 4.5:1을 넘는 값으로 골랐다.
// 핵심 특징 카드와 사용설명서 카드가 같은 톤을 써야 해서 여기 모은다.
// TODO: 백엔드에서 태그별 배경색/글자색 필드를 내려주면 feature.tag_bg_color,
// feature.tag_text_color로 교체
export const TAG_COLORS = [
  { bg: "#FBE4F0", text: "#B5497F" },
  { bg: "#EAE6FB", text: "#6248B5" },
  { bg: "#E6F2DE", text: "#3F6A33" },
  { bg: "#FCEFD9", text: "#8A5D26" },
] as const;
