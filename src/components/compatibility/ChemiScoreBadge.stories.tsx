import type { Meta, StoryObj } from "@storybook/react-vite";
import ChemiScoreBadge from "./ChemiScoreBadge";

const meta = {
  title: "Compatibility/ChemiScoreBadge",
  component: ChemiScoreBadge,
  args: {
    score: 80,
  },
} satisfies Meta<typeof ChemiScoreBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LowScore: Story = {
  args: {
    score: 32,
  },
};
