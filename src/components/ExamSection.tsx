import { Award, CheckCircle2, Clock, FileCheck2, Play, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { Exam, ExamSubmission, GradeLevel, QuestionType } from '../types';

interface ExamWithCount extends Exam {
  questionCount?: number;
}

interface ExamQuestionClient {
  id: string;
  grade: GradeLevel;
  lessonId: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  difficulty: string;
}

interface ExamReviewItem {
  questionId: string;
  correctAnswer: string;
  explanation: string;
  isCorrect: boolean | null;
}

interface ExamSectionProps {
  exams: ExamWithCount[];
  submissions: ExamSubmission[];
  studentToken: string | null;
  studentGrade?: GradeLevel;
  onExamSubmitted: (submission: ExamSubmission) => void;
}

export function ExamSection({
  exams,
  submissions,
  studentToken,
  studentGrade,
  onExamSubmitted,
}: ExamSectionProps) {
  const [filterGrade, setFilterGrade] = useState<GradeLevel>(studentGrade || 8);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [examQuestions, setExamQuestions] = useState<ExamQuestionClient[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [loadingExam, setLoadingExam] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    submission: ExamSubmission;
    reviewDetails: ExamReviewItem[];
  } | null>(null);

  useEffect(() => {
    if (studentGrade) setFilterGrade(studentGrade);
  }, [studentGrade]);

  // Countdown timer
  useEffect(() => {
    if (!activeExam || result || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, result, secondsLeft]);

  // Auto submit when timer reaches 0
  useEffect(() => {
    if (activeExam && !result && secondsLeft === 0 && examQuestions.length > 0 && !submitting) {
      handleSubmitExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const startExam = async (examId: string) => {
    if (!studentToken) {
      setError('Vui lòng nhập Họ tên và nhấn VÀO HỌC ở đầu trang trước khi làm bài kiểm tra.');
      return;
    }
    setLoadingExam(true);
    setError('');
    setResult(null);
    try {
      const data = await apiRequest<{ exam: Exam; questions: ExamQuestionClient[] }>(
        `/api/exams/${examId}`,
        { token: studentToken }
      );
      setActiveExam(data.exam);
      setExamQuestions(data.questions);
      setAnswers({});
      setSecondsLeft(data.exam.durationMinutes * 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể mở đề kiểm tra.');
    } finally {
      setLoadingExam(false);
    }
  };

  const handleSubmitExam = async () => {
    if (!studentToken || !activeExam || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await apiRequest<{
        submission: ExamSubmission;
        reviewDetails: ExamReviewItem[];
      }>(`/api/exams/${activeExam.id}/submit`, {
        method: 'POST',
        token: studentToken,
        body: JSON.stringify({ answers }),
      });
      setResult(data);
      onExamSubmitted(data.submission);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nộp bài kiểm tra.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const visibleExams = exams.filter((e) => e.grade === filterGrade);
  const myGradeSubmissions = submissions.filter((s) => s.grade === filterGrade);

  return (
    <section id="kiem-tra" className="py-12 border-b border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 mb-1">
              Phần 3 · Đánh giá định kỳ & Chấm điểm tự động
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Kiểm tra đánh giá Vật sống
            </h2>
          </div>

          {!activeExam && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setFilterGrade(8)}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  filterGrade === 8 ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đề Lớp 8
              </button>
              <button
                type="button"
                onClick={() => setFilterGrade(9)}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  filterGrade === 9 ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đề Lớp 9
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="p-3.5 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        {/* Active Exam Runner */}
        {activeExam ? (
          <div className="bg-slate-50 border border-emerald-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 bg-white p-4 rounded-xl">
              <div>
                <p className="text-xs font-medium text-emerald-700">
                  Khối {activeExam.grade} · {activeExam.classLabel}
                </p>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  {activeExam.title}
                </h3>
              </div>

              <div className="flex items-center gap-3">
                {!result && (
                  <div
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border font-mono tabular-nums text-sm font-bold ${
                      secondsLeft <= 60
                        ? 'bg-rose-50 border-rose-300 text-rose-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    <Timer className="w-4 h-4" />
                    <span>{formatTimer(secondsLeft)}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActiveExam(null);
                    setResult(null);
                  }}
                  className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  {result ? 'Quay lại danh sách đề' : 'Thoát bài thi'}
                </button>
              </div>
            </div>

            {result && (
              <div className="bg-white border border-emerald-300 rounded-2xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-mono font-bold text-lg">
                      {result.submission.score}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-emerald-700">Kết quả bài kiểm tra</p>
                      <h4 className="font-display text-lg font-bold text-slate-900">
                        Điểm số: {result.submission.score} / 10 điểm
                      </h4>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Nộp lúc: {new Date(result.submission.submittedAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <p className="text-sm text-slate-700 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                  <span className="font-semibold">Nhận xét:</span> {result.submission.teacherComment}
                </p>
              </div>
            )}

            <div className="space-y-4">
              {examQuestions.map((q, idx) => {
                const review = result?.reviewDetails.find((r) => r.questionId === q.id);
                return (
                  <div key={q.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                    <p className="text-xs font-medium text-slate-500">
                      Câu {idx + 1} · {q.difficulty}
                    </p>
                    <p className="text-sm sm:text-base font-semibold text-slate-900">{q.prompt}</p>

                    {q.type === 'mcq' && q.options && (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const val = String(optIdx);
                          const selected = answers[q.id] === val;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={Boolean(result)}
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                              className={`text-left px-3.5 py-2.5 text-sm rounded-xl border transition-colors ${
                                selected
                                  ? 'bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold'
                                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <span className="font-mono font-bold mr-2">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {q.type === 'true_false' && (
                      <div className="flex gap-3">
                        {['Đúng', 'Sai'].map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            disabled={Boolean(result)}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: choice }))}
                            className={`px-5 py-2 text-sm font-semibold rounded-xl border transition-colors ${
                              answers[q.id] === choice
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {choice}
                          </button>
                        ))}
                      </div>
                    )}

                    {q.type === 'short_answer' && (
                      <input
                        type="text"
                        disabled={Boolean(result)}
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Nhập đáp án ngắn..."
                        className="w-full sm:max-w-md px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    )}

                    {q.type === 'essay' && (
                      <textarea
                        rows={3}
                        disabled={Boolean(result)}
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Trình bày câu trả lời tự luận..."
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    )}

                    {review && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm space-y-1">
                        <p className="font-semibold text-emerald-800">
                          Đáp án chuẩn:{' '}
                          {q.type === 'mcq' && q.options
                            ? `${String.fromCharCode(65 + Number(review.correctAnswer))}. ${q.options[Number(review.correctAnswer)] || ''}`
                            : review.correctAnswer}
                        </p>
                        <p className="text-slate-700">Giải thích: {review.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!result && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitExam}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>{submitting ? 'Đang chấm điểm...' : 'Nộp bài kiểm tra'}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Exam Cards */}
            <div className="lg:col-span-7 space-y-4">
              {visibleExams.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-2xl">
                  Giáo viên chưa giao đề kiểm tra nào cho Khối {filterGrade}.
                </div>
              ) : (
                visibleExams.map((exam) => (
                  <div
                    key={exam.id}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-teal-700">
                        {exam.classLabel} · Thời gian: {exam.durationMinutes} phút ·{' '}
                        {exam.questionCount ?? exam.questionIds.length} câu hỏi
                      </p>
                      <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                        {exam.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      disabled={loadingExam}
                      onClick={() => startExam(exam.id)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <Play className="w-4 h-4" />
                      <span>{loadingExam ? 'Đang mở...' : 'Bắt đầu làm bài'}</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Personal Gradebook Table for Selected Grade */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-700" />
                <h3 className="font-display font-bold text-base text-slate-900">
                  Bảng điểm cá nhân (Khối {filterGrade})
                </h3>
              </div>

              {!studentToken ? (
                <p className="text-xs text-slate-500">
                  Đăng nhập bằng Họ tên để xem kết quả kiểm tra riêng của em. (Học sinh không xem được điểm của bạn khác để đảm bảo bảo mật).
                </p>
              ) : myGradeSubmissions.length === 0 ? (
                <p className="text-xs text-slate-500">Em chưa hoàn thành bài kiểm tra nào ở Khối {filterGrade}.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myGradeSubmissions.map((sub) => (
                    <div key={sub.id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">{sub.examTitle}</p>
                        <span className="font-mono tabular-nums text-sm font-bold text-emerald-700">
                          {sub.score}/10
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{sub.teacherComment}</p>
                      <p className="text-xs text-slate-400 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(sub.submittedAt).toLocaleString('vi-VN')}</span>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
