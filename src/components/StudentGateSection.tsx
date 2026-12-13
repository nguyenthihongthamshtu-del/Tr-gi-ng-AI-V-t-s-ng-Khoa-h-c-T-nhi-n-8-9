import { AlertCircle, ArrowRight, Check, Copy, LogOut, UserCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { apiRequest } from '../api/client';
import { GradeLevel, StudentDashboardPayload } from '../types';

interface StudentGateSectionProps {
  dashboard: StudentDashboardPayload | null;
  totalStats: {
    grade8Lessons: number;
    grade9Lessons: number;
    totalQuestions: number;
  };
  onAuthenticated: (token: string, dashboard: StudentDashboardPayload) => void;
  onLogout: () => void;
  onJumpToSection: (sectionId: string) => void;
}

interface EnterResponse {
  status: 'authenticated' | 'duplicate_detected';
  token?: string;
  dashboard?: StudentDashboardPayload;
  existingCount?: number;
  message?: string;
}

export function StudentGateSection({
  dashboard,
  totalStats,
  onAuthenticated,
  onLogout,
  onJumpToSection,
}: StudentGateSectionProps) {
  const [grade, setGrade] = useState<GradeLevel>(8);
  const [fullName, setFullName] = useState('');
  const [classRoom, setClassRoom] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Duplicate name handling state
  const [duplicateMessage, setDuplicateMessage] = useState('');
  const [resumeCode, setResumeCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const handleEnter = async (e: FormEvent, action?: 'create' | 'resume') => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<EnterResponse>('/api/students/enter', {
        method: 'POST',
        body: JSON.stringify({
          grade,
          fullName,
          classRoom,
          action,
          studentCode: action === 'resume' ? resumeCode : undefined,
        }),
      });

      if (res.status === 'duplicate_detected') {
        setDuplicateMessage(
          res.message ||
            'Đã có học sinh cùng họ tên trong khối lớp này. Em hãy chọn tạo hồ sơ mới hoặc nhập Mã học sinh để tiếp tục hồ sơ cũ.'
        );
      } else if (res.status === 'authenticated' && res.token && res.dashboard) {
        setDuplicateMessage('');
        setResumeCode('');
        onAuthenticated(res.token, res.dashboard);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng nhập học tập.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <section className="bg-gradient-to-b from-emerald-50/80 via-teal-50/30 to-white border-b border-emerald-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Title + Student Entry Card */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-emerald-700 tracking-wide mb-2">
                Trường THCS Hiệp Phước · Chương trình GDPT 2018 · Kết nối tri thức với cuộc sống
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight text-balance">
                Trợ giảng AI Vật sống – Khoa học Tự nhiên 8 & 9
              </h1>
              <p className="mt-3 text-slate-600 text-sm sm:text-base max-w-2xl leading-relaxed">
                Không gian học tập chuyên sâu phần Sinh học (Vật sống) giúp học sinh nắm vững lý thuyết, luyện tập đa dạng câu hỏi, làm bài kiểm tra định kỳ và trao đổi trực tiếp cùng Cô AI.
              </p>
            </div>

            {/* Active Student Card OR Entry Form */}
            {dashboard ? (
              <div className="bg-white border border-emerald-200 rounded-2xl p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 mb-1">
                      <UserCheck className="w-4 h-4" />
                      <span>Đang trong phiên học tập · Khối {dashboard.profile.grade}</span>
                      {dashboard.profile.classRoom && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Lớp {dashboard.profile.classRoom}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Xin chào, {dashboard.profile.fullName}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span>Mã hồ sơ riêng của em:</span>
                      <code className="font-mono font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {dashboard.profile.studentCode}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(dashboard.profile.studentCode)}
                        className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-medium cursor-pointer"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode ? 'Đã sao chép' : 'Lưu mã'}</span>
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Hãy ghi nhớ mã này để mở lại đúng hồ sơ nếu em đăng nhập trên thiết bị khác hoặc trùng tên bạn cùng khối.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Đổi học sinh</span>
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Bài đã học</p>
                    <p className="font-mono tabular-nums text-lg font-bold text-slate-900">
                      {dashboard.profile.completedLessonIds.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Câu hỏi AI</p>
                    <p className="font-mono tabular-nums text-lg font-bold text-emerald-700">
                      {dashboard.profile.aiQuestionCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Lượt ôn tập</p>
                    <p className="font-mono tabular-nums text-lg font-bold text-teal-700">
                      {dashboard.profile.practiceCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Điểm TB</p>
                    <p className="font-mono tabular-nums text-lg font-bold text-slate-900">
                      {dashboard.profile.averageScore !== null ? `${dashboard.profile.averageScore}/10` : 'Chưa có'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => onJumpToSection('bai-giang')}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Học bài giảng lớp {dashboard.profile.grade}
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToSection('tro-giang-ai')}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Hỏi Cô AI
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToSection('kiem-tra')}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Làm bài kiểm tra
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => handleEnter(e)}
                className="bg-white border border-emerald-200 rounded-2xl p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Bắt đầu học ngay (Không cần mật khẩu)
                  </h2>
                  <span className="text-xs text-slate-500">Dữ liệu học tập được lưu riêng cho từng học sinh</span>
                </div>

                {/* Step 1: Select Grade 8 or 9 */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    1. Chọn khối lớp của em
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setGrade(8);
                        setDuplicateMessage('');
                      }}
                      className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        grade === 8
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Khoa học Tự nhiên 8
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGrade(9);
                        setDuplicateMessage('');
                      }}
                      className={`py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        grade === 9
                          ? 'bg-teal-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Khoa học Tự nhiên 9
                    </button>
                  </div>
                </div>

                {/* Step 2: Name & Optional Class */}
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="student-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
                      2. Nhập họ và tên đầy đủ
                    </label>
                    <input
                      id="student-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setDuplicateMessage('');
                      }}
                      placeholder="Ví dụ: Nguyễn Minh Anh"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="student-classroom" className="block text-xs font-semibold text-slate-700 mb-1">
                      Lớp (tùy chọn)
                    </label>
                    <input
                      id="student-classroom"
                      type="text"
                      value={classRoom}
                      onChange={(e) => setClassRoom(e.target.value)}
                      placeholder={grade === 8 ? 'VD: 8A1' : 'VD: 9A2'}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 p-3 text-xs sm:text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Duplicate Name Protection Box */}
                {duplicateMessage ? (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
                    <p className="text-xs sm:text-sm font-medium text-amber-900">{duplicateMessage}</p>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={(e) => handleEnter(e, 'create')}
                        className="py-2.5 px-4 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                      >
                        Tạo hồ sơ mới (em là học sinh khác)
                      </button>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={resumeCode}
                          onChange={(e) => setResumeCode(e.target.value)}
                          placeholder={`Mã HS (VD: HP${grade}-1234)`}
                          className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <button
                          type="button"
                          disabled={loading || !resumeCode.trim()}
                          onClick={(e) => handleEnter(e, 'resume')}
                          className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-950 bg-amber-200 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          Mở hồ sơ
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <span>{loading ? 'Đang tạo hồ sơ...' : 'VÀO HỌC'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <span className="text-xs text-slate-500">
                      Phạm vi chuẩn: Chỉ KHTN 8 & 9 – Phần Vật sống
                    </span>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Right Column: Hero Biological Illustration */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="relative flex-1 min-h-[280px] rounded-2xl overflow-hidden border border-emerald-200 bg-gradient-to-br from-emerald-100 to-teal-50">
              <img
                src="/src/assets/images/hero_biology_lab_1797044333401.jpg"
                alt="Minh họa thế giới Vật sống Khoa học Tự nhiên 8 và 9"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:h-full"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-5 text-white">
                <p className="text-xs font-medium text-emerald-200">
                  Sinh học cơ thể người · Hệ sinh thái · Di truyền & Tiến hóa
                </p>
                <p className="font-display text-base font-bold mt-0.5">
                  Học trực quan theo sách Kết nối tri thức với cuộc sống
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip below hero split */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Bài giảng KHTN 8 (Vật sống)</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1">
              {totalStats.grade8Lessons} bài trọng tâm
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Bài giảng KHTN 9 (Vật sống)</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-teal-700 mt-1">
              {totalStats.grade9Lessons} bài trọng tâm
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Ngân hàng câu hỏi ôn tập</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
              {totalStats.totalQuestions} câu đa dạng
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Trợ giảng AI chuyên môn</p>
            <p className="font-display text-xl font-bold text-emerald-800 mt-1">
              Cô AI 24/7
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
