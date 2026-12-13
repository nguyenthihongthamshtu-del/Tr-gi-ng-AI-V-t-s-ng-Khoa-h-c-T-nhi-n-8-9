import { BarChart3, CheckCircle2, History, User } from 'lucide-react';
import { Lesson, StudentDashboardPayload } from '../types';

interface StudentProfileSectionProps {
  dashboard: StudentDashboardPayload | null;
  lessons: Lesson[];
}

export function StudentProfileSection({ dashboard, lessons }: StudentProfileSectionProps) {
  if (!dashboard) {
    return (
      <section id="ho-so" className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center space-y-2">
            <User className="w-8 h-8 text-emerald-700 mx-auto" />
            <h2 className="font-display text-xl font-bold text-slate-900">
              Hồ sơ học tập & Tiến bộ cá nhân
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto">
              Nhập họ tên và chọn Lớp 8 hoặc Lớp 9 ở đầu trang để hệ thống tự động ghi nhận số câu hỏi AI, tiến độ từng bài học, kết quả luyện tập và điểm kiểm tra riêng của em.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const { profile, practiceAttempts, examSubmissions } = dashboard;
  const gradeLessons = lessons
    .filter((l) => l.grade === profile.grade)
    .sort((a, b) => a.lessonNumber - b.lessonNumber);
  const completedCount = gradeLessons.filter((l) => profile.completedLessonIds.includes(l.id)).length;
  const progressPercent = gradeLessons.length > 0 ? Math.round((completedCount / gradeLessons.length) * 100) : 0;

  return (
    <section id="ho-so" className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 mb-1">
              Hồ sơ riêng tư · Mã học sinh: {profile.studentCode}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Tiến độ học tập của {profile.fullName} (Lớp {profile.grade})
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Cập nhật gần nhất: {new Date(profile.lastActiveAt).toLocaleString('vi-VN')}
          </p>
        </div>

        {/* 5 KPI Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Khối lớp</p>
            <p className="font-display text-xl font-bold text-slate-900 mt-1">
              Lớp {profile.grade} {profile.classRoom ? `(${profile.classRoom})` : ''}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Số câu đã hỏi AI</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1">
              {profile.aiQuestionCount}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Số bài đã luyện</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-teal-700 mt-1">
              {profile.practiceCount}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Số bài kiểm tra</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
              {profile.examCount}
            </p>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
            <p className="text-xs text-emerald-800">Điểm trung bình</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-emerald-900 mt-1">
              {profile.averageScore !== null ? `${profile.averageScore}/10` : '—'}
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Progress per Lesson */}
          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-700" />
                <h3 className="font-display font-bold text-base text-slate-900">
                  Mức độ tiến bộ theo từng bài (KHTN {profile.grade})
                </h3>
              </div>
              <span className="font-mono tabular-nums text-xs font-bold text-emerald-800">
                {completedCount}/{gradeLessons.length} bài ({progressPercent}%)
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="space-y-2">
              {gradeLessons.map((lesson) => {
                const done = profile.completedLessonIds.includes(lesson.id);
                const lessonPractices = practiceAttempts.filter((p) => p.lessonId === lesson.id);
                const bestPractice =
                  lessonPractices.length > 0
                    ? Math.max(...lessonPractices.map((p) => p.scorePercent))
                    : null;

                return (
                  <div
                    key={lesson.id}
                    className="flex items-center justify-between gap-3 p-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${done ? 'text-emerald-600' : 'text-slate-300'}`}
                      />
                      <span className="truncate font-medium text-slate-800">{lesson.title}</span>
                    </div>
                    <span className="font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap shrink-0">
                      {bestPractice !== null ? `Ôn tập: ${bestPractice}%` : done ? 'Đã học' : 'Chưa học'}
                    </span>
                  </div>
                );
              })}
            </div>

            {profile.weakTopics.length > 0 && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
                <p className="text-xs font-bold text-amber-900 mb-1">Nội dung cần ôn tập thêm</p>
                <p className="text-xs text-amber-800">{profile.weakTopics.join(' · ')}</p>
              </div>
            )}
          </div>

          {/* Learning History */}
          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-teal-700" />
              <h3 className="font-display font-bold text-base text-slate-900">Lịch sử học tập gần đây</h3>
            </div>

            {practiceAttempts.length === 0 && examSubmissions.length === 0 ? (
              <p className="text-sm text-slate-500">
                Chưa có lượt ôn tập hoặc bài kiểm tra nào được ghi nhận. Hãy thử làm một bài ôn tập ở Phần 2 nhé!
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {examSubmissions.map((sub) => (
                  <div key={sub.id} className="p-3.5 bg-white border border-emerald-200 rounded-xl">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-700">Bài kiểm tra</span>
                      <span className="font-mono tabular-nums text-sm font-bold text-emerald-800">
                        {sub.score}/10 điểm
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">{sub.examTitle}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                ))}

                {practiceAttempts.map((att) => (
                  <div key={att.id} className="p-3.5 bg-white border border-slate-200 rounded-xl">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-teal-700">Tự luyện tập</span>
                      <span className="font-mono tabular-nums text-sm font-bold text-teal-800">
                        {att.correctCount}/{att.totalQuestions} ({att.scorePercent}%)
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">{att.lessonTitle}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(att.completedAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
