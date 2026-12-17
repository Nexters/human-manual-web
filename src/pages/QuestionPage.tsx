import { useEffect, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import ActionQuestion from "@/components/question/ActionQuestion";
import CarouselChoiceQuestion from "@/components/question/CarouselChoiceQuestion";
import ChoiceQuestion from "@/components/question/ChoiceQuestion";
import IntegerQuestion from "@/components/question/IntegerQuestion";
import MbtiSelector from "@/components/question/MbtiSelector";
import QuestionCtaButton from "@/components/question/QuestionCtaButton";
import QuestionLayout from "@/components/question/QuestionLayout";
import ResetConfirmModal from "@/components/question/ResetConfirmModal";
import ScaleQuestion from "@/components/question/ScaleQuestion";
import Typography from "@/components/shared/Typography";
import { fillNickname, getQuestion, TOTAL_STEPS } from "@/constants/questions";
import { submitAssessment } from "@/api/assessment";
import { buildSubmission, SubmissionValidationError } from "@/api/submission";
import { useFriendNavigate } from "@/hooks/useFriendNavigate";
import { useFriendCode } from "@/hooks/useFriendCode";
import { appendFriendParam } from "@/lib/friendParam";
import {
  canEnterOrder,
  findFirstIncompleteOrder,
  toMbtiString,
  useTestStore,
} from "@/stores/testStore";
import { useMyResultStore } from "@/stores/myResultStore";
import { trackEvent, trackQuestion } from "@/lib/google-analytics";
import { trackMetaEvent } from "@/lib/meta-pixel";
import { GA_EVENTS } from "@/lib/google-analytics/event";

const parseOrder = (raw: string | undefined): number | null => {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

const QuestionPage = () => {
  const { number } = useParams();
  const navigate = useFriendNavigate();
  const friendCode = useFriendCode();

  const nickname = useTestStore((state) => state.nickname);
  const gender = useTestStore((state) => state.gender);
  const answers = useTestStore((state) => state.answers);
  const mbti = useTestStore((state) => state.mbti);
  const setAnswer = useTestStore((state) => state.setAnswer);
  const clearAnswer = useTestStore((state) => state.clearAnswer);
  const setMbtiAxis = useTestStore((state) => state.setMbtiAxis);
  const setResultCode = useTestStore((state) => state.setResultCode);
  // 진행 상태와 달리 reset() 에 지워지지 않는 별도 키에도 남긴다.
  const rememberResultCode = useMyResultStore((state) => state.setResultCode);
  const reset = useTestStore((state) => state.reset);

  const [resetOpen, setResetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [carousel, setCarousel] = useState({ questionId: "", index: 0 });

  const order = parseOrder(number);
  const advanceTimer = useRef<number | undefined>(undefined);
  // 선택 표시 중 뒤로 가거나 문항을 이동하면 이전 답변의 예약 이동을 취소한다.
  useEffect(() => {
    return () => window.clearTimeout(advanceTimer.current);
  }, [order, resetOpen, friendCode]);

  const question = order === null ? undefined : getQuestion(order);

  const canView = !!nickname && !!question && canEnterOrder(question.order, answers, mbti);
  const invited = !!friendCode;
  const lastView = useRef<string | null>(null);
  useEffect(() => {
    const view = canView && question ? `${question.order}:${invited}` : null;
    if (lastView.current === view) return;
    lastView.current = view;
    if (canView && question) {
      trackQuestion("question_view", question.questionId ?? "mbti", question.order, invited);
    }
  }, [canView, question, invited]);

  const pressed =
    question?.kind === "action" && answers[question.questionId] === question.pressValue;

  if (!nickname) {
    return <Navigate to={appendFriendParam("/", friendCode)} replace />;
  }

  if (order === null || !question || !canView) {
    return (
      <Navigate
        to={appendFriendParam(`/test/${findFirstIncompleteOrder(answers, mbti)}`, friendCode)}
        replace
      />
    );
  }

  const carouselIndex =
    carousel.questionId === question.questionId
      ? carousel.index
      : question.kind === "carousel"
        ? Math.max(
            0,
            question.options.findIndex((option) => option.value === answers[question.questionId]),
          )
        : 0;

  const maxOrder = findFirstIncompleteOrder(answers, mbti);
  const handleSeek = (next: number) => {
    if (next === order) return;
    navigate(`/test/${next}`, { replace: true });
  };

  const goNext = () => {
    if (order < TOTAL_STEPS && question.questionId) {
      trackQuestion("question_complete", question.questionId, order, invited);
      navigate(`/test/${order + 1}`);
    }
  };

  const goBack = () => {
    if (question.kind === "action" && pressed) {
      setAnswer(question.questionId, question.skipValue);
      return;
    }
    navigate(order > 1 ? `/test/${order - 1}` : "/");
  };

  const handleReset = () => {
    reset();
    setResetOpen(false);
    navigate("/test/1");
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const result = await submitAssessment(buildSubmission({ nickname, gender, answers, mbti }));
      trackQuestion("question_complete", "mbti", order, invited);
      trackEvent(GA_EVENTS.QUESTION.SUBMIT_COMPLETE);
      // 광고 최적화 목표로 쓸 핵심 전환. 이 신호가 없으면 Meta 는 "링크를 누르는 사람"
      // 까지만 찾아주고 "테스트를 끝내는 사람"은 못 찾는다.
      trackMetaEvent("CompleteRegistration");
      setResultCode(result.result_code);
      rememberResultCode(result.result_code);
      navigate("/unboxing");
    } catch (error) {
      trackEvent(GA_EVENTS.QUESTION.SUBMIT_FAIL);
      setSubmitError(
        error instanceof SubmissionValidationError
          ? error.reasons.join("\n")
          : "제출에 실패했어요. 잠시 후 다시 시도해주세요.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const rawTitle = question.kind === "action" && pressed ? question.pressedTitle : question.title;
  const title = fillNickname(rawTitle, nickname);

  const renderBody = () => {
    switch (question.kind) {
      case "choice":
        return (
          <ChoiceQuestion
            questionId={question.questionId}
            layout={question.layout}
            options={question.options}
            value={answers[question.questionId] as string | undefined}
            onChange={(value) => {
              setAnswer(question.questionId, value);
              window.clearTimeout(advanceTimer.current);
              advanceTimer.current = window.setTimeout(goNext, 220);
            }}
          />
        );
      case "carousel":
        return (
          <CarouselChoiceQuestion
            options={question.options}
            index={carouselIndex}
            onIndexChange={(next) => setCarousel({ questionId: question.questionId, index: next })}
          />
        );
      case "scale":
        return (
          <ScaleQuestion
            questionId={question.questionId}
            minLabel={question.minLabel}
            maxLabel={question.maxLabel}
            value={answers[question.questionId] as number | undefined}
            onChange={(value) => setAnswer(question.questionId, value)}
          />
        );
      case "integer":
        return (
          <IntegerQuestion
            questionId={question.questionId}
            value={answers[question.questionId] as number | undefined}
            onChange={(value) => {
              if (value === undefined) clearAnswer(question.questionId);
              else setAnswer(question.questionId, value);
            }}
          />
        );
      case "action":
        return (
          <ActionQuestion
            questionId={question.questionId}
            bubble={question.bubble}
            pressed={pressed}
            onPress={() => setAnswer(question.questionId, question.pressValue)}
          />
        );
      case "mbti":
        return <MbtiSelector value={mbti} onChange={setMbtiAxis} />;
    }
  };

  const renderFooter = () => {
    if (question.kind === "choice") return null;
    if (question.kind === "action") {
      return (
        <QuestionCtaButton
          onClick={() => {
            if (!pressed) setAnswer(question.questionId, question.skipValue);
            goNext();
          }}
        >
          {pressed ? question.nextLabel : question.skipLabel}
        </QuestionCtaButton>
      );
    }

    if (question.kind === "carousel") {
      const active = question.options[carouselIndex];
      return (
        <QuestionCtaButton
          tone={question.ctaTone ?? "main"}
          onClick={() => {
            setAnswer(question.questionId, active.value);
            goNext();
          }}
        >
          이 토키로 결정!
        </QuestionCtaButton>
      );
    }

    if (question.kind === "mbti") {
      return (
        <div>
          {submitError && (
            <Typography variant="me4" className="mb-2 whitespace-pre-line text-red-500">
              {submitError}
            </Typography>
          )}
          <QuestionCtaButton disabled={!toMbtiString(mbti) || submitting} onClick={handleSubmit}>
            {submitting ? "제출 중..." : "장난감 배송하기"}
          </QuestionCtaButton>
        </div>
      );
    }

    return (
      <QuestionCtaButton disabled={answers[question.questionId] === undefined} onClick={goNext}>
        다음
      </QuestionCtaButton>
    );
  };

  return (
    <>
      <QuestionLayout
        order={order}
        title={title}
        hint={question.kind === "scale" ? "원하는 위치를 누르거나 원을 움직여 보세요" : undefined}
        background={
          question.kind === "carousel"
            ? (question.background ?? "white")
            : question.kind === "choice"
              ? (question.background ?? "gray")
              : "gray"
        }
        titleAlign={
          question.kind === "mbti" || (question.kind === "action" && pressed) ? "center" : "left"
        }
        onSeek={handleSeek}
        maxOrder={maxOrder}
        onBack={goBack}
        onReset={() => setResetOpen(true)}
        footer={renderFooter()}
      >
        {renderBody()}
      </QuestionLayout>

      <ResetConfirmModal
        open={resetOpen}
        onCancel={() => setResetOpen(false)}
        onConfirm={handleReset}
      />
    </>
  );
};

export default QuestionPage;
