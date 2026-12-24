import { createBrowserRouter, Navigate } from "react-router-dom";
import GenderToIntroRedirect from "@/routes/GenderToIntroRedirect";
import AppLayout from "@/layout/AppLayout";
import OnboardingPage from "@/pages/OnboardingPage";
import QuestionPage from "@/pages/QuestionPage";
import UnboxingPage from "@/pages/UnboxingPage";
import { PersonalCheckout, PersonalReport } from "@/pages/PersonalReport";
import ResultPage from "@/pages/ResultPage";
import CompatibilityPage from "@/pages/CompatibilityPage";
import RelationshipGuideCheckoutPage from "@/pages/RelationshipGuideCheckoutPage";
import RelationshipGuideIntroPage from "@/pages/RelationshipGuideIntroPage";
import RelationshipGuideSamplePage from "@/pages/RelationshipGuideSamplePage";
import TermsPage from "@/pages/TermsPage";
import PrivacyPage from "@/pages/PrivacyPage";
import RefundPolicyPage from "@/pages/RefundPolicyPage";
import KakaoPayCompletePage from "@/pages/KakaoPayCompletePage";

import AuthCompletePage from "@/pages/AuthCompletePage";
import SupportPage from "@/pages/SupportPage";
import MyArchivePage from "@/pages/MyArchivePage";
import PaymentHistoryPage from "@/pages/PaymentHistoryPage";
import { ReportSharePage } from "@/components/relationshipReport/ReportShare";
import SharedReportPage from "@/pages/SharedReportPage";
import PremiumReportPage from "@/pages/PremiumReportPage";
import { devRoutes } from "./devRoutes";

export const router = createBrowserRouter([
  { path: "/my/premium/:orderId/share", element: <ReportSharePage /> },
  {
    element: <AppLayout />,
    children: [
      { path: "/s/report", element: <SharedReportPage /> },
      { path: "/support", element: <SupportPage /> },
      { path: "/auth/complete", element: <AuthCompletePage /> },
      { path: "/load", element: <Navigate to="/my/results" replace /> },
      { path: "/my/results", element: <MyArchivePage tab="results" /> },
      { path: "/my/compatibilities", element: <MyArchivePage tab="compatibilities" /> },
      { path: "/my/payments", element: <PaymentHistoryPage /> },
      { path: "/my/premium", element: <PaymentHistoryPage kind="premium" /> },
      { path: "/my/premium/:orderId", element: <PremiumReportPage /> },
      ...devRoutes,
      { path: "/", element: <OnboardingPage /> },
      { path: "/test/:number", element: <QuestionPage /> },
      { path: "/unboxing", element: <UnboxingPage /> },
      { path: "/personal/sample", lazy: () => import("@/pages/PersonalSamplePage") },
      { path: "/result/:id/secret", element: <PersonalCheckout /> },
      { path: "/my/personal/:orderId", element: <PersonalReport /> },
      { path: "/result/:id", element: <ResultPage /> },
      { path: "/compatibility", element: <CompatibilityPage /> },
      { path: "/compatibility/checkout", element: <RelationshipGuideCheckoutPage /> },
      { path: "/compatibility/report/gender", element: <GenderToIntroRedirect /> },
      { path: "/compatibility/report/intro", element: <RelationshipGuideIntroPage /> },
      { path: "/compatibility/report/sample", element: <RelationshipGuideSamplePage /> },
      { path: "/payments/kakaopay/complete", element: <KakaoPayCompletePage /> },
      { path: "/terms", element: <TermsPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/refund-policy", element: <RefundPolicyPage /> },
      // 없는 주소로 들어오면 온보딩(첫 화면)으로 돌려보낸다.
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
