import type { Meta, StoryObj } from "@storybook/react-vite";
import RelationshipGuidePurchaseCard from "./RelationshipGuidePurchaseCard";

const meta = {
  title: "Compatibility/RelationshipGuidePurchaseCard",
  component: RelationshipGuidePurchaseCard,
  parameters: {
    layout: "padded",
  },
  args: {
    mineNickname: "지은",
    friendNickname: "선우",
    weakestDetail: {
      key: "conflict",
      score: 68,
      title: "서운함을 푸는 속도",
      label: "조금 맞춰가면 돼요",
      description: "지은님은 바로 확인해야 마음이 놓이고, 선우님은 생각을 정리할 시간이 필요해요.",
    },
    onPurchase: () => undefined,
    onRetestMine: () => undefined,
    onRequestFriendRetest: () => undefined,
  },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-[400px] bg-gray-00 p-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RelationshipGuidePurchaseCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongNicknames: Story = {
  args: {
    mineNickname: "사랑스러운테디베어",
    friendNickname: "빙글빙글팽이대장",
  },
};

export const MineLegacy: Story = {
  args: {
    mineIsLegacy: true,
  },
};

export const FriendLegacy: Story = {
  args: {
    friendIsLegacy: true,
  },
};

export const BothLegacy: Story = {
  args: {
    mineIsLegacy: true,
    friendIsLegacy: true,
  },
};

export const WeakestDistance: Story = {
  args: {
    weakestDetail: {
      key: "distance",
      score: 58,
      title: "우리 사이의 거리감",
      label: "조금 맞춰가면 돼요",
      description: "",
    },
  },
};

export const WeakestConflict: Story = {
  args: {
    weakestDetail: {
      key: "conflict",
      score: 62,
      title: "서운함을 푸는 속도",
      label: "조금 맞춰가면 돼요",
      description: "",
    },
  },
};

export const WeakestCare: Story = {
  args: {
    weakestDetail: {
      key: "care",
      score: 55,
      title: "마음을 주고받는 방식",
      label: "조금 맞춰가면 돼요",
      description: "",
    },
  },
};

export const WeakestPace: Story = {
  args: {
    weakestDetail: {
      key: "pace",
      score: 61,
      title: "함께 노는 방식",
      label: "조금 맞춰가면 돼요",
      description: "",
    },
  },
};

// 성별이 같으면 친구로 보고 장면을 바꾼다. 네 축을 한자리에서 보려고 따로 둔다.
const FRIEND_AXES = [
  { key: "distance", score: 57, title: "우리 사이의 거리감", label: "조금 맞춰가면 돼요" },
  { key: "conflict", score: 61, title: "서운함을 푸는 속도", label: "조금 맞춰가면 돼요" },
  { key: "care", score: 54, title: "마음을 주고받는 방식", label: "조금 맞춰가면 돼요" },
  { key: "pace", score: 60, title: "함께 노는 방식", label: "조금 맞춰가면 돼요" },
] as const;

export const FriendDistance: Story = {
  args: { relationshipKind: "friend", weakestDetail: { ...FRIEND_AXES[0], description: "" } },
};

export const FriendConflict: Story = {
  args: { relationshipKind: "friend", weakestDetail: { ...FRIEND_AXES[1], description: "" } },
};

export const FriendCare: Story = {
  args: { relationshipKind: "friend", weakestDetail: { ...FRIEND_AXES[2], description: "" } },
};

export const FriendPace: Story = {
  args: { relationshipKind: "friend", weakestDetail: { ...FRIEND_AXES[3], description: "" } },
};
