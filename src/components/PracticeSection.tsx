import { CheckCircle2, ClipboardCheck, FileText, Download, HelpCircle, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { GradeLevel, Lesson, PracticeAttempt, QuestionType, StudyMaterial } from '../types';

interface PracticeQuestionClient {
  id: string;
  grade: GradeLevel;
  lessonId: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  difficulty: string;
}

interface GradedFeedback {
  questionId: string;
  isCorrect: boolean | null;
  correctAnswer: string;
  explanation: string;
}

interface PracticeSectionProps {
  lessons: Lesson[];
  materials: StudyMaterial[];
  studentToken: string | null;
  studentGrade?: GradeLevel;
  onPracticeSubmitted: (attempt: PracticeAttempt) => void;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Trắc nghiệm 4 lựa chọn',
  true_false: 'Đúng / Sai',
  short_answer: 'Trả lời ngắn',
  essay: 'Tự luận',
};

export function PracticeSection({
  lessons,
  materials,
  studentToken,
  studentGrade,
  onPracticeSubmitted,
}: PracticeSectionProps) {
  const [grade, setGrade] = useState<GradeLevel>(studentGrade || 8);
  const [lessonId, setLessonId] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [questions, setQuestions] = useState<PracticeQuestionClient[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, GradedFeedback>>({});
  const [summaryResult, setSummaryResult] = useState<PracticeAttempt | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (studentGrade) setGrade(studentGrade);
  }, [studentGrade]);

  const gradeLessons = lessons.filter((l) => l.grade === grade);
  const gradeMaterials = materials.filter((m) => m.grade === grade);

  const loadQuestions = async () => {
    if (!studentToken) {
      setQuestions([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        grade: String(grade),
        lessonId,
        type: typeFilter,
      });
      const data = await apiRequest<{ questions: PracticeQuestionClient[] }>(
        `/api/practice/questions?${qs.toString()}`,
        { token: studentToken }
      );
      setQuestions(data.questions);
      setAnswers({});
      setFeedbackMap({});
      setSummaryResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải ngân hàng câu hỏi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentToken, grade, lessonId, typeFilter]);

  const handleCheckOne = async (questionId: string) => {
    if (!studentToken) return;
    try {
      const res = await apiRequest<GradedFeedback>('/api/practice/check-one', {
        method: 'POST',
        token: studentToken,
        body: JSON.stringify({ questionId, answer: answers[questionId] || '' }),
      });
      setFeedbackMap((prev) => ({ ...prev, [questionId]: res }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kiểm tra câu hỏi.');
    }
  };

  const handleSubmitPractice = async () => {
    if (!studentToken) return;
    setSubmitting(true);
    setError('');
    try {
      const payloadAnswers: Record<string, string> = {};
      for (const q of questions) {
        if (answers[q.id] !== undefined) {
          payloadAnswers[q.id] = answers[q.id];
        }
      }
      const res = await apiRequest<{
        attempt: PracticeAttempt;
        gradedItems: GradedFeedback[];
      }>('/api/practice/submit', {
        method: 'POST',
        token: studentToken,
        body: JSON.stringify({
          grade,
          lessonId,
          answers: payloadAnswers,
        }),
      });
      const nextMap: Record<string, GradedFeedback> = {};
      for (const item of res.gradedItems) {
        nextMap[item.questionId] = item;
      }
      setFeedbackMap(nextMap);
      setSummaryResult(res.attempt);
      onPracticeSubmitted(res.attempt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể nộp bài luyện tập.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="on-tap" className="py-12 border-b border-slate-200 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-teal-700 mb-1">
              Phần 2 · Luyện tập theo từng bài & Tài liệu ôn tập
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Ôn tập Ngân hàng câu hỏi Vật sống
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setGrade(8);
                  setLessonId('all');
                }}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  grade === 8 ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lớp 8
              </button>
              <button
                type="button"
                onClick={() => {
                  setGrade(9);
                  setLessonId('all');
                }}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  grade === 9 ? 'bg-teal-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lớp 9
              </button>
            </div>
          </div>
        </div>

        {/* Study Materials Strip */}
        {gradeMaterials.length > 0 && (
          <div className="bg-white border border-emerald-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-700" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Tài liệu ôn tập Khối {grade} từ giáo viên
              </h3>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {gradeMaterials.map((mat) => (
                <div key={mat.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-teal-700">{mat.type}</p>
                      <h4 className="font-display font-bold text-sm text-slate-900">{mat.title}</h4>
                    </div>
                    {mat.fileUrl && (
                      <a
                        href={mat.fileUrl}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải tệp</span>
                      </a>
                    )}
                  </div>
                  {mat.description && <p className="text-xs text-slate-600">{mat.description}</p>}
                  {mat.content && (
                    <pre className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-3 whitespace-pre-wrap font-sans leading-relaxed">
                      {mat.content}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter Controls */}
        <div className="flex flex-wrap gap-3 bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Lọc theo bài học</label>
            <select
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">Tất cả bài học Lớp {grade}</option>
              {gradeLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Dạng câu hỏi</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">Tất cả 4 dạng câu hỏi</option>
              <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
              <option value="true_false">Đúng / Sai</option>
              <option value="short_answer">Trả lời ngắn</option>
              <option value="essay">Tự luận</option>
            </select>
          </div>
        </div>

        {!studentToken ? (
          <div className="bg-white border border-emerald-200 rounded-2xl p-8 text-center space-y-2">
            <HelpCircle className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="font-display font-bold text-slate-900">
              Vui lòng nhập Họ và tên và nhấn VÀO HỌC ở đầu trang để mở bài luyện tập cá nhân
            </p>
            <p className="text-sm text-slate-600">
              Kết quả luyện tập và nội dung cần củng cố sẽ được lưu riêng vào hồ sơ của em.
            </p>
          </div>
        ) : loading ? (
          <div className="p-8 text-center text-sm text-slate-500 bg-white border border-slate-200 rounded-2xl">
            Đang tải câu hỏi ôn tập...
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <div className="p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl">
                {error}
              </div>
            )}

            {summaryResult && (
              <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-700">Kết quả lượt tự luyện vừa nộp</p>
                  <p className="font-display text-xl font-bold text-slate-900 mt-0.5">
                    Đạt {summaryResult.correctCount}/{summaryResult.totalQuestions} câu ({summaryResult.scorePercent}%)
                  </p>
                  {summaryResult.weakTopics.length > 0 && (
                    <p className="text-xs text-slate-700 mt-1">
                      Nội dung cần xem lại: {summaryResult.weakTopics.join(', ')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={loadQuestions}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-800 bg-white border border-emerald-300 rounded-lg hover:bg-emerald-100 cursor-pointer"
                >
                  Làm lại lượt mới
                </button>
              </div>
            )}

            {questions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 bg-white border border-slate-200 rounded-2xl">
                Chưa có câu hỏi phù hợp với bộ lọc hiện tại.
              </div>
            ) : (
              questions.map((q, idx) => {
                const fb = feedbackMap[q.id];
                return (
                  <div key={q.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        Câu {idx + 1} · {TYPE_LABELS[q.type]} · Mức độ: {q.difficulty}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCheckOne(q.id)}
                        className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
                      >
                        Kiểm tra đáp án câu này
                      </button>
                    </div>

                    <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                      {q.prompt}
                    </p>

                    {/* Input Controls by Question Type */}
                    {q.type === 'mcq' && q.options && (
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const val = String(optIdx);
                          const selected = answers[q.id] === val;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                              className={`text-left px-3.5 py-2.5 text-sm rounded-xl border transition-colors cursor-pointer ${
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
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: choice }))}
                            className={`px-5 py-2 text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                              answers[q.id] === choice
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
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
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Nhập câu trả lời ngắn gọn..."
                        className="w-full sm:max-w-md px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    )}

                    {q.type === 'essay' && (
                      <textarea
                        rows={3}
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Trình bày câu trả lời tự luận của em..."
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    )}

                    {fb && (
                      <div
                        className={`p-3.5 rounded-xl border text-xs sm:text-sm space-y-1 ${
                          fb.isCorrect === true
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : fb.isCorrect === false
                              ? 'bg-rose-50 border-rose-200 text-rose-950'
                              : 'bg-teal-50 border-teal-200 text-teal-950'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          {fb.isCorrect === true && <CheckCircle2 className="w-4 h-4 text-emerald-700" />}
                          {fb.isCorrect === false && <XCircle className="w-4 h-4 text-rose-700" />}
                          <span>
                            {fb.isCorrect === true
                              ? 'Chính xác!'
                              : fb.isCorrect === false
                                ? `Chưa chính xác. Đáp án đúng: ${
                                    q.type === 'mcq' && q.options
                                      ? `${String.fromCharCode(65 + Number(fb.correctAnswer))}. ${q.options[Number(fb.correctAnswer)] || ''}`
                                      : fb.correctAnswer
                                  }`
                                : `Đáp án gợi ý chuẩn: ${fb.correctAnswer}`}
                          </span>
                        </div>
                        <p className="leading-relaxed">
                          <span className="font-semibold">Giải thích:</span> {fb.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {questions.length > 0 && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitPractice}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>{submitting ? 'Đang chấm bài...' : 'Nộp bài tự luyện & Lưu kết quả'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
