import {
  AlertCircle,
  BarChart2,
  BookPlus,
  Bot,
  CheckCircle2,
  ClipboardList,
  Cloud,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  Flag,
  GraduationCap,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { apiRequest } from '../api/client';
import {
  auth,
  ensureAdminFirestoreDoc,
  firebaseConfig,
  signInAdminWithFirebaseEmail,
  signInAdminWithGoogle,
  signOutFirebase,
  subscribeFirebaseAuth,
  syncOverviewToFirestore,
  uploadMaterialToFirebaseStorage,
} from '../firebase';
import {
  AiChatMessage,
  AiReport,
  AiSystemConfig,
  Exam,
  ExamSubmission,
  GradeLevel,
  Lesson,
  PracticeAttempt,
  Question,
  QuestionType,
  StudentProfile,
  StudyMaterial,
} from '../types';

type AdminTab =
  | 'students'
  | 'lessons'
  | 'materials'
  | 'questions'
  | 'exams'
  | 'grades'
  | 'analytics'
  | 'ai_content'
  | 'gemini_config'
  | 'moderation';

interface AdminOverviewData {
  students: StudentProfile[];
  lessons: Lesson[];
  questions: Question[];
  materials: StudyMaterial[];
  exams: Exam[];
  submissions: ExamSubmission[];
  practiceAttempts: PracticeAttempt[];
  aiReports: AiReport[];
  aiConfig: AiSystemConfig;
  recentAiLogs: (AiChatMessage & { studentId: string; studentName: string; grade: GradeLevel })[];
  geminiConfigured: boolean;
}

interface AdminStatus {
  needsBootstrap: boolean;
  envConfigured: boolean;
  geminiConfigured: boolean;
  configuredEmail: string | null;
}

interface AdminDashboardProps {
  adminToken: string | null;
  adminEmail: string | null;
  onAdminAuthenticated: (token: string, email: string) => void;
  onAdminLogout: () => void;
  onPublicDataChanged: () => void;
}

const TAB_ITEMS: { id: AdminTab; label: string; icon: typeof Users }[] = [
  { id: 'students', label: '1. Quản lý học sinh', icon: Users },
  { id: 'lessons', label: '2. Đăng bài giảng', icon: BookPlus },
  { id: 'materials', label: '3. Tài liệu ôn tập', icon: FileText },
  { id: 'questions', label: '4. Ngân hàng câu hỏi', icon: ClipboardList },
  { id: 'exams', label: '5. Tạo & giao đề kiểm tra', icon: GraduationCap },
  { id: 'grades', label: '6. Quản lý điểm', icon: FileSpreadsheet },
  { id: 'analytics', label: '7. Thống kê hoạt động', icon: BarChart2 },
  { id: 'ai_content', label: '8. Quản lý nội dung AI', icon: Bot },
  { id: 'gemini_config', label: '9. Cấu hình Gemini API', icon: Cpu },
  { id: 'moderation', label: '10. Kiểm duyệt báo sai', icon: Flag },
];

export function AdminDashboard({
  adminToken,
  adminEmail,
  onAdminAuthenticated,
  onAdminLogout,
  onPublicDataChanged,
}: AdminDashboardProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [emailInput, setEmailInput] = useState('admin@thcshiepphuoc.edu.vn');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('students');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Tab 1: Students filter & print modal
  const [studentGradeFilter, setStudentGradeFilter] = useState<'all' | 8 | 9>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [printStudent, setPrintStudent] = useState<StudentProfile | null>(null);

  // Tab 2: Lesson editor
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonForm, setLessonForm] = useState({
    grade: 8 as GradeLevel,
    chapter: 'Chương VII: Sinh học cơ thể người',
    lessonNumber: 35,
    title: '',
    summary: '',
    theoryText: '',
    mindMapText: '',
    glossaryText: '',
    imageUrl: '',
    videoUrl: '',
  });

  // Tab 3: Study Material form
  const [matForm, setMatForm] = useState({
    grade: 8 as GradeLevel,
    title: '',
    description: '',
    type: 'Tóm tắt kiến thức' as StudyMaterial['type'],
    content: '',
    fileName: '',
    fileBase64: '',
  });

  // Tab 4: Question form
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qForm, setQForm] = useState({
    grade: 8 as GradeLevel,
    lessonId: '',
    type: 'mcq' as QuestionType,
    prompt: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctAnswer: '0',
    explanation: '',
    difficulty: 'Thông hiểu' as Question['difficulty'],
  });

  // Tab 5: Exam builder
  const [examForm, setExamForm] = useState({
    grade: 8 as GradeLevel,
    title: '',
    classLabel: 'Khối 8 (Toàn khối)',
    durationMinutes: 15,
    questionIds: [] as string[],
  });

  // Tab 6: Grade editing
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [subScoreEdit, setSubScoreEdit] = useState('');
  const [subCommentEdit, setSubCommentEdit] = useState('');

  // Tab 8: AI config
  const [aiForm, setAiForm] = useState<AiSystemConfig>({
    coAiPrompt: '',
    strictScopeGuard: true,
    allowImageAnalysis: true,
    modelName: 'gemini-4-hydrogen',
  });

  // Tab 9: Gemini live test & Firebase sync
  const [geminiTestResult, setGeminiTestResult] = useState<string>('');
  const [testingGemini, setTestingGemini] = useState(false);
  const [firebaseUserEmail, setFirebaseUserEmail] = useState<string | null>(auth.currentUser?.email ?? null);
  const [syncingFirestore, setSyncingFirestore] = useState(false);
  const [materialRawFile, setMaterialRawFile] = useState<File | null>(null);

  // Tab 10: Moderation correction
  const [correctionMap, setCorrectionMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsub = subscribeFirebaseAuth((user) => {
      setFirebaseUserEmail(user?.email ?? null);
    });
    return unsub;
  }, []);

  useEffect(() => {
    apiRequest<AdminStatus>('/api/admin/status')
      .then((res) => {
        setStatus(res);
        if (res.configuredEmail) setEmailInput(res.configuredEmail);
      })
      .catch(() => undefined);
  }, []);

  const loadOverview = async (tokenToUse: string) => {
    setLoadingData(true);
    setError('');
    try {
      const data = await apiRequest<AdminOverviewData>('/api/admin/overview', {
        token: tokenToUse,
      });
      setOverview(data);
      setAiForm(data.aiConfig);
      if (data.lessons.length > 0 && !qForm.lessonId) {
        const firstG8 = data.lessons.find((l) => l.grade === 8) || data.lessons[0];
        setQForm((prev) => ({ ...prev, lessonId: firstG8.id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (adminToken) {
      loadOverview(adminToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      // First try Firebase Auth Email/Password if enabled; if unavailable or using server admin, fall back to server auth
      try {
        const fbCred = await signInAdminWithFirebaseEmail(emailInput, passwordInput);
        const res = await apiRequest<{ token: string; email: string }>('/api/admin/firebase-login', {
          method: 'POST',
          body: JSON.stringify({ idToken: fbCred.idToken }),
        });
        await ensureAdminFirestoreDoc(fbCred.user);
        setPasswordInput('');
        onAdminAuthenticated(res.token, res.email);
        return;
      } catch {
        // Fallback to server-side scrypt admin auth when Email/Password provider isn't enabled in Firebase Console
      }

      const endpoint = status?.needsBootstrap ? '/api/admin/bootstrap' : '/api/admin/login';
      const res = await apiRequest<{ token: string; email: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      setPasswordInput('');
      onAdminAuthenticated(res.token, res.email);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Đăng nhập quản trị thất bại.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const { user, idToken } = await signInAdminWithGoogle();
      const res = await apiRequest<{ token: string; email: string }>('/api/admin/firebase-login', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });
      await ensureAdminFirestoreDoc(user);
      onAdminAuthenticated(res.token, res.email);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Không thể đăng nhập bằng Google Firebase Auth.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSyncFirestore = async () => {
    if (!overview) return;
    setSyncingFirestore(true);
    setError('');
    try {
      const count = await syncOverviewToFirestore(overview);
      showToast(`Đã đồng bộ ${count} bản ghi lên Cloud Firestore thành công!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đồng bộ lên Cloud Firestore.');
    } finally {
      setSyncingFirestore(false);
    }
  };

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  // ==================== EXCEL EXPORT ====================
  const handleExportStudentsExcel = () => {
    if (!overview) return;
    const rows = overview.students.map((s) => ({
      'Mã học sinh': s.studentCode,
      'Họ và tên': s.fullName,
      'Khối': `Lớp ${s.grade}`,
      'Lớp': s.classRoom || '',
      'Số bài đã học': s.completedLessonIds.length,
      'Số câu hỏi AI': s.aiQuestionCount,
      'Số lượt luyện tập': s.practiceCount,
      'Số bài kiểm tra': s.examCount,
      'Điểm trung bình': s.averageScore ?? '',
      'Nội dung còn yếu': s.weakTopics.join('; '),
      'Hoạt động gần nhất': new Date(s.lastActiveAt).toLocaleString('vi-VN'),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Hoc_sinh_KHTN');
    XLSX.writeFile(wb, `THCS_HiepPhuoc_HocSinh_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleExportGradesExcel = () => {
    if (!overview) return;
    const rows = overview.submissions.map((sub) => ({
      'Khối': `Lớp ${sub.grade}`,
      'Họ và tên': sub.studentName,
      'Đề kiểm tra': sub.examTitle,
      'Điểm số': sub.score,
      'Điểm trắc nghiệm': sub.objectiveScore,
      'Nhận xét giáo viên': sub.teacherComment,
      'Thời gian nộp': new Date(sub.submittedAt).toLocaleString('vi-VN'),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bang_diem');
    XLSX.writeFile(wb, `THCS_HiepPhuoc_BangDiem_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // ==================== LESSON HANDLERS ====================
  const handleSaveLesson = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setError('');

    const theorySections = [
      {
        heading: 'Kiến thức trọng tâm',
        points: lessonForm.theoryText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      },
    ];
    const mindMap = lessonForm.mindMapText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, i) => {
        const [title, rest] = line.split(':');
        return {
          id: `mm-${i}`,
          title: (title || 'Nhánh chính').trim(),
          children: (rest || '')
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean),
        };
      });
    const glossary = lessonForm.glossaryText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [term, def] = line.split(':');
        return { term: (term || '').trim(), definition: (def || '').trim() };
      })
      .filter((g) => g.term);

    const payload = {
      grade: lessonForm.grade,
      chapter: lessonForm.chapter,
      lessonNumber: lessonForm.lessonNumber,
      title: lessonForm.title,
      summary: lessonForm.summary,
      theorySections,
      mindMap,
      glossary,
      imageUrl: lessonForm.imageUrl,
      videoUrl: lessonForm.videoUrl,
    };

    try {
      if (editingLessonId) {
        await apiRequest(`/api/admin/lessons/${editingLessonId}`, {
          method: 'PUT',
          token: adminToken,
          body: JSON.stringify(payload),
        });
        showToast('Đã cập nhật bài giảng.');
      } else {
        await apiRequest('/api/admin/lessons', {
          method: 'POST',
          token: adminToken,
          body: JSON.stringify(payload),
        });
        showToast('Đã đăng bài giảng mới.');
      }
      setEditingLessonId(null);
      setLessonForm({
        grade: 8,
        chapter: 'Chương VII: Sinh học cơ thể người',
        lessonNumber: 35,
        title: '',
        summary: '',
        theoryText: '',
        mindMapText: '',
        glossaryText: '',
        imageUrl: '',
        videoUrl: '',
      });
      await loadOverview(adminToken);
      onPublicDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu bài giảng.');
    }
  };

  const startEditLesson = (l: Lesson) => {
    setEditingLessonId(l.id);
    setLessonForm({
      grade: l.grade,
      chapter: l.chapter,
      lessonNumber: l.lessonNumber,
      title: l.title,
      summary: l.summary,
      theoryText: l.theorySections.flatMap((s) => s.points).join('\n'),
      mindMapText: l.mindMap.map((m) => `${m.title}: ${m.children.join(', ')}`).join('\n'),
      glossaryText: l.glossary.map((g) => `${g.term}: ${g.definition}`).join('\n'),
      imageUrl: l.imageUrl || '',
      videoUrl: l.videoUrl || '',
    });
  };

  // ==================== MATERIAL HANDLERS ====================
  const handleMaterialFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Kích thước tệp đính kèm tối đa 5MB.');
      return;
    }
    setMaterialRawFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMatForm((prev) => ({
          ...prev,
          fileName: file.name,
          fileBase64: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMaterial = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      let externalFileUrl: string | undefined;
      let uploadedFileName = matForm.fileName;

      // Upload directly to Firebase Storage when authenticated via Firebase Auth
      if (materialRawFile && auth.currentUser) {
        try {
          const uploaded = await uploadMaterialToFirebaseStorage(materialRawFile);
          externalFileUrl = uploaded.fileUrl;
          uploadedFileName = uploaded.fileName;
        } catch {
          // Fallback to server upload if Firebase Storage bucket rules require activation
        }
      }

      await apiRequest('/api/admin/materials', {
        method: 'POST',
        token: adminToken,
        body: JSON.stringify({
          ...matForm,
          fileName: uploadedFileName,
          externalFileUrl,
          fileBase64: externalFileUrl ? undefined : matForm.fileBase64,
        }),
      });
      setMaterialRawFile(null);
      setMatForm({
        grade: 8,
        title: '',
        description: '',
        type: 'Tóm tắt kiến thức',
        content: '',
        fileName: '',
        fileBase64: '',
      });
      showToast(
        externalFileUrl
          ? 'Đã tải tệp lên Firebase Storage và đăng tài liệu ôn tập.'
          : 'Đã đăng tài liệu ôn tập.'
      );
      await loadOverview(adminToken);
      onPublicDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng tài liệu.');
    }
  };

  // ==================== QUESTION HANDLERS ====================
  const handleSaveQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const payload = {
      grade: qForm.grade,
      lessonId: qForm.lessonId,
      type: qForm.type,
      prompt: qForm.prompt,
      options: qForm.type === 'mcq' ? [qForm.optA, qForm.optB, qForm.optC, qForm.optD] : undefined,
      correctAnswer: qForm.correctAnswer,
      explanation: qForm.explanation,
      difficulty: qForm.difficulty,
    };
    try {
      if (editingQuestionId) {
        await apiRequest(`/api/admin/questions/${editingQuestionId}`, {
          method: 'PUT',
          token: adminToken,
          body: JSON.stringify(payload),
        });
        showToast('Đã cập nhật câu hỏi.');
      } else {
        await apiRequest('/api/admin/questions', {
          method: 'POST',
          token: adminToken,
          body: JSON.stringify(payload),
        });
        showToast('Đã thêm câu hỏi vào ngân hàng.');
      }
      setEditingQuestionId(null);
      setQForm((prev) => ({
        ...prev,
        prompt: '',
        optA: '',
        optB: '',
        optC: '',
        optD: '',
        correctAnswer: prev.type === 'mcq' ? '0' : prev.type === 'true_false' ? 'Đúng' : '',
        explanation: '',
      }));
      await loadOverview(adminToken);
      onPublicDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu câu hỏi.');
    }
  };

  // ==================== EXAM HANDLERS ====================
  const handleCreateExam = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      await apiRequest('/api/admin/exams', {
        method: 'POST',
        token: adminToken,
        body: JSON.stringify({ ...examForm, isPublished: true }),
      });
      setExamForm({
        grade: 8,
        title: '',
        classLabel: 'Khối 8 (Toàn khối)',
        durationMinutes: 15,
        questionIds: [],
      });
      showToast('Đã tạo và giao đề kiểm tra thành công.');
      await loadOverview(adminToken);
      onPublicDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo đề kiểm tra.');
    }
  };

  // ==================== UN-AUTHENTICATED ADMIN LOGIN GATE ====================
  if (!adminToken) {
    return (
      <section className="min-h-[75vh] bg-slate-50 py-14 px-4">
        <div className="max-w-md mx-auto bg-white border border-emerald-200 rounded-2xl p-7 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {status?.needsBootstrap ? 'Thiết lập Quản trị viên lần đầu' : 'Đăng nhập Quản trị viên'}
              </h1>
              <p className="text-xs text-slate-500">
                Xác thực máy chủ · Chỉ dành cho Giáo viên Trường THCS Hiệp Phước
              </p>
            </div>
          </div>

          {status?.needsBootstrap && (
            <div className="p-3.5 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl leading-relaxed">
              Hệ thống chưa có mật khẩu Quản trị viên trong biến môi trường. Thầy/Cô hãy thiết lập Email và Mật khẩu quản trị lần đầu tại đây để khóa quyền truy cập.
            </div>
          )}

          {authError && (
            <div className="flex items-start gap-2 p-3 text-xs sm:text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email giáo viên</label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Nhập mật khẩu quản trị (ít nhất 6 ký tự)"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 px-4 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              {authLoading
                ? 'Đang xác thực...'
                : status?.needsBootstrap
                  ? 'Khởi tạo tài khoản & Đăng nhập'
                  : 'Đăng nhập bằng Email & Mật khẩu'}
            </button>
          </form>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-slate-400">hoặc dùng Firebase Authentication</span>
            </div>
          </div>

          <button
            type="button"
            disabled={authLoading}
            onClick={handleGoogleAdminLogin}
            className="w-full py-2.5 px-4 text-sm font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
          >
            Đăng nhập Google Quản trị (Firebase Auth)
          </button>
        </div>
      </section>
    );
  }

  // ==================== AUTHENTICATED ADMIN DASHBOARD ====================
  const filteredStudents = (overview?.students || []).filter((s) => {
    if (studentGradeFilter !== 'all' && s.grade !== studentGradeFilter) return false;
    if (
      studentSearch.trim() &&
      !s.fullName.toLowerCase().includes(studentSearch.toLowerCase()) &&
      !s.studentCode.toLowerCase().includes(studentSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  // Aggregate weak topics across students
  const weakTopicStats = (() => {
    const counts = new Map<string, number>();
    for (const s of overview?.students || []) {
      for (const topic of s.weakTopics) {
        counts.set(topic, (counts.get(topic) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  })();

  return (
    <section className="min-h-screen bg-slate-50 py-8">
      {/* Printable Report Card View */}
      {printStudent && (
        <div className="print-only hidden p-8 bg-white text-slate-900">
          <div className="border-b-2 border-emerald-700 pb-4 mb-6 flex justify-between items-start">
            <div>
              <p className="text-xs font-bold uppercase text-emerald-800">Phòng GD&ĐT · Trường THCS Hiệp Phước</p>
              <h1 className="text-2xl font-bold mt-1">PHIẾU NHẬN XÉT HỌC TẬP KHOA HỌC TỰ NHIÊN (VẬT SỐNG)</h1>
            </div>
            <p className="text-xs">Ngày in: {new Date().toLocaleDateString('vi-VN')}</p>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
            <p><strong>Họ và tên học sinh:</strong> {printStudent.fullName}</p>
            <p><strong>Mã học sinh:</strong> {printStudent.studentCode}</p>
            <p><strong>Khối / Lớp:</strong> Lớp {printStudent.grade} {printStudent.classRoom || ''}</p>
            <p><strong>Điểm trung bình:</strong> {printStudent.averageScore ?? 'Chưa có'}/10</p>
            <p><strong>Số bài giảng đã hoàn thành:</strong> {printStudent.completedLessonIds.length} bài</p>
            <p><strong>Số câu hỏi Trợ giảng AI:</strong> {printStudent.aiQuestionCount} câu</p>
          </div>
          <div className="mb-6 text-sm">
            <p className="font-bold mb-1">Nội dung kiến thức cần củng cố:</p>
            <p>{printStudent.weakTopics.length > 0 ? printStudent.weakTopics.join(', ') : 'Học sinh nắm vững các nội dung đã ôn tập.'}</p>
          </div>
          <div className="mt-12 flex justify-end text-sm">
            <div className="text-center">
              <p className="font-bold">Giáo viên bộ môn</p>
              <p className="text-xs text-slate-500 mt-10">(Ký và ghi rõ họ tên)</p>
            </div>
          </div>
        </div>
      )}

      <div className="no-print max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Admin Header */}
        <div className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                Bảng điều khiển Quản trị viên – THCS Hiệp Phước
              </h1>
              <p className="text-xs text-slate-500">
                Đang đăng nhập: {adminEmail} · Firebase:{' '}
                {firebaseUserEmail ? `Đã kết nối (${firebaseUserEmail})` : 'Chưa liên kết phiên Google/Firebase'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {firebaseUserEmail ? (
              <button
                type="button"
                disabled={syncingFirestore}
                onClick={handleSyncFirestore}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Cloud className="w-4 h-4" />
                <span>{syncingFirestore ? 'Đang đồng bộ...' : 'Đồng bộ Cloud Firestore'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleAdminLogin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg cursor-pointer"
              >
                <Cloud className="w-4 h-4" />
                <span>Kết nối Google Firebase</span>
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await signOutFirebase().catch(() => undefined);
                onAdminLogout();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất Quản trị</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="p-3.5 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="p-3.5 text-sm text-rose-900 bg-rose-50 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* 10-Module Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-3 space-y-1">
            {TAB_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const pendingCount =
                item.id === 'moderation'
                  ? (overview?.aiReports || []).filter((r) => r.status === 'pending').length
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs sm:text-sm rounded-xl transition-colors text-left cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white font-semibold'
                      : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {pendingCount > 0 && (
                    <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-rose-600 text-white">
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Main Admin Workspace */}
          <div className="lg:col-span-9 bg-white border border-slate-200 rounded-2xl p-6">
            {loadingData && !overview ? (
              <p className="text-sm text-slate-500">Đang tải dữ liệu hệ thống...</p>
            ) : (
              <>
                {/* 1. QUẢN LÝ HỌC SINH */}
                {activeTab === 'students' && overview && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        Quản lý học sinh ({filteredStudents.length})
                      </h2>
                      <button
                        type="button"
                        onClick={handleExportStudentsExcel}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Xuất dữ liệu Excel (.xlsx)</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Tìm theo tên hoặc mã học sinh..."
                        className="flex-1 min-w-[200px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <select
                        value={studentGradeFilter}
                        onChange={(e) =>
                          setStudentGradeFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as 8 | 9))
                        }
                        className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="all">Tất cả khối 8 & 9</option>
                        <option value="8">Khối 8</option>
                        <option value="9">Khối 9</option>
                      </select>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="p-3">Học sinh</th>
                            <th className="p-3">Khối</th>
                            <th className="p-3">Hỏi AI</th>
                            <th className="p-3">Luyện / Thi</th>
                            <th className="p-3">Điểm TB</th>
                            <th className="p-3">Nội dung còn yếu</th>
                            <th className="p-3 text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredStudents.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="p-6 text-center text-slate-500">
                                Chưa có học sinh nào tham gia học tập.
                              </td>
                            </tr>
                          ) : (
                            filteredStudents.map((s) => (
                              <tr key={s.id} className="hover:bg-slate-50/70">
                                <td className="p-3">
                                  <p className="font-semibold text-slate-900">{s.fullName}</p>
                                  <p className="font-mono text-xs text-slate-500">{s.studentCode}</p>
                                </td>
                                <td className="p-3 font-medium">
                                  Lớp {s.grade} {s.classRoom ? `(${s.classRoom})` : ''}
                                </td>
                                <td className="p-3 font-mono tabular-nums">{s.aiQuestionCount}</td>
                                <td className="p-3 font-mono tabular-nums">
                                  {s.practiceCount} / {s.examCount}
                                </td>
                                <td className="p-3 font-mono tabular-nums font-bold text-emerald-700">
                                  {s.averageScore ?? '—'}
                                </td>
                                <td className="p-3 text-xs text-slate-600 max-w-[200px]">
                                  {s.weakTopics.length > 0 ? s.weakTopics.join(', ') : 'Ổn định'}
                                </td>
                                <td className="p-3 text-right whitespace-nowrap space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPrintStudent(s);
                                      setTimeout(() => window.print(), 100);
                                    }}
                                    title="In phiếu nhận xét học tập"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>In phiếu</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!adminToken) return;
                                      await apiRequest(`/api/admin/students/${s.id}`, {
                                        method: 'DELETE',
                                        token: adminToken,
                                      });
                                      showToast('Đã xóa hồ sơ học sinh.');
                                      await loadOverview(adminToken);
                                    }}
                                    className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                                    title="Xóa hồ sơ"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 2. ĐĂNG BÀI GIẢNG */}
                {activeTab === 'lessons' && overview && (
                  <div className="space-y-6">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {editingLessonId ? 'Chỉnh sửa bài giảng Vật sống' : 'Đăng bài giảng mới (KHTN 8 / 9)'}
                    </h2>
                    <form onSubmit={handleSaveLesson} className="grid sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Khối lớp</label>
                        <select
                          value={lessonForm.grade}
                          onChange={(e) => setLessonForm((p) => ({ ...p, grade: Number(e.target.value) as GradeLevel }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          <option value={8}>Khoa học Tự nhiên 8 (Vật sống)</option>
                          <option value={9}>Khoa học Tự nhiên 9 (Vật sống)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Số thứ tự bài</label>
                        <input
                          type="number"
                          value={lessonForm.lessonNumber}
                          onChange={(e) => setLessonForm((p) => ({ ...p, lessonNumber: Number(e.target.value) }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Chương (SGK Kết nối tri thức)</label>
                        <input
                          type="text"
                          required
                          value={lessonForm.chapter}
                          onChange={(e) => setLessonForm((p) => ({ ...p, chapter: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tên bài giảng</label>
                        <input
                          type="text"
                          required
                          value={lessonForm.title}
                          onChange={(e) => setLessonForm((p) => ({ ...p, title: e.target.value }))}
                          placeholder="VD: Bài 35: Hệ bài tiết ở người"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tóm tắt mục tiêu bài học</label>
                        <input
                          type="text"
                          value={lessonForm.summary}
                          onChange={(e) => setLessonForm((p) => ({ ...p, summary: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Nội dung lý thuyết (mỗi dòng 1 ý chính)</label>
                        <textarea
                          rows={4}
                          value={lessonForm.theoryText}
                          onChange={(e) => setLessonForm((p) => ({ ...p, theoryText: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Sơ đồ tư duy (Tên nhánh: ý 1, ý 2)</label>
                        <textarea
                          rows={3}
                          value={lessonForm.mindMapText}
                          onChange={(e) => setLessonForm((p) => ({ ...p, mindMapText: e.target.value }))}
                          placeholder="Cấu tạo: Thận, Ống dẫn nước tiểu, Bóng đái"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Thuật ngữ Sinh học (Thuật ngữ: Định nghĩa)</label>
                        <textarea
                          rows={3}
                          value={lessonForm.glossaryText}
                          onChange={(e) => setLessonForm((p) => ({ ...p, glossaryText: e.target.value }))}
                          placeholder="Nephron: Đơn vị chức năng của thận"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Link hình ảnh minh họa (tùy chọn)</label>
                        <input
                          type="text"
                          value={lessonForm.imageUrl}
                          onChange={(e) => setLessonForm((p) => ({ ...p, imageUrl: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Link Video bài giảng (tùy chọn)</label>
                        <input
                          type="text"
                          value={lessonForm.videoUrl}
                          onChange={(e) => setLessonForm((p) => ({ ...p, videoUrl: e.target.value }))}
                          placeholder="https://www.youtube.com/watch?v=..."
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2 flex gap-2">
                        <button
                          type="submit"
                          className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                        >
                          {editingLessonId ? 'Lưu cập nhật' : 'Đăng bài giảng'}
                        </button>
                        {editingLessonId && (
                          <button
                            type="button"
                            onClick={() => setEditingLessonId(null)}
                            className="px-4 py-2 text-sm text-slate-700 bg-slate-200 rounded-lg cursor-pointer"
                          >
                            Hủy sửa
                          </button>
                        )}
                      </div>
                    </form>

                    <div className="space-y-2">
                      {overview.lessons.map((l) => (
                        <div key={l.id} className="flex items-center justify-between gap-3 p-3.5 border border-slate-200 rounded-xl">
                          <div>
                            <p className="text-xs text-emerald-700 font-semibold">Lớp {l.grade} · {l.chapter}</p>
                            <p className="text-sm font-bold text-slate-900">{l.title}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditLesson(l)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/api/admin/lessons/${l.id}`, { method: 'DELETE', token: adminToken! });
                                showToast('Đã xóa bài giảng.');
                                await loadOverview(adminToken!);
                                onPublicDataChanged();
                              }}
                              className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. TÀI LIỆU ÔN TẬP */}
                {activeTab === 'materials' && overview && (
                  <div className="space-y-6">
                    <h2 className="font-display text-xl font-bold text-slate-900">Đăng tài liệu ôn tập</h2>
                    <form onSubmit={handleSaveMaterial} className="grid sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Khối lớp</label>
                        <select
                          value={matForm.grade}
                          onChange={(e) => setMatForm((p) => ({ ...p, grade: Number(e.target.value) as GradeLevel }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          <option value={8}>Lớp 8</option>
                          <option value={9}>Lớp 9</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Loại tài liệu</label>
                        <select
                          value={matForm.type}
                          onChange={(e) => setMatForm((p) => ({ ...p, type: e.target.value as StudyMaterial['type'] }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          <option value="Tóm tắt kiến thức">Tóm tắt kiến thức</option>
                          <option value="Phiếu bài tập">Phiếu bài tập</option>
                          <option value="Đề cương ôn tập">Đề cương ôn tập</option>
                          <option value="Tệp đính kèm">Tệp đính kèm</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tiêu đề tài liệu</label>
                        <input
                          type="text"
                          required
                          value={matForm.title}
                          onChange={(e) => setMatForm((p) => ({ ...p, title: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Mô tả ngắn</label>
                        <input
                          type="text"
                          value={matForm.description}
                          onChange={(e) => setMatForm((p) => ({ ...p, description: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Nội dung tóm tắt trực tiếp</label>
                        <textarea
                          rows={3}
                          value={matForm.content}
                          onChange={(e) => setMatForm((p) => ({ ...p, content: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Đính kèm tệp (PDF, Word, Ảnh)</label>
                        <input type="file" onChange={handleMaterialFile} className="text-xs sm:text-sm" />
                      </div>
                      <div>
                        <button
                          type="submit"
                          className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                        >
                          Đăng tài liệu
                        </button>
                      </div>
                    </form>

                    <div className="space-y-2.5">
                      {overview.materials.map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-3 p-4 border border-slate-200 rounded-xl">
                          <div>
                            <p className="text-xs font-semibold text-teal-700">Lớp {m.grade} · {m.type}</p>
                            <p className="text-sm font-bold text-slate-900">{m.title}</p>
                            {m.fileName && <p className="text-xs text-slate-500">Tệp: {m.fileName}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/admin/materials/${m.id}`, { method: 'DELETE', token: adminToken! });
                              showToast('Đã xóa tài liệu.');
                              await loadOverview(adminToken!);
                              onPublicDataChanged();
                            }}
                            className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. QUẢN LÝ NGÂN HÀNG CÂU HỎI */}
                {activeTab === 'questions' && overview && (
                  <div className="space-y-6">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Quản lý ngân hàng câu hỏi ({overview.questions.length})
                    </h2>

                    <form onSubmit={handleSaveQuestion} className="grid sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Khối lớp</label>
                        <select
                          value={qForm.grade}
                          onChange={(e) => {
                            const g = Number(e.target.value) as GradeLevel;
                            const firstL = overview.lessons.find((l) => l.grade === g);
                            setQForm((p) => ({ ...p, grade: g, lessonId: firstL?.id || '' }));
                          }}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          <option value={8}>Lớp 8</option>
                          <option value={9}>Lớp 9</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Thuộc bài học</label>
                        <select
                          value={qForm.lessonId}
                          onChange={(e) => setQForm((p) => ({ ...p, lessonId: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          {overview.lessons
                            .filter((l) => l.grade === qForm.grade)
                            .map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.title}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Loại câu hỏi</label>
                        <select
                          value={qForm.type}
                          onChange={(e) => {
                            const t = e.target.value as QuestionType;
                            setQForm((p) => ({
                              ...p,
                              type: t,
                              correctAnswer: t === 'mcq' ? '0' : t === 'true_false' ? 'Đúng' : '',
                            }));
                          }}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
                          <option value="true_false">Đúng / Sai</option>
                          <option value="short_answer">Trả lời ngắn</option>
                          <option value="essay">Tự luận</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Nội dung câu hỏi</label>
                        <textarea
                          rows={2}
                          required
                          value={qForm.prompt}
                          onChange={(e) => setQForm((p) => ({ ...p, prompt: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      {qForm.type === 'mcq' && (
                        <>
                          <input
                            type="text"
                            required
                            placeholder="Đáp án A"
                            value={qForm.optA}
                            onChange={(e) => setQForm((p) => ({ ...p, optA: e.target.value }))}
                            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Đáp án B"
                            value={qForm.optB}
                            onChange={(e) => setQForm((p) => ({ ...p, optB: e.target.value }))}
                            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Đáp án C"
                            value={qForm.optC}
                            onChange={(e) => setQForm((p) => ({ ...p, optC: e.target.value }))}
                            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Đáp án D"
                            value={qForm.optD}
                            onChange={(e) => setQForm((p) => ({ ...p, optD: e.target.value }))}
                            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                        </>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Đáp án chuẩn</label>
                        {qForm.type === 'mcq' ? (
                          <select
                            value={qForm.correctAnswer}
                            onChange={(e) => setQForm((p) => ({ ...p, correctAnswer: e.target.value }))}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          >
                            <option value="0">Đáp án A</option>
                            <option value="1">Đáp án B</option>
                            <option value="2">Đáp án C</option>
                            <option value="3">Đáp án D</option>
                          </select>
                        ) : qForm.type === 'true_false' ? (
                          <select
                            value={qForm.correctAnswer}
                            onChange={(e) => setQForm((p) => ({ ...p, correctAnswer: e.target.value }))}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          >
                            <option value="Đúng">Đúng</option>
                            <option value="Sai">Sai</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            required
                            value={qForm.correctAnswer}
                            onChange={(e) => setQForm((p) => ({ ...p, correctAnswer: e.target.value }))}
                            placeholder="Nhập đáp án đúng..."
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Mức độ</label>
                        <select
                          value={qForm.difficulty}
                          onChange={(e) =>
                            setQForm((p) => ({ ...p, difficulty: e.target.value as Question['difficulty'] }))
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        >
                          <option value="Nhận biết">Nhận biết</option>
                          <option value="Thông hiểu">Thông hiểu</option>
                          <option value="Vận dụng">Vận dụng</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Giải thích chi tiết</label>
                        <input
                          type="text"
                          value={qForm.explanation}
                          onChange={(e) => setQForm((p) => ({ ...p, explanation: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Thêm câu hỏi</span>
                        </button>
                      </div>
                    </form>

                    <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                      {overview.questions.map((q) => (
                        <div key={q.id} className="p-3.5 border border-slate-200 rounded-xl flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs text-slate-500">
                              Lớp {q.grade} · {q.type} · {q.difficulty}
                            </p>
                            <p className="text-sm font-semibold text-slate-900">{q.prompt}</p>
                            <p className="text-xs text-emerald-700">Đáp án: {q.correctAnswer}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/admin/questions/${q.id}`, {
                                method: 'DELETE',
                                token: adminToken!,
                              });
                              showToast('Đã xóa câu hỏi.');
                              await loadOverview(adminToken!);
                              onPublicDataChanged();
                            }}
                            className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. TẠO VÀ GIAO ĐỀ KIỂM TRA */}
                {activeTab === 'exams' && overview && (
                  <div className="space-y-6">
                    <h2 className="font-display text-xl font-bold text-slate-900">Tạo và giao đề kiểm tra</h2>

                    <form onSubmit={handleCreateExam} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                      <div className="grid sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Khối lớp</label>
                          <select
                            value={examForm.grade}
                            onChange={(e) =>
                              setExamForm((p) => ({
                                ...p,
                                grade: Number(e.target.value) as GradeLevel,
                                questionIds: [],
                              }))
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          >
                            <option value={8}>Lớp 8</option>
                            <option value={9}>Lớp 9</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Giao cho lớp</label>
                          <input
                            type="text"
                            value={examForm.classLabel}
                            onChange={(e) => setExamForm((p) => ({ ...p, classLabel: e.target.value }))}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Thời gian (phút)</label>
                          <input
                            type="number"
                            min={5}
                            max={90}
                            value={examForm.durationMinutes}
                            onChange={(e) => setExamForm((p) => ({ ...p, durationMinutes: Number(e.target.value) }))}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tên đề kiểm tra</label>
                        <input
                          type="text"
                          required
                          value={examForm.title}
                          onChange={(e) => setExamForm((p) => ({ ...p, title: e.target.value }))}
                          placeholder="VD: Kiểm tra giữa kì II – Vật sống Lớp 8"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-700 mb-2">
                          Chọn câu hỏi từ ngân hàng Khối {examForm.grade} (đã chọn: {examForm.questionIds.length})
                        </p>
                        <div className="max-h-52 overflow-y-auto space-y-1.5 bg-white p-3 border border-slate-200 rounded-lg">
                          {overview.questions
                            .filter((q) => q.grade === examForm.grade)
                            .map((q) => {
                              const checked = examForm.questionIds.includes(q.id);
                              return (
                                <label key={q.id} className="flex items-start gap-2 text-xs sm:text-sm cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setExamForm((p) => ({
                                        ...p,
                                        questionIds: checked
                                          ? p.questionIds.filter((id) => id !== q.id)
                                          : [...p.questionIds, q.id],
                                      }))
                                    }
                                    className="mt-1"
                                  />
                                  <span>{q.prompt}</span>
                                </label>
                              );
                            })}
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        Tạo và giao đề kiểm tra
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {overview.exams.map((ex) => (
                        <div key={ex.id} className="p-4 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-teal-700 font-semibold">
                              Lớp {ex.grade} · {ex.classLabel} · {ex.durationMinutes} phút · {ex.questionIds.length} câu
                            </p>
                            <p className="text-sm font-bold text-slate-900">{ex.title}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/api/admin/exams/${ex.id}`, {
                                  method: 'PUT',
                                  token: adminToken!,
                                  body: JSON.stringify({ isPublished: !ex.isPublished }),
                                });
                                showToast(ex.isPublished ? 'Đã ẩn đề kiểm tra.' : 'Đã phát hành đề kiểm tra.');
                                await loadOverview(adminToken!);
                                onPublicDataChanged();
                              }}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                                ex.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {ex.isPublished ? 'Đang giao' : 'Đang ẩn'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/api/admin/exams/${ex.id}`, { method: 'DELETE', token: adminToken! });
                                showToast('Đã xóa đề kiểm tra.');
                                await loadOverview(adminToken!);
                                onPublicDataChanged();
                              }}
                              className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. QUẢN LÝ ĐIỂM */}
                {activeTab === 'grades' && overview && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        Bảng điểm kiểm tra theo lớp ({overview.submissions.length} bài nộp)
                      </h2>
                      <button
                        type="button"
                        onClick={handleExportGradesExcel}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Xuất bảng điểm Excel</span>
                      </button>
                    </div>

                    {overview.submissions.length === 0 ? (
                      <p className="text-sm text-slate-500">Chưa có học sinh nào nộp bài kiểm tra.</p>
                    ) : (
                      <div className="space-y-3">
                        {overview.submissions.map((sub) => (
                          <div key={sub.id} className="p-4 border border-slate-200 rounded-xl space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs text-slate-500">
                                  Lớp {sub.grade} · {sub.examTitle} · {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                                </p>
                                <p className="font-bold text-slate-900">{sub.studentName}</p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-mono tabular-nums text-lg font-bold text-emerald-700">
                                  {sub.score}/10
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSubId(sub.id);
                                    setSubScoreEdit(String(sub.score));
                                    setSubCommentEdit(sub.teacherComment);
                                  }}
                                  className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                                >
                                  Chấm sửa / Nhận xét
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-slate-600">Nhận xét: {sub.teacherComment}</p>

                            {editingSubId === sub.id && (
                              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                                <input
                                  type="number"
                                  step="0.25"
                                  min={0}
                                  max={10}
                                  value={subScoreEdit}
                                  onChange={(e) => setSubScoreEdit(e.target.value)}
                                  className="w-24 px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg"
                                />
                                <input
                                  type="text"
                                  value={subCommentEdit}
                                  onChange={(e) => setSubCommentEdit(e.target.value)}
                                  className="flex-1 min-w-[200px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await apiRequest(`/api/admin/submissions/${sub.id}`, {
                                      method: 'PUT',
                                      token: adminToken!,
                                      body: JSON.stringify({
                                        score: Number(subScoreEdit),
                                        teacherComment: subCommentEdit,
                                      }),
                                    });
                                    setEditingSubId(null);
                                    showToast('Đã cập nhật điểm và nhận xét.');
                                    await loadOverview(adminToken!);
                                  }}
                                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg cursor-pointer"
                                >
                                  Lưu
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 7. THỐNG KÊ HOẠT ĐỘNG HỌC TẬP */}
                {activeTab === 'analytics' && overview && (
                  <div className="space-y-6">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Thống kê hoạt động học tập Lớp 8 & Lớp 9
                    </h2>
                    <div className="grid sm:grid-cols-4 gap-4">
                      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                        <p className="text-xs text-emerald-800">Học sinh Lớp 8</p>
                        <p className="font-mono tabular-nums text-2xl font-bold text-emerald-900 mt-1">
                          {overview.students.filter((s) => s.grade === 8).length}
                        </p>
                      </div>
                      <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl">
                        <p className="text-xs text-teal-800">Học sinh Lớp 9</p>
                        <p className="font-mono tabular-nums text-2xl font-bold text-teal-900 mt-1">
                          {overview.students.filter((s) => s.grade === 9).length}
                        </p>
                      </div>
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                        <p className="text-xs text-slate-600">Tổng lượt hỏi AI</p>
                        <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
                          {overview.students.reduce((acc, s) => acc + s.aiQuestionCount, 0)}
                        </p>
                      </div>
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                        <p className="text-xs text-slate-600">Lượt ôn tập & kiểm tra</p>
                        <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
                          {overview.practiceAttempts.length + overview.submissions.length}
                        </p>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                      <h3 className="font-display font-bold text-base text-slate-900">
                        Những nội dung học sinh còn yếu cần tăng cường ôn tập
                      </h3>
                      {weakTopicStats.length === 0 ? (
                        <p className="text-sm text-slate-500">Chưa ghi nhận chủ đề yếu nào từ các bài làm.</p>
                      ) : (
                        <div className="space-y-2">
                          {weakTopicStats.map(([topic, count]) => (
                            <div key={topic} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-lg text-sm">
                              <span className="font-medium text-slate-800">{topic}</span>
                              <span className="font-mono tabular-nums text-xs font-bold text-amber-800">
                                {count} học sinh cần củng cố
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 8. QUẢN LÝ NỘI DUNG AI */}
                {activeTab === 'ai_content' && overview && (
                  <div className="space-y-6">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Quản lý nội dung & phong cách Trợ giảng AI
                    </h2>
                    <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Chỉ dẫn nhân vật Cô AI
                        </label>
                        <textarea
                          rows={3}
                          value={aiForm.coAiPrompt}
                          onChange={(e) => setAiForm((p) => ({ ...p, coAiPrompt: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="flex flex-wrap gap-5 text-sm">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={aiForm.strictScopeGuard}
                            onChange={(e) => setAiForm((p) => ({ ...p, strictScopeGuard: e.target.checked }))}
                          />
                          <span>Khóa chặt phạm vi KHTN 8 & 9 – Phần Vật sống</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={aiForm.allowImageAnalysis}
                            onChange={(e) => setAiForm((p) => ({ ...p, allowImageAnalysis: e.target.checked }))}
                          />
                          <span>Cho phép học sinh gửi ảnh bài tập / sơ đồ</span>
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest('/api/admin/ai-config', {
                            method: 'PUT',
                            token: adminToken!,
                            body: JSON.stringify(aiForm),
                          });
                          showToast('Đã lưu cấu hình nội dung AI.');
                          await loadOverview(adminToken!);
                          onPublicDataChanged();
                        }}
                        className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        Lưu cấu hình AI
                      </button>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display font-bold text-base text-slate-900">
                        Nhật ký hỏi đáp AI gần đây
                      </h3>
                      <div className="max-h-72 overflow-y-auto space-y-2">
                        {overview.recentAiLogs.length === 0 ? (
                          <p className="text-sm text-slate-500">Chưa có cuộc hội thoại AI nào.</p>
                        ) : (
                          overview.recentAiLogs.map((log) => (
                            <div key={log.id} className="p-3 border border-slate-200 rounded-xl text-xs space-y-1">
                              <p className="font-semibold text-slate-700">
                                {log.studentName} (Lớp {log.grade}) · {log.role === 'user' ? 'Hỏi' : 'Cô AI'} ·{' '}
                                {new Date(log.createdAt).toLocaleString('vi-VN')}
                              </p>
                              <p className="text-slate-600 whitespace-pre-wrap">{log.text}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 9. CẤU HÌNH GEMINI API & HƯỚNG DẪN VERCEL */}
                {activeTab === 'gemini_config' && overview && (
                  <div className="space-y-6">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Cấu hình Gemini API & Hướng dẫn triển khai lên Vercel
                    </h2>

                    <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-slate-500">Trạng thái kết nối phía máy chủ</p>
                          <p className="font-display font-bold text-base text-slate-900 mt-0.5">
                            {overview.geminiConfigured
                              ? 'Đã cấu hình GEMINI_API_KEY an toàn trên máy chủ'
                              : 'Chưa phát hiện GEMINI_API_KEY trong biến môi trường máy chủ'}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            Model đang sử dụng: <code className="font-mono">{overview.aiConfig.modelName}</code> (API Key không bao giờ gửi xuống trình duyệt).
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={testingGemini}
                          onClick={async () => {
                            setTestingGemini(true);
                            setGeminiTestResult('');
                            try {
                              const res = await apiRequest<{ ok: boolean; reply: string }>('/api/admin/ai-test', {
                                method: 'POST',
                                token: adminToken!,
                              });
                              setGeminiTestResult(`Thành công: ${res.reply}`);
                            } catch (err) {
                              setGeminiTestResult(
                                `Lỗi: ${err instanceof Error ? err.message : 'Không thể kết nối Gemini'}`
                              );
                            } finally {
                              setTestingGemini(false);
                            }
                          }}
                          className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          {testingGemini ? 'Đang kiểm tra...' : 'Kiểm tra kết nối Gemini'}
                        </button>
                      </div>

                      {geminiTestResult && (
                        <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-800">
                          {geminiTestResult}
                        </div>
                      )}
                    </div>

                    <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs sm:text-sm">
                      <h3 className="font-display font-bold text-base text-slate-900">
                        Cấu hình Firebase đã kết nối
                      </h3>
                      <p className="text-slate-600">
                        Project ID: <code className="font-mono text-emerald-800">{firebaseConfig.projectId}</code>
                      </p>
                      <p className="text-slate-600">
                        Firestore Database ID:{' '}
                        <code className="font-mono text-emerald-800">{firebaseConfig.firestoreDatabaseId}</code>
                      </p>
                      <p className="text-slate-600">
                        Storage Bucket: <code className="font-mono text-emerald-800">{firebaseConfig.storageBucket}</code>
                      </p>
                      <p className="text-xs text-slate-500 pt-1">
                        Lưu ý: Firebase Authentication mặc định bật sẵn đăng nhập Google. Nếu muốn đăng nhập bằng Email/Mật khẩu qua Firebase Auth, Thầy/Cô có thể bật thêm nhà cung cấp Email/Password trong Firebase Console → Authentication → Sign-in method.
                      </p>
                    </div>

                    <div className="p-5 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-3 text-sm text-slate-800">
                      <h3 className="font-display font-bold text-base text-emerald-950">
                        Hướng dẫn triển khai hệ thống lên Vercel / Cloud Run
                      </h3>
                      <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm leading-relaxed">
                        <li>
                          <strong>Đưa mã nguồn lên GitHub:</strong> Push toàn bộ thư mục dự án (bao gồm <code className="font-mono">server.ts</code>, <code className="font-mono">src/</code>, <code className="font-mono">firebase-applet-config.json</code>, <code className="font-mono">firestore.rules</code>) lên kho lưu trữ GitHub.
                        </li>
                        <li>
                          <strong>Thiết lập biến môi trường (Environment Variables):</strong> Trong bảng điều khiển Vercel Project Settings hoặc Cloud Run Secrets, thêm các biến:
                          <ul className="list-disc pl-5 mt-1 font-mono text-xs text-emerald-900">
                            <li>GEMINI_API_KEY=&lt;Khóa Gemini API bảo mật của trường&gt;</li>
                            <li>ADMIN_EMAIL=admin@thcshiepphuoc.edu.vn</li>
                            <li>ADMIN_PASSWORD=&lt;Mật khẩu quản trị viên&gt;</li>
                          </ul>
                        </li>
                        <li>
                          <strong>Lưu trữ đám mây với Firebase:</strong> Hệ thống đã tích hợp sẵn Cloud Firestore và Firebase Storage cùng tệp <code className="font-mono">firestore.rules</code> đã kiểm duyệt bảo mật.
                        </li>
                        <li>
                          <strong>Lệnh Build & Start:</strong> Build command <code className="font-mono">npm run build</code>; Start command <code className="font-mono">npm start</code>.
                        </li>
                      </ol>
                    </div>
                  </div>
                )}

                {/* 10. KIỂM DUYỆT CÂU TRẢ LỜI AI BỊ BÁO SAI */}
                {activeTab === 'moderation' && overview && (
                  <div className="space-y-5">
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Kiểm duyệt câu trả lời AI bị báo sai ({overview.aiReports.length})
                    </h2>
                    {overview.aiReports.length === 0 ? (
                      <p className="text-sm text-slate-500">Chưa có báo cáo nghi sai nào từ học sinh.</p>
                    ) : (
                      <div className="space-y-4">
                        {overview.aiReports.map((rep) => (
                          <div key={rep.id} className="p-4 border border-slate-200 rounded-xl space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-slate-700">
                                {rep.studentName} (Lớp {rep.grade}) · Cô AI
                              </span>
                              <span
                                className={`font-semibold ${
                                  rep.status === 'pending'
                                    ? 'text-amber-700'
                                    : rep.status === 'resolved'
                                      ? 'text-emerald-700'
                                      : 'text-slate-500'
                                }`}
                              >
                                {rep.status === 'pending'
                                  ? 'Chờ giáo viên kiểm duyệt'
                                  : rep.status === 'resolved'
                                    ? 'Đã đính chính'
                                    : 'Đã bỏ qua'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">
                              <strong>Câu hỏi:</strong> {rep.studentQuestion}
                            </p>
                            <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg whitespace-pre-wrap">
                              <strong>AI đã trả lời:</strong> {rep.aiResponse}
                            </p>
                            <p className="text-xs text-rose-800">
                              <strong>Lý do học sinh báo sai:</strong> {rep.reason}
                            </p>

                            {rep.teacherCorrection && (
                              <p className="text-xs text-emerald-900 bg-emerald-50 p-2.5 rounded-lg">
                                <strong>Đính chính của giáo viên:</strong> {rep.teacherCorrection}
                              </p>
                            )}

                            {rep.status === 'pending' && (
                              <div className="flex flex-wrap gap-2 pt-2">
                                <input
                                  type="text"
                                  value={correctionMap[rep.id] || ''}
                                  onChange={(e) =>
                                    setCorrectionMap((p) => ({ ...p, [rep.id]: e.target.value }))
                                  }
                                  placeholder="Nhập nội dung đính chính chuẩn khoa học..."
                                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await apiRequest(`/api/admin/reports/${rep.id}`, {
                                      method: 'PUT',
                                      token: adminToken!,
                                      body: JSON.stringify({
                                        status: 'resolved',
                                        teacherCorrection: correctionMap[rep.id] || 'Giáo viên đã kiểm tra và điều chỉnh.',
                                      }),
                                    });
                                    showToast('Đã lưu kiểm duyệt đính chính.');
                                    await loadOverview(adminToken!);
                                  }}
                                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg cursor-pointer"
                                >
                                  Xác nhận đính chính
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await apiRequest(`/api/admin/reports/${rep.id}`, {
                                      method: 'PUT',
                                      token: adminToken!,
                                      body: JSON.stringify({ status: 'dismissed' }),
                                    });
                                    showToast('Đã đánh dấu câu trả lời AI hợp lệ.');
                                    await loadOverview(adminToken!);
                                  }}
                                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                                >
                                  AI trả lời đúng
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
