import type { Meta, StoryObj } from "@storybook/react-vite";
import GenderSheet from "./GenderSheet";
import { apiBaseURL } from "@/api/client";

const person = (
  nickname: string,
  noun: string,
  characterId: string,
  gender: "여자" | "남자" | null,
) => ({
  nickname,
  noun,
  image_url: `${apiBaseURL}/assets/characters/${characterId}.png`,
  gender,
});

// 시트는 #modal-root 에 그려진다. 스토리북에는 그 자리가 없어 미리 만들어 둔다.
if (!document.getElementById("modal-root")) {
  const root = document.createElement("div");
  root.id = "modal-root";
  document.body.appendChild(root);
}

const meta = {
  title: "RelationshipReport/GenderSheet",
  component: GenderSheet,
  args: {
    mine: person("지은", "팽이", "spinning-top", "여자"),
    friend: person("선우", "곰인형", "bear", "남자"),
    initial: null,
    onClose: () => {},
    onConfirm: () => {},
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof GenderSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 테스트에서 성별을 고른 두 사람. 성별은 켜진 채로 열리고 관계만 남는다. */
export const PrefilledFromTest: Story = {};

/** 성별을 묻기 전에 만들어진 결과. 아무것도 켜져 있지 않다. */
export const NothingKnownYet: Story = {
  args: {
    mine: person("지은", "팽이", "spinning-top", null),
    friend: person("선우", "곰인형", "bear", null),
  },
};
