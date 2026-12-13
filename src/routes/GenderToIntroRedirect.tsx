import { Navigate, useLocation } from "react-router-dom";

// 성별 입력은 소개 페이지의 바텀시트로 옮겼다. 예전 주소로 들어와도 소개부터 보여준다.
export default function GenderToIntroRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/compatibility/report/intro${search}`} replace />;
}
