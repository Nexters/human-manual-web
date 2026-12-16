import type { Preview } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import "../src/index.css";

const preview: Preview = {
  // 라우터 링크를 쓰는 컴포넌트(예: SampleReportLink)도 스토리에서 렌더되도록 감싼다.
  // 페이지 스토리는 주소의 쿼리를 읽으므로 parameters.routerEntries 로 시작 주소를 준다.
  // 스토리가 직접 MemoryRouter 를 또 씌우면 라우터가 중첩돼 렌더가 깨진다.
  decorators: [
    (Story, context) => (
      <MemoryRouter initialEntries={(context.parameters.routerEntries as string[]) ?? ["/"]}>
        <Story />
      </MemoryRouter>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
