export type GradeLevel = 8 | 9;

export type QuestionType = 'mcq' | 'true_false' | 'short_answer' | 'essay';

export type AiPersona = 'co_ai';

export type AiMode = 'tutor' | 'quick_grade';

export interface MindMapNode {
  id: string;
  title: string;
  children: string[];
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface Lesson {
  id: string;
  grade: GradeLevel;
  chapter: string;
  lessonNumber: number;
  title: string;
  summary: string;
  theorySections: {
    heading: string;
    points: string[];
  }[];
  imageUrl?: string;
  imageCaption?: string;
  videoUrl?: string;
  mindMap: MindMapNode[];
  glossary: GlossaryTerm[];
  updatedAt: string;
}

export interface Question {
  id: string;
  grade: GradeLevel;
  lessonId: string;
  type: QuestionType;
  prompt: string;
  options?: string[]; // For mcq (4 choices)
  correctAnswer: string; // For mcq: '0'|'1'|'2'|'3', true_false: 'Đúng'|'Sai', short_answer: text, essay: rubric/model answer
  explanation: string;
  difficulty: 'Nhận biết' | 'Thông hiểu' | 'Vận dụng';
}

export interface StudyMaterial {
  id: string;
  grade: GradeLevel;
  lessonId?: string;
  title: string;
  description: string;
  type: 'Tóm tắt kiến thức' | 'Phiếu bài tập' | 'Đề cương ôn tập' | 'Tệp đính kèm';
  content: string;
  fileUrl?: string;
  fileName?: string;
  createdAt: string;
}

export interface Exam {
  id: string;
  title: string;
  grade: GradeLevel;
  classLabel: string;
  durationMinutes: number;
  questionIds: string[];
  isPublished: boolean;
  createdAt: string;
}

export interface ExamAnswerRecord {
  questionId: string;
  studentAnswer: string;
  isCorrect: boolean | null;
  pointsEarned: number;
  maxPoints: number;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  grade: GradeLevel;
  score: number; // out of 10
  objectiveScore: number;
  maxScore: number;
  answers: ExamAnswerRecord[];
  teacherComment: string;
  submittedAt: string;
}

export interface PracticeAttempt {
  id: string;
  studentId: string;
  grade: GradeLevel;
  lessonId: string;
  lessonTitle: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  weakTopics: string[];
  completedAt: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  persona: AiPersona;
  mode: AiMode;
  text: string;
  imagePreview?: string;
  createdAt: string;
  reported?: boolean;
}

export interface AiReport {
  id: string;
  studentId: string;
  studentName: string;
  grade: GradeLevel;
  persona: AiPersona;
  mode: AiMode;
  studentQuestion: string;
  aiResponse: string;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  teacherCorrection?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface StudentProfile {
  id: string;
  studentCode: string; // e.g., HP8-4821
  fullName: string;
  normalizedName: string;
  grade: GradeLevel;
  classRoom?: string;
  aiQuestionCount: number;
  completedLessonIds: string[];
  practiceCount: number;
  examCount: number;
  averageScore: number | null;
  weakTopics: string[];
  createdAt: string;
  lastActiveAt: string;
}

export interface AiSystemConfig {
  coAiPrompt: string;
  strictScopeGuard: boolean;
  allowImageAnalysis: boolean;
  modelName: string;
}

export interface StudentDashboardPayload {
  profile: StudentProfile;
  practiceAttempts: PracticeAttempt[];
  examSubmissions: ExamSubmission[];
  aiHistory: AiChatMessage[];
}
