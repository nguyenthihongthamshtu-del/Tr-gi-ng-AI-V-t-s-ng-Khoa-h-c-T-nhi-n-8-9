import { useCallback, useEffect, useState } from 'react';
import { apiRequest, getStoredStudentToken, setStoredStudentToken } from './api/client';
import { AdminDashboard } from './components/AdminDashboard';
import { AiTutorSection } from './components/AiTutorSection';
import { ExamSection } from './components/ExamSection';
import { LessonsSection } from './components/LessonsSection';
import { PracticeSection } from './components/PracticeSection';
import { SchoolCrestSvg } from './components/SchoolCrestSvg';
import { ActiveView, SchoolHeader } from './components/SchoolHeader';
import { StudentGateSection } from './components/StudentGateSection';
import { StudentProfileSection } from './components/StudentProfileSection';
import {
  AiChatMessage,
  Exam,
  ExamSubmission,
  GradeLevel,
  Lesson,
  PracticeAttempt,
  StudentDashboardPayload,
  StudyMaterial,
} from './types';

interface BootstrapPayload {
  lessons: Lesson[];
  materials: StudyMaterial[];
  exams: (Exam & { questionCount?: number })[];
  stats: {
    totalLessons: number;
    grade8Lessons: number;
    grade9Lessons: number;
    totalQuestions: number;
  };
  aiConfigPublic: {
    allowImageAnalysis: boolean;
    strictScopeGuard: boolean;
  };
  geminiConfigured: boolean;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>(() =>
    window.location.hash === '#admin' || window.location.pathname === '/admin' ? 'admin' : 'student'
  );
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);

  // Student session state
  const [studentToken, setStudentToken] = useState<string | null>(() => getStoredStudentToken());
  const [dashboard, setDashboard] = useState<StudentDashboardPayload | null>(null);
  const [aiPrefill, setAiPrefill] = useState<string>('');

  // Admin session state strictly in memory (never stored in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const fetchBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<BootstrapPayload>('/api/public/bootstrap');
      setBootstrap(data);
    } catch {
      // ignore initial transient error
    }
  }, []);

  const fetchStudentDashboard = useCallback(async (token: string) => {
    try {
      const data = await apiRequest<StudentDashboardPayload>('/api/students/me', { token });
      setDashboard(data);
    } catch {
      setStoredStudentToken(null);
      setStudentToken(null);
      setDashboard(null);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
    if (studentToken) {
      fetchStudentDashboard(studentToken);
    }
  }, [fetchBootstrap, fetchStudentDashboard, studentToken]);

  // Listen to hash changes so /#admin cannot bypass login gate
  useEffect(() => {
    const onHashOrPop = () => {
      if (window.location.hash === '#admin' || window.location.pathname === '/admin') {
        setActiveView('admin');
      }
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  const handleNavigateSection = (sectionId: string) => {
    setActiveView('student');
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', '#');
    }
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleStudentAuthenticated = (token: string, payload: StudentDashboardPayload) => {
    setStoredStudentToken(token);
    setStudentToken(token);
    setDashboard(payload);
  };

  const handleStudentLogout = () => {
    setStoredStudentToken(null);
    setStudentToken(null);
    setDashboard(null);
  };

  const handleCompleteLesson = async (lessonId: string) => {
    if (!studentToken) return;
    const res = await apiRequest<{ profile: StudentDashboardPayload['profile'] }>(
      `/api/students/lessons/${lessonId}/complete`,
      { method: 'POST', token: studentToken }
    );
    setDashboard((prev) => (prev ? { ...prev, profile: res.profile } : prev));
  };

  const handlePracticeSubmitted = (attempt: PracticeAttempt) => {
    setDashboard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        practiceAttempts: [attempt, ...prev.practiceAttempts],
      };
    });
    if (studentToken) fetchStudentDashboard(studentToken);
  };

  const handleExamSubmitted = (submission: ExamSubmission) => {
    setDashboard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        examSubmissions: [submission, ...prev.examSubmissions],
      };
    });
    if (studentToken) fetchStudentDashboard(studentToken);
  };

  const handleAiMessagesUpdated = (messages: AiChatMessage[], aiQuestionCount?: number) => {
    setDashboard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        aiHistory: messages,
        profile:
          aiQuestionCount !== undefined
            ? { ...prev.profile, aiQuestionCount }
            : prev.profile,
      };
    });
  };

  const handleAskAiAboutLesson = (lessonTitle: string, grade: GradeLevel) => {
    setAiPrefill(`Cô ơi, hãy tóm tắt những ý trọng tâm nhất của ${lessonTitle} (KHTN ${grade}) giúp em nhé!`);
    handleNavigateSection('tro-giang-ai');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <SchoolHeader
        activeView={activeView}
        onNavigateSection={handleNavigateSection}
        onOpenAdmin={() => {
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onReturnStudent={() => {
          setActiveView('student');
        }}
      />

      <main className="flex-1">
        {activeView === 'admin' ? (
          <AdminDashboard
            adminToken={adminToken}
            adminEmail={adminEmail}
            onAdminAuthenticated={(token, email) => {
              setAdminToken(token);
              setAdminEmail(email);
            }}
            onAdminLogout={() => {
              setAdminToken(null);
              setAdminEmail(null);
            }}
            onPublicDataChanged={fetchBootstrap}
          />
        ) : (
          <>
            <StudentGateSection
              dashboard={dashboard}
              totalStats={
                bootstrap?.stats || {
                  grade8Lessons: 5,
                  grade9Lessons: 5,
                  totalQuestions: 12,
                }
              }
              onAuthenticated={handleStudentAuthenticated}
              onLogout={handleStudentLogout}
              onJumpToSection={handleNavigateSection}
            />

            <LessonsSection
              lessons={bootstrap?.lessons || []}
              studentGrade={dashboard?.profile.grade}
              completedLessonIds={dashboard?.profile.completedLessonIds || []}
              isAuthenticated={Boolean(studentToken)}
              onCompleteLesson={handleCompleteLesson}
              onAskAiAboutLesson={handleAskAiAboutLesson}
            />

            <PracticeSection
              lessons={bootstrap?.lessons || []}
              materials={bootstrap?.materials || []}
              studentToken={studentToken}
              studentGrade={dashboard?.profile.grade}
              onPracticeSubmitted={handlePracticeSubmitted}
            />

            <ExamSection
              exams={bootstrap?.exams || []}
              submissions={dashboard?.examSubmissions || []}
              studentToken={studentToken}
              studentGrade={dashboard?.profile.grade}
              onExamSubmitted={handleExamSubmitted}
            />

            <AiTutorSection
              studentToken={studentToken}
              studentName={dashboard?.profile.fullName}
              studentGrade={dashboard?.profile.grade}
              messages={dashboard?.aiHistory || []}
              allowImageAnalysis={bootstrap?.aiConfigPublic.allowImageAnalysis ?? true}
              geminiConfigured={bootstrap?.geminiConfigured ?? true}
              prefillPrompt={aiPrefill}
              onPrefillConsumed={() => setAiPrefill('')}
              onMessagesUpdated={handleAiMessagesUpdated}
            />

            <StudentProfileSection
              dashboard={dashboard}
              lessons={bootstrap?.lessons || []}
            />
          </>
        )}
      </main>

      <footer className="no-print bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SchoolCrestSvg className="w-8 h-8" />
            <div>
              <p className="font-display font-bold text-sm text-slate-900">
                Trợ giảng AI Vật sống – Trường THCS Hiệp Phước
              </p>
              <p className="text-xs text-slate-500">
                Khoa học Tự nhiên 8 & 9 · GDPT 2018 · Bộ sách Kết nối tri thức với cuộc sống
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600">
            <button
              type="button"
              onClick={() => handleNavigateSection('bai-giang')}
              className="hover:text-emerald-700 cursor-pointer"
            >
              Bài giảng
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('on-tap')}
              className="hover:text-emerald-700 cursor-pointer"
            >
              Ôn tập
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('tro-giang-ai')}
              className="hover:text-emerald-700 cursor-pointer"
            >
              Trợ giảng AI
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
            >
              Quản trị viên
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
