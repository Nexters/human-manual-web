import type { RouteObject } from "react-router-dom";
import DevKitPage from "@/pages/DevKitPage";

// 개발 전용 검수 화면. 운영 빌드에서는 import.meta.env.DEV가 false로 치환되어
// 이 배열이 비고 DevKitPage 참조가 사라지므로, 번들에서 통째로 떨어져 나간다.
// (lazy + 동적 import로 하면 쓰이지 않아도 별도 청크로 남는다.)
export const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [{ path: "/dev/kit", element: <DevKitPage /> }]
  : [];
