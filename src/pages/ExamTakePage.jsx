import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMatch, useNavigate, useParams } from "react-router-dom";
import { ExamRoomState } from "../components/exam/ExamRoomState";
import { ExamTakeView } from "../components/ExamTakeView";
import { useExamTimer } from "../hooks/useExamTimer";
import { useActivePartTracking } from "../hooks/useActivePartTracking";
import {
  getApiErrorMessage,
  getExam,
  setActivePart,
  startExam,
  submitExam,
} from "../services/api";
import { applyDisplayNumbers } from "../utils/examNumbering";
import { getExamCandidate, getExamStartedAt } from "../utils/examHeader";
import { exitFullscreenIfNeeded } from "../utils/fullscreen";
import {
  readMockDraft,
  removeMockDraft,
  writeMockDraft,
} from "../utils/mockDraft";
import { getServerRemainingMs } from "../utils/serverTime";
import { scrollExamQuestionIntoView } from "../utils/navigationScroll";

function getCurrentAccountId() {
  const profile = JSON.parse(localStorage.getItem("currentUser") || "null");
  const accountId =
    profile?.id ||
    profile?.userId ||
    profile?.studentId ||
    profile?.username ||
    profile?.userName;

  return accountId ? String(accountId) : "";
}

function getPracticeDraftKey(accountId, submissionId) {
  return `iceenglish:practice-draft:${encodeURIComponent(accountId)}:${encodeURIComponent(String(submissionId))}`;
}

function getPracticeTimerKey(accountId, submissionId) {
  return `iceenglish:practice-part-times:${encodeURIComponent(accountId)}:${encodeURIComponent(String(submissionId))}`;
}

