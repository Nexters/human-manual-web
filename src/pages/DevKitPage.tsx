import { useState } from "react";
import { apiClient } from "@/api/client";
import Hero from "@/components/result/hero";

/**
 * 개발 전용 — 결과 첫 화면을 장난감 16종에 대해 한 번에 훑어본다.
 *
 * 실제 Hero 컴포넌트를 그대로 쓰므로 배경·크기·지시선이 결과 페이지와 똑같이 나온다.
 * 상자와 도구는 위에서 골라 바꾼다(4 × 4 = 16번 바꾸면 256조합을 다 본 셈).
 * 라우터에는 개발 모드에서만 붙으므로 운영 번들에는 들어가지 않는다.
 */

const TOYS: { id: string; noun: string }[] = [
  { id: "spinning_top", noun: "팽이" },
  { id: "cube", noun: "큐브" },
  { id: "robot", noun: "로봇" },
  { id: "bulldozer", noun: "불도저" },
  { id: "helicopter", noun: "헬리콥터" },
  { id: "secret_box", noun: "비밀상자" },
  { id: "teddy_bear", noun: "테디베어" },
  { id: "train", noun: "기차" },
  { id: "teapot", noun: "티포트" },
  { id: "cookie", noun: "쿠크다스" },
  { id: "bed", noun: "침대" },
  { id: "kite", noun: "연" },
  { id: "xylophone", noun: "실로폰" },
  { id: "telescope", noun: "망원경" },
  { id: "toolbox", noun: "공구함" },
  { id: "rc_car", noun: "RC카" },
];

const BOXES = [
  { id: "fragile_box", name: "취급주의 상자" },
  { id: "minimal_box", name: "미니멀 상자" },
  { id: "matryoshka_box", name: "마트료시카 상자" },
  { id: "locked_box", name: "자물쇠 상자" },
];

const TOOLS = [
  { id: "glove", name: "장갑" },
  { id: "utility_knife", name: "커터칼" },
  { id: "magic_wand", name: "마술봉" },
  { id: "chainsaw", name: "전기톱" },
];

const asset = (folder: string, id: string) =>
  `${apiClient.defaults.baseURL ?? ""}/assets/${folder}/${id}.png`;

export default function DevKitPage() {
  const [box, setBox] = useState(BOXES[2]);
  const [tool, setTool] = useState(TOOLS[0]);

  const select = "rounded border border-gray-03 bg-white px-2 py-1 text-sm";

  return (
    <div className="bg-gray-00">
      <div className="sticky top-0 z-50 flex flex-wrap items-center gap-2 border-b border-gray-02 bg-white px-4 py-3">
        <span className="text-sm font-bold">키트 조합 검수</span>
        <select
          className={select}
          value={box.id}
          onChange={(e) => setBox(BOXES.find((b) => b.id === e.target.value) ?? BOXES[0])}
        >
          {BOXES.map((b) => (
            <option key={b.id} value={b.id}>
              포장 · {b.name}
            </option>
          ))}
        </select>
        <select
          className={select}
          value={tool.id}
          onChange={(e) => setTool(TOOLS.find((t) => t.id === e.target.value) ?? TOOLS[0])}
        >
          {TOOLS.map((t) => (
            <option key={t.id} value={t.id}>
              도구 · {t.name}
            </option>
          ))}
        </select>
        <span className="text-xs text-gray-05">장난감 {TOYS.length}종을 아래로 쭉 나열합니다</span>
      </div>

      {TOYS.map((item) => (
        <div key={item.id} className="border-b-8 border-gray-02">
          <div className="bg-gray-01 px-4 py-2 text-xs font-bold text-gray-07">
            {item.noun} · {item.id}
          </div>
          <Hero
            title={`${item.noun} 지은`}
            subtitle="옷 예쁘게 입고 플러팅 했다고 하는"
            badge="희귀도 3.2%"
            toy={{ imageUrl: asset("characters", item.id), name: item.noun }}
            packaging={{ imageUrl: asset("packaging_boxes", box.id), name: box.name }}
            openingTool={{ imageUrl: asset("opening_tools", tool.id), name: tool.name }}
          />
        </div>
      ))}
    </div>
  );
}
