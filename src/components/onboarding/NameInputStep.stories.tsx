import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import NameInputStep from "./NameInputStep";
import type { Gender } from "@/types/assessment";

const meta = {
  title: "Onboarding/NameInputStep",
  component: NameInputStep,
  args: {
    name: "",
    gender: null,
    onNameChange: () => {},
    onGenderChange: () => {},
    onNext: () => {},
  },
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof NameInputStep>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Filled: Story = {
  args: { name: "지은", gender: "여자" },
};

// 다음 버튼이 언제 열리는지 보려면 직접 눌러봐야 해서 상태를 들고 있는 스토리를 둔다.
export const Interactive: Story = {
  render: (args) => {
    const [name, setName] = useState(args.name);
    const [gender, setGender] = useState<Gender | null>(args.gender);
    return (
      <NameInputStep
        {...args}
        name={name}
        gender={gender}
        onNameChange={setName}
        onGenderChange={setGender}
      />
    );
  },
};