export function ExamTakePage() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const isMockRoute = Boolean(useMatch("/thi-thu/:examId"));
  const [exam, setExam] = useState(null);
  const [partIndex, setPartIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [attemptUsed, setAttemptUsed] = useState(false);
  const [timerUnavailable, setTimerUnavailable] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [timerStorageContext, setTimerStorageContext] = useState(null);
  const [timerStorageWarning, setTimerStorageWarning] = useState("");
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [mockDraft, setMockDraft] = useState(null);
  const [examStartedAt, setExamStartedAt] = useState("");
  const [markedQuestions, setMarkedQuestions] = useState({});
  const [questionPositions, setQuestionPositions] = useState({});
  const timerDeadlineRef = useRef(null);
  const answersTouchedRef = useRef(false);
  const loadRequestRef = useRef(null);
  const submitInFlightRef = useRef(false);
  const saveDraftRef = useRef(null);
  const activePart = exam?.parts?.[partIndex];
  const activePartId = activePart?.id || activePart?.partId;
  const submissionIdForTracking = exam?.submissionId;
  const sendActivePart = useCallback(
    (partId) => setActivePart(submissionIdForTracking, partId),
    [submissionIdForTracking],
  );
  const { trackingError, trackingUnavailable, retryTracking } = useActivePartTracking(
    submissionIdForTracking ? activePartId : null,
    sendActivePart,
  );
  const activePartKey =
    activePart?.id || activePart?.partId || String(partIndex);
  const activeQuestionIndex = questionPositions[activePartKey] ?? 0;
  const questionRefs = useRef({});
  const { getPartTimes, partTimes, restorePartTimes } = useExamTimer(
    activePart?.id,
  );
  const candidate = useMemo(() => getExamCandidate(), []);
  const isMock =
    isMockRoute || String(exam?.mode || "").toUpperCase() === "MOCK";
  const isGeneralExam = !isMock;

  // timerDeadlineRef holds a performance.now() based deadline derived from the server's serverNow/expiresAt.
  useEffect(() => {
    if (!isMock || !mockDraft) return;
    const updateRemaining = () => {
      const remainingMs = timerDeadlineRef.current - performance.now();
      setRemainingSeconds(Math.max(0, Math.ceil(remainingMs / 1000)));
    };

    updateRemaining();
    const timerId = window.setInterval(updateRemaining, 250);
    return () => window.clearInterval(timerId);
  }, [isMock, mockDraft]);

  useEffect(() => {
    let active = true;
    if (
      !loadRequestRef.current ||
      loadRequestRef.current.examId !== examId ||
      loadRequestRef.current.isMockRoute !== isMockRoute
    ) {
      const request = (async () => {
        let accountId;
        let savedMock;
        if (isMockRoute) {
          accountId = getCurrentAccountId();
          if (!accountId)
            throw new Error(
              "Không xác định được tài khoản để lưu hoặc khôi phục lượt thi thử.",
            );
          savedMock = readMockDraft(localStorage, accountId, examId);
        }
        const submission = await startExam(examId);
        const receivedAt = performance.now();
        const submissionId =
          submission.submissionId ||
          submission.submission_id ||
          submission.submission?.id ||
          submission.id;

        if (!submissionId) {
          throw new Error(
            "Không thể bắt đầu bài thi lúc này. Vui lòng thử lại.",
          );
        }

        if (isMockRoute && (!Number.isFinite(Date.parse(submission.serverNow)) || !Number.isFinite(Date.parse(submission.expiresAt)))) {
          throw new Error("Không thể xác định thời hạn thi từ hệ thống. Vui lòng thử lại.");
        }
        const deadlineAt = isMockRoute ? receivedAt + getServerRemainingMs(submission) : null;

        // submissionId makes the backend return parts in this attempt's saved (possibly shuffled) order.
        const examDetail = await getExam(examId, submissionId);
        const loadedExam = {
          ...submission,
          ...examDetail,
          parts: applyDisplayNumbers(examDetail.parts),
          mode: submission.mode || examDetail.mode,
          submissionId,
        };
        const attemptStartedAt = getExamStartedAt(submission.startedAt);
        if (!isMockRoute) return { loadedExam, startedAt: attemptStartedAt };

        // A draft belongs to one attempt; if the server resumed a different one, start clean.
        const usableDraft =
          savedMock && String(savedMock.submissionId) === String(submissionId)
            ? savedMock
            : null;
        const expiresAtMs = Date.parse(submission.expiresAt);
        const draft = usableDraft
          ? {
              ...usableDraft,
              startedAt: attemptStartedAt,
              deadline: expiresAtMs,
            }
          : {
              version: 1,
              accountId: String(accountId),
              examId: String(examId),
              submissionId: String(submissionId),
              startedAt: attemptStartedAt,
              deadline: expiresAtMs,
              answers: {},
              partTimes: {},
            };
        writeMockDraft(localStorage, draft);
        return {
          loadedExam,
          draft,
          deadlineAt,
          restored: Boolean(usableDraft),
          startedAt: draft.startedAt,
        };
      })();
      loadRequestRef.current = { examId, isMockRoute, request };
    }

    loadRequestRef.current.request
      .then(({ loadedExam, draft, deadlineAt, restored, startedAt }) => {
        if (!active) return;
        setExamStartedAt(startedAt);
        if (draft) {
          setAnswers(draft.answers);
          restorePartTimes(draft.partTimes);
          timerDeadlineRef.current = deadlineAt;
          setMockDraft(draft);
          setRemainingSeconds(
            Math.max(0, Math.ceil((deadlineAt - performance.now()) / 1000)),
          );
          if (restored)
            setSaveStatus({
              error: false,
              message: "Đã khôi phục bài đang làm dở",
            });
        }
        setExam(loadedExam);
      })
      .catch((requestError) => {
        // Đề thi thử đã nộp, hoặc đã hết giờ khi học sinh rời đi.
        if (active && isMockRoute && requestError?.response?.status === 409)
          setAttemptUsed(true);
        if (active)
          setError(
            getApiErrorMessage(
              requestError,
              "Không thể bắt đầu hoặc khôi phục bài thi. Hãy kiểm tra kết nối và bộ nhớ trình duyệt.",
            ),
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [examId, isMockRoute, restorePartTimes]);

  useEffect(() => {
    if (!exam || !isGeneralExam || answersTouchedRef.current) return;

    try {
      const accountId = getCurrentAccountId();
      if (!accountId) {
        // oxlint-disable-next-line react-hooks/set-state-in-effect
        setSaveStatus({
          error: true,
          message: "Không xác định được tài khoản; chưa thể khôi phục bản lưu.",
        });
        return;
      }

      const submissionId = String(exam.submissionId);
      const questionIds = new Set(
        exam.parts.flatMap((part) =>
          part.questions.map((question) => String(question.id)),
        ),
      );
      const partIds = new Set(
        exam.parts
          .map((part) => String(part.id || part.partId))
          .filter(Boolean),
      );
      const savedDraft = localStorage.getItem(
        getPracticeDraftKey(accountId, submissionId),
      );
      let restoredAnswerCount = 0;

      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        if (
          draft?.version !== 1 ||
          draft.accountId !== accountId ||
          String(draft.submissionId) !== submissionId ||
          !draft.answers ||
          typeof draft.answers !== "object" ||
          Array.isArray(draft.answers)
        ) {
          setSaveStatus({
            error: true,
            message:
              "Bản lưu đáp án trên máy không hợp lệ nên chưa được khôi phục.",
          });
        } else {
          const restoredAnswers = Object.fromEntries(
            Object.entries(draft.answers).filter(
              ([questionId, answer]) =>
                questionIds.has(questionId) &&
                ["A", "B", "C", "D"].includes(answer),
            ),
          );
          restoredAnswerCount = Object.keys(restoredAnswers).length;
          setAnswers(restoredAnswers);
          setHasUnsavedChanges(false);
        }
      }

      let restoredTimes = {};
      const savedTimerData = localStorage.getItem(
        getPracticeTimerKey(accountId, submissionId),
      );
      if (savedTimerData) {
        const timerSnapshot = JSON.parse(savedTimerData);
        if (
          timerSnapshot?.version === 1 &&
          timerSnapshot.accountId === accountId &&
          String(timerSnapshot.submissionId) === submissionId &&
          timerSnapshot.partTimes &&
          typeof timerSnapshot.partTimes === "object" &&
          !Array.isArray(timerSnapshot.partTimes)
        ) {
          restoredTimes = Object.fromEntries(
            Object.entries(timerSnapshot.partTimes).filter(
              ([partId, seconds]) =>
                partIds.has(partId) && Number.isFinite(seconds) && seconds >= 0,
            ),
          );
        }
      }
      restorePartTimes(restoredTimes);
      setTimerStorageContext({ accountId, submissionId });
      if (savedDraft && restoredAnswerCount > 0) {
        setSaveStatus({
          error: false,
          message: `Đã khôi phục ${restoredAnswerCount} câu đã làm`,
        });
      }
    } catch {
      setTimerStorageWarning(
        "Không thể đọc hoặc khôi phục dữ liệu trên máy; thời gian Part chưa được khôi phục.",
      );
    }
  }, [exam, isGeneralExam, restorePartTimes]);

  useEffect(() => {
    if (!isGeneralExam || !timerStorageContext) return;

    try {
      localStorage.setItem(
        getPracticeTimerKey(
          timerStorageContext.accountId,
          timerStorageContext.submissionId,
        ),
        JSON.stringify({
          version: 1,
          ...timerStorageContext,
          partTimes,
          savedAt: new Date().toISOString(),
        }),
      );
      if (timerStorageWarning) {
        // oxlint-disable-next-line react-hooks/set-state-in-effect
        setTimerStorageWarning("");
      }
    } catch {
      if (!timerStorageWarning) {
        // oxlint-disable-next-line react-hooks/set-state-in-effect
        setTimerStorageWarning(
          "Không tự lưu được thời gian Part trên máy; hãy kiểm tra dung lượng hoặc quyền lưu trữ.",
        );
      }
    }
  }, [isGeneralExam, partTimes, timerStorageContext, timerStorageWarning]);

  const questionCount = useMemo(
    () =>
      exam?.parts?.reduce((total, part) => total + part.questions.length, 0) ||
      0,
    [exam],
  );
  const questionItems = useMemo(
    () =>
      exam?.parts?.flatMap((part, index) =>
        part.questions.map((question) => ({ ...question, partIndex: index })),
      ) || [],
    [exam],
  );
  const answeredCount = questionItems.filter(
    (question) => answers[question.id] != null,
  ).length;

  useEffect(() => {
    if (!activePart?.questions.length) return;
    const questionIndex = Math.min(
      activeQuestionIndex,
      activePart.questions.length - 1,
    );
    const questionId = activePart.questions[questionIndex]?.id;
    scrollExamQuestionIntoView(questionRefs.current[questionId]);
  }, [activePart, activeQuestionIndex]);

  function chooseAnswer(questionId, selectedOpt) {
    if (submitting || (isMock && !mockDraft)) return;
    answersTouchedRef.current = true;
    setAnswers((current) => ({ ...current, [questionId]: selectedOpt }));
    setHasUnsavedChanges(true);
  }

  function handleSaveDraft() {
    if (isMock) {
      if (!mockDraft || submitting) return;
      try {
        if (getCurrentAccountId() !== mockDraft.accountId) {
          throw new Error(
            "Tài khoản hiện tại đã thay đổi; không thể lưu lượt thi này.",
          );
        }
        const snapshot = {
          ...mockDraft,
          answers,
          partTimes: getPartTimes(),
          savedAt: new Date().toISOString(),
        };
        writeMockDraft(localStorage, snapshot);
        setMockDraft(snapshot);
        setHasUnsavedChanges(false);
        setSaveStatus({
          error: false,
          message: "Đã lưu trên máy này",
        });
      } catch (saveError) {
        setSaveStatus({
          error: true,
          message: getApiErrorMessage(
            saveError,
            "Không lưu được trên máy. Hãy kiểm tra bộ nhớ trình duyệt.",
          ),
        });
      }
      return;
    }

    const finalPartTimes = getPartTimes();
    try {
      const accountId = getCurrentAccountId();
      if (!accountId) {
        setSaveStatus({
          error: true,
          message: "Không xác định được tài khoản; chưa lưu được bài làm.",
        });
        return;
      }

      localStorage.setItem(
        getPracticeDraftKey(accountId, exam.submissionId),
        JSON.stringify({
          version: 1,
          accountId,
          submissionId: String(exam.submissionId),
          examId: String(examId),
          answers,
          partTimes: finalPartTimes,
          savedAt: new Date().toISOString(),
        }),
      );
      setHasUnsavedChanges(false);
      setSaveStatus({
        error: false,
        message: "Đã lưu trên máy này",
      });
      try {
        localStorage.setItem(
          getPracticeTimerKey(accountId, exam.submissionId),
          JSON.stringify({
            version: 1,
            accountId,
            submissionId: String(exam.submissionId),
            partTimes: finalPartTimes,
            savedAt: new Date().toISOString(),
          }),
        );
        setTimerStorageContext({
          accountId,
          submissionId: String(exam.submissionId),
        });
      } catch {
        setTimerStorageWarning(
          "Đáp án đã lưu, nhưng không lưu được thời gian Part trên máy.",
        );
      }
    } catch {
      setSaveStatus({
        error: true,
        message:
          "Không lưu được trên máy. Bộ nhớ có thể bị từ chối hoặc đã hết dung lượng.",
      });
    }
  }

  // Tự lưu sau khi chọn đáp án một nhịp, để lỡ tắt máy hay mất mạng vẫn còn bài.
  useEffect(() => {
    saveDraftRef.current = handleSaveDraft;
  });
  useEffect(() => {
    if (!hasUnsavedChanges || submitting) return undefined;
    const timerId = window.setTimeout(() => saveDraftRef.current(), 800);
    return () => window.clearTimeout(timerId);
  }, [answers, hasUnsavedChanges, submitting]);

  function toggleMark(questionId) {
    setMarkedQuestions((current) => ({
      ...current,
      [questionId]: !current[questionId],
    }));
  }

  function goToQuestion(nextPartIndex, questionIndex) {
    const part = exam.parts[nextPartIndex];
    if (!part?.questions.length) return;
    const partKey = part.id || part.partId || String(nextPartIndex);
    setQuestionPositions((current) => ({
      ...current,
      [partKey]: Math.min(questionIndex, part.questions.length - 1),
    }));
    setPartIndex(nextPartIndex);
  }

  function goToNextPart() {
    if (partIndex >= exam.parts.length - 1) return;
    const nextPartIndex = partIndex + 1;
    const nextPart = exam.parts[nextPartIndex];
    const nextPartKey = nextPart.id || nextPart.partId || String(nextPartIndex);
    const nextQuestionIndex = questionPositions[nextPartKey] ?? 0;
    goToQuestion(nextPartIndex, nextQuestionIndex);
  }

  function goToPreviousPart() {
    if (partIndex <= 0) return;
    const previousPartIndex = partIndex - 1;
    const previousPart = exam.parts[previousPartIndex];
    const previousPartKey =
      previousPart.id || previousPart.partId || String(previousPartIndex);
    const previousQuestionIndex = questionPositions[previousPartKey] ?? 0;
    goToQuestion(previousPartIndex, previousQuestionIndex);
  }

  const handleSubmit = useCallback(async () => {
    if (submitInFlightRef.current) return;
    if (isMock) {
      try {
        if (!mockDraft || getCurrentAccountId() !== mockDraft.accountId) {
          setError(
            "Tài khoản hiện tại đã thay đổi; không thể nộp lượt thi này.",
          );
          return;
        }
      } catch {
        setError(
          "Không thể xác minh tài khoản trên trình duyệt; chưa thể nộp bài.",
        );
        return;
      }
    }
    submitInFlightRef.current = true;
    setSubmitting(true);
    setError("");
    const payload = {
      submissionId: exam.submissionId,
      answers: Object.entries(answers).map(([questionId, selectedOpt]) => ({
        questionId,
        selectedOpt,
      })),
      exam_id: exam.examId || exam.exam_id || exam.id,
    };

    let result;
    try {
      result = await submitExam(payload);
      if (!result || typeof result !== "object")
        throw new Error("Chưa thể hiển thị kết quả bài thi. Vui lòng thử lại.");
    } catch (requestError) {
      if (requestError?.response?.status >= 500) setTimerUnavailable(true);
      setError(
        `${getApiErrorMessage(requestError, "Không thể xác nhận nộp bài.")} Bản lưu trên máy được giữ lại; hãy kiểm tra kết quả hoặc thử nộp lại.`,
      );
      submitInFlightRef.current = false;
      setSubmitting(false);
      return;
    }
    result = { ...result, resultMode: isMock ? "mock" : "practice" };

    const submissionWarnings = [];
    if (isGeneralExam) {
      try {
        const accountId = getCurrentAccountId();
        if (accountId) {
          localStorage.removeItem(
            getPracticeDraftKey(accountId, exam.submissionId),
          );
          localStorage.removeItem(
            getPracticeTimerKey(accountId, exam.submissionId),
          );
        }
      } catch {
        submissionWarnings.push(
          "Đã nộp bài nhưng không thể xóa toàn bộ dữ liệu lưu trên máy.",
        );
      }
    } else if (mockDraft) {
      try {
        removeMockDraft(localStorage, mockDraft.accountId, mockDraft.examId);
      } catch {
        submissionWarnings.push(
          "Đã nộp bài nhưng không thể xóa bản lưu thi thử trên máy.",
        );
      }
    }

    try {
      sessionStorage.setItem(
        `exam-result:${result.submissionId}`,
        JSON.stringify(result),
      );
    } catch {
      submissionWarnings.push(
        "Không thể lưu kết quả trong phiên trình duyệt; hãy giữ trang kết quả mở.",
      );
    }
    try {
      await exitFullscreenIfNeeded();
    } catch {
      submissionWarnings.push(
        "Đã nộp bài nhưng trình duyệt không thể thoát chế độ toàn màn hình.",
      );
    }
    navigate(`/ket-qua/${result.submissionId}`, {
      state: { result, submissionWarnings },
    });
  }, [answers, exam, isGeneralExam, isMock, mockDraft, navigate]);

  if (loading) return <ExamRoomState />;
  if (!exam || !activePart)
    return (
      <ExamRoomState
        backLabel={isMockRoute ? "Về danh sách thi thử" : "Về danh sách đề"}
        backTo={isMockRoute ? "/thi-thu" : "/luyen-de"}
        error={
          attemptUsed
            ? "Mỗi đề thi thử chỉ thi một lần, như thi thật. Bạn chọn đề khác để thi tiếp nhé."
            : error || "Đề này chưa có câu hỏi. Bạn chọn đề khác nhé."
        }
        onRetry={attemptUsed ? undefined : () => window.location.reload()}
        title={attemptUsed ? "Bạn đã dùng lượt thi đề này" : undefined}
      />
    );

  return (
    <ExamTakeView
      activePart={activePart}
      activePartKey={activePartKey}
      answers={answers}
      answeredCount={answeredCount}
      chooseAnswer={chooseAnswer}
      error={error}
      exam={exam}
      candidateName={candidate.fullName}
      candidateSbd={candidate.studentIrn}
      examStartedAt={examStartedAt}
      goToNextPart={goToNextPart}
      goToPreviousPart={goToPreviousPart}
      goToQuestion={goToQuestion}
      handleSaveDraft={handleSaveDraft}
      handleSubmit={handleSubmit}
      hasUnsavedChanges={hasUnsavedChanges}
      isGeneralExam={isGeneralExam}
      isMock={isMock}
      markedQuestions={markedQuestions}
      partIndex={partIndex}
      questionCount={questionCount}
      questionItems={questionItems}
      questionRefs={questionRefs}
      remainingSeconds={remainingSeconds}
      saveStatus={saveStatus}
      submitting={submitting}
      timerStorageWarning={timerStorageWarning}
      trackingError={trackingError}
      retryTracking={retryTracking}
      timerUnavailable={timerUnavailable || trackingUnavailable}
      toggleMark={toggleMark}
    />
  );
}
