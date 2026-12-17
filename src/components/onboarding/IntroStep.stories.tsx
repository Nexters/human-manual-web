import type { Meta, StoryObj } from "@storybook/react-vite";
import IntroStep from "./IntroStep";

const meta = {
  title: "Onboarding/IntroStep",
  component: IntroStep,
  args: {
    onNext: () => {},
  },
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof IntroStep>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Greeting: Story = {};

export const Invitation: Story = {
  args: { friendNickname: "지은" },
};
