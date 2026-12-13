import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { askBiologyTutor, testGeminiConnection } from './server/ai.ts';
import {
  db,
  generateStudentCode,
  getUploadsDir,
  hashPassword,
  normalizeName,
  recalculateStudentMetrics,
  saveDb,
  signToken,
  verifyPassword,
  verifyToken,
} from './server/store.ts';
import type { TokenPayload } from './server/store.ts';
import type {
  AiMode,
  AiPersona,
  Exam,
  ExamAnswerRecord,
  ExamSubmission,
  GradeLevel,
  Lesson,
  PracticeAttempt,
  Question,
  QuestionType,
  StudentDashboardPayload,
  StudentProfile,
  StudyMaterial,
} from './src/types.ts';

dotenv.config();

interface AuthenticatedRequest extends Request {
  auth?: TokenPayload;
  student?: StudentProfile;
}

const SAFE_UPLOAD_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.pdf', '.doc', '.docx', '.txt']);

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Truy cập bị từ chối. Chỉ Quản trị viên đã xác thực mới có quyền thực hiện.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireStudent(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'student') {
    res.status(401).json({ error: 'Phiên học tập đã hết hạn hoặc chưa đăng nhập. Vui lòng nhập họ tên để vào học.' });
    return;
  }
  const student = db.students.find((s) => s.id === payload.sub);
  if (!student) {
    res.status(401).json({ error: 'Hồ sơ học sinh không tồn tại. Vui lòng tạo hồ sơ mới.' });
    return;
  }
  req.auth = payload;
  req.student = student;
  next();
}

function buildStudentDashboard(student: StudentProfile): StudentDashboardPayload {
  return {
    profile: student,
    practiceAttempts: db.practiceAttempts
      .filter((p) => p.studentId === student.id)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    examSubmissions: db.submissions
      .filter((s) => s.studentId === student.id)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    aiHistory: db.aiChats[student.id] || [],
  };
}

function isObjectiveCorrect(question: Question, rawAnswer: string): boolean {
  const studentAns = (rawAnswer ?? '').trim();
  if (!studentAns) return false;

  if (question.type === 'mcq') {
    return studentAns === question.correctAnswer.trim();
  }
  if (question.type === 'true_false') {
    return studentAns.toLowerCase() === question.correctAnswer.trim().toLowerCase();
  }
  if (question.type === 'short_answer') {
    const normalizedStudent = studentAns.toLowerCase().replace(/\s+/g, ' ');
    const accepted = question.correctAnswer
      .split('|')
      .map((item) => item.trim().toLowerCase().replace(/\s+/g, ' '))
      .filter(Boolean);
    return accepted.includes(normalizedStudent);
  }
  return false;
}

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // ==================== PUBLIC & STUDENT CURRICULUM ====================
  app.get('/api/public/bootstrap', (_req, res) => {
    const publishedExams = db.exams
      .filter((e) => e.isPublished)
      .map((e) => ({
        ...e,
        questionCount: e.questionIds.length,
      }));

    res.json({
      lessons: db.lessons,
      materials: db.materials,
      exams: publishedExams,
      stats: {
        totalLessons: db.lessons.length,
        grade8Lessons: db.lessons.filter((l) => l.grade === 8).length,
        grade9Lessons: db.lessons.filter((l) => l.grade === 9).length,
        totalQuestions: db.questions.length,
      },
      aiConfigPublic: {
        allowImageAnalysis: db.aiConfig.allowImageAnalysis,
        strictScopeGuard: db.aiConfig.strictScopeGuard,
      },
      geminiConfigured: isGeminiConfigured(),
    });
  });

  // Safe file downloads for uploaded teacher materials
  app.get('/api/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    if (!safeName || safeName !== req.params.filename) {
      res.status(400).json({ error: 'Tên tệp không hợp lệ.' });
      return;
    }
    const uploadsDir = getUploadsDir();
    const resolved = path.resolve(uploadsDir, safeName);
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Không tìm thấy tệp tài liệu.' });
      return;
    }
    const ext = path.extname(safeName).toLowerCase();
    const isImage = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext);
    if (!isImage) {
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    }
    res.sendFile(resolved);
  });

  // ==================== STUDENT ENTRY & ISOLATION ====================
  app.post('/api/students/enter', (req, res) => {
    const { grade, fullName, classRoom, action, studentCode } = req.body as {
      grade?: number;
      fullName?: string;
      classRoom?: string;
      action?: 'create' | 'resume';
      studentCode?: string;
    };

    if (grade !== 8 && grade !== 9) {
      res.status(400).json({ error: 'Vui lòng chọn khối Lớp 8 hoặc Lớp 9.' });
      return;
    }

    const cleanedName = typeof fullName === 'string' ? fullName.trim().replace(/\s+/g, ' ') : '';
    if (cleanedName.length < 2 || cleanedName.length > 80) {
      res.status(400).json({ error: 'Họ và tên phải từ 2 đến 80 ký tự.' });
      return;
    }

    const norm = normalizeName(cleanedName);
    const matchingStudents = db.students.filter((s) => s.grade === grade && s.normalizedName === norm);

    if (action === 'resume') {
      const codeInput = typeof studentCode === 'string' ? studentCode.trim().toUpperCase() : '';
      if (!codeInput) {
        res.status(400).json({ error: 'Vui lòng nhập Mã học sinh để mở lại hồ sơ cũ.' });
        return;
      }
      const matched = matchingStudents.find((s) => s.studentCode.toUpperCase() === codeInput);
      if (!matched) {
        res.status(404).json({
          error: 'Không tìm thấy hồ sơ khớp với Họ tên, Khối lớp và Mã học sinh vừa nhập.',
        });
        return;
      }
      matched.lastActiveAt = new Date().toISOString();
      saveDb();
      const token = signToken({ role: 'student', sub: matched.id, grade: matched.grade });
      res.json({
        status: 'authenticated',
        token,
        dashboard: buildStudentDashboard(matched),
      });
      return;
    }

    // Duplicate name check: never auto-merge two students with the same name
    if (action !== 'create' && matchingStudents.length > 0) {
      res.json({
        status: 'duplicate_detected',
        existingCount: matchingStudents.length,
        message: `Trong Khối ${grade} đã có ${matchingStudents.length} hồ sơ mang tên "${cleanedName}". Để không gộp nhầm dữ liệu học tập, vui lòng chọn tạo hồ sơ mới hoặc nhập Mã học sinh cá nhân để tiếp tục hồ sơ cũ.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const newStudent: StudentProfile = {
      id: `stu_${crypto.randomUUID()}`,
      studentCode: generateStudentCode(grade),
      fullName: cleanedName,
      normalizedName: norm,
      grade,
      classRoom: typeof classRoom === 'string' ? classRoom.trim().slice(0, 20) : undefined,
      aiQuestionCount: 0,
      completedLessonIds: [],
      practiceCount: 0,
      examCount: 0,
      averageScore: null,
      weakTopics: [],
      createdAt: now,
      lastActiveAt: now,
    };

    db.students.push(newStudent);
    db.aiChats[newStudent.id] = [];
    saveDb();

    const token = signToken({ role: 'student', sub: newStudent.id, grade: newStudent.grade });
    res.status(201).json({
      status: 'authenticated',
      token,
      dashboard: buildStudentDashboard(newStudent),
    });
  });

  app.get('/api/students/me', requireStudent, (req: AuthenticatedRequest, res) => {
    const student = req.student!;
    student.lastActiveAt = new Date().toISOString();
    saveDb();
    res.json(buildStudentDashboard(student));
  });

  app.post('/api/students/lessons/:lessonId/complete', requireStudent, (req: AuthenticatedRequest, res) => {
    const student = req.student!;
    const lessonId = req.params.lessonId;
    const lesson = db.lessons.find((l) => l.id === lessonId);
    if (!lesson) {
      res.status(404).json({ error: 'Không tìm thấy bài giảng.' });
      return;
    }
    if (!student.completedLessonIds.includes(lessonId)) {
      student.completedLessonIds.push(lessonId);
    }
    student.lastActiveAt = new Date().toISOString();
    saveDb();
    res.json({ profile: student });
  });

  // ==================== PRACTICE & QUESTION BANK ====================
  app.get('/api/practice/questions', requireStudent, (req: AuthenticatedRequest, res) => {
    const gradeParam = Number(req.query.grade);
    const lessonId = typeof req.query.lessonId === 'string' ? req.query.lessonId : '';
    const typeFilter = typeof req.query.type === 'string' ? req.query.type : '';

    let items = db.questions;
    if (gradeParam === 8 || gradeParam === 9) {
      items = items.filter((q) => q.grade === gradeParam);
    }
    if (lessonId && lessonId !== 'all') {
      items = items.filter((q) => q.lessonId === lessonId);
    }
    if (typeFilter && typeFilter !== 'all') {
      items = items.filter((q) => q.type === typeFilter);
    }

    // Do not expose answer keys in list; checked via /check-one or /submit
    const sanitized = items.map(({ correctAnswer: _c, explanation: _e, ...rest }) => rest);
    res.json({ questions: sanitized });
  });

  app.post('/api/practice/check-one', requireStudent, (req: AuthenticatedRequest, res) => {
    const { questionId, answer } = req.body as { questionId?: string; answer?: string };
    const question = db.questions.find((q) => q.id === questionId);
    if (!question) {
      res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
      return;
    }
    const isCorrect = question.type === 'essay' ? null : isObjectiveCorrect(question, answer || '');
    res.json({
      questionId: question.id,
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
    });
  });

  app.post('/api/practice/submit', requireStudent, (req: AuthenticatedRequest, res) => {
    const student = req.student!;
    const { grade, lessonId, answers } = req.body as {
      grade?: GradeLevel;
      lessonId?: string;
      answers?: Record<string, string>;
    };

    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Dữ liệu bài làm không hợp lệ.' });
      return;
    }

    const questionIds = Object.keys(answers);
    if (questionIds.length === 0) {
      res.status(400).json({ error: 'Em cần trả lời ít nhất 1 câu hỏi trước khi nộp bài luyện tập.' });
      return;
    }

    const gradedItems: {
      questionId: string;
      isCorrect: boolean | null;
      correctAnswer: string;
      explanation: string;
    }[] = [];

    let objectiveTotal = 0;
    let objectiveCorrect = 0;
    const weakTopicSet = new Set<string>();

    for (const qId of questionIds) {
      const q = db.questions.find((item) => item.id === qId);
      if (!q) continue;
      const ans = String(answers[qId] ?? '');
      if (q.type === 'essay') {
        const hasContent = ans.trim().length >= 12;
        gradedItems.push({
          questionId: q.id,
          isCorrect: hasContent ? true : false,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        });
      } else {
        objectiveTotal += 1;
        const ok = isObjectiveCorrect(q, ans);
        if (ok) {
          objectiveCorrect += 1;
        } else {
          const lessonObj = db.lessons.find((l) => l.id === q.lessonId);
          if (lessonObj) weakTopicSet.add(lessonObj.title);
        }
        gradedItems.push({
          questionId: q.id,
          isCorrect: ok,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        });
      }
    }

    const totalCount = gradedItems.length;
    const correctCount = gradedItems.filter((g) => g.isCorrect === true).length;
    const denom = objectiveTotal > 0 ? objectiveTotal : totalCount;
    const num = objectiveTotal > 0 ? objectiveCorrect : correctCount;
    const scorePercent = denom > 0 ? Math.round((num / denom) * 100) : 0;

    const lessonObj = db.lessons.find((l) => l.id === lessonId);
    const attempt: PracticeAttempt = {
      id: `prac_${crypto.randomUUID()}`,
      studentId: student.id,
      grade: grade === 8 || grade === 9 ? grade : student.grade,
      lessonId: lessonId || 'mixed',
      lessonTitle: lessonObj ? lessonObj.title : `Ôn tập tổng hợp KHTN ${student.grade}`,
      totalQuestions: totalCount,
      correctCount,
      scorePercent,
      weakTopics: Array.from(weakTopicSet),
      completedAt: new Date().toISOString(),
    };

    db.practiceAttempts.push(attempt);
    student.lastActiveAt = attempt.completedAt;
    recalculateStudentMetrics(student.id);
    saveDb();

    res.json({
      attempt,
      gradedItems,
      profile: student,
    });
  });

  // ==================== EXAMS & ASSESSMENTS ====================
  app.get('/api/exams/:examId', requireStudent, (req: AuthenticatedRequest, res) => {
    const exam = db.exams.find((e) => e.id === req.params.examId && e.isPublished);
    if (!exam) {
      res.status(404).json({ error: 'Không tìm thấy đề kiểm tra hoặc đề chưa được phát hành.' });
      return;
    }
    const questions = exam.questionIds
      .map((id) => db.questions.find((q) => q.id === id))
      .filter((q): q is Question => Boolean(q))
      .map(({ correctAnswer: _c, explanation: _e, ...rest }) => rest);

    res.json({ exam, questions });
  });

  app.post('/api/exams/:examId/submit', requireStudent, (req: AuthenticatedRequest, res) => {
    const student = req.student!;
    const exam = db.exams.find((e) => e.id === req.params.examId && e.isPublished);
    if (!exam) {
      res.status(404).json({ error: 'Không tìm thấy đề kiểm tra.' });
      return;
    }

    const { answers } = req.body as { answers?: Record<string, string> };
    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Dữ liệu bài thi không hợp lệ.' });
      return;
    }

    const examQuestions = exam.questionIds
      .map((id) => db.questions.find((q) => q.id === id))
      .filter((q): q is Question => Boolean(q));

    if (examQuestions.length === 0) {
      res.status(400).json({ error: 'Đề kiểm tra hiện chưa có câu hỏi.' });
      return;
    }

    const pointPerQuestion = 10 / examQuestions.length;
    let totalEarned = 0;
    let objectiveEarned = 0;
    let hasEssay = false;
    const weakTopicSet = new Set<string>();
    const answerRecords: ExamAnswerRecord[] = [];
    const reviewDetails: {
      questionId: string;
      correctAnswer: string;
      explanation: string;
      isCorrect: boolean | null;
    }[] = [];

    for (const q of examQuestions) {
      const studentAns = String(answers[q.id] ?? '').trim();
      if (q.type === 'essay') {
        hasEssay = true;
        // Provisional objective baseline: if student wrote meaningful answer, award partial provisional credit until teacher grades
        const provisional = studentAns.length >= 20 ? Number((pointPerQuestion * 0.7).toFixed(2)) : 0;
        totalEarned += provisional;
        answerRecords.push({
          questionId: q.id,
          studentAnswer: studentAns,
          isCorrect: null,
          pointsEarned: provisional,
          maxPoints: Number(pointPerQuestion.toFixed(2)),
        });
        reviewDetails.push({
          questionId: q.id,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          isCorrect: null,
        });
      } else {
        const ok = isObjectiveCorrect(q, studentAns);
        const earned = ok ? Number(pointPerQuestion.toFixed(2)) : 0;
        totalEarned += earned;
        objectiveEarned += earned;
        if (!ok) {
          const lessonObj = db.lessons.find((l) => l.id === q.lessonId);
          if (lessonObj) weakTopicSet.add(lessonObj.title);
        }
        answerRecords.push({
          questionId: q.id,
          studentAnswer: studentAns,
          isCorrect: ok,
          pointsEarned: earned,
          maxPoints: Number(pointPerQuestion.toFixed(2)),
        });
        reviewDetails.push({
          questionId: q.id,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          isCorrect: ok,
        });
      }
    }

    const finalScore = Math.min(10, Number(totalEarned.toFixed(2)));
    const autoComment =
      finalScore >= 8
        ? 'Hoàn thành xuất sắc phần kiến thức Vật sống. Cần tiếp tục phát huy!'
        : finalScore >= 6.5
          ? 'Nắm được kiến thức cơ bản. Nên ôn lại các câu hỏi còn sai ở phần giải thích.'
          : 'Cần củng cố thêm lý thuyết trọng tâm và luyện tập thêm cùng Trợ giảng AI.';

    const submission: ExamSubmission = {
      id: `sub_${crypto.randomUUID()}`,
      examId: exam.id,
      examTitle: exam.title,
      studentId: student.id,
      studentName: student.fullName,
      grade: student.grade,
      score: finalScore,
      objectiveScore: Number(objectiveEarned.toFixed(2)),
      maxScore: 10,
      answers: answerRecords,
      teacherComment: hasEssay
        ? `${autoComment} (Phần tự luận đã chấm sơ bộ, giáo viên có thể chấm bổ sung).`
        : autoComment,
      submittedAt: new Date().toISOString(),
    };

    db.submissions.push(submission);
    for (const topic of weakTopicSet) {
      if (!student.weakTopics.includes(topic)) {
        student.weakTopics.push(topic);
      }
    }
    student.lastActiveAt = submission.submittedAt;
    recalculateStudentMetrics(student.id);
    saveDb();

    res.json({
      submission,
      reviewDetails,
      profile: student,
    });
  });

  // Grade-level anonymous scoreboard summary (never exposes other students' personal data)
  app.get('/api/exams/:examId/stats', requireStudent, (req: AuthenticatedRequest, res) => {
    const examSubs = db.submissions.filter((s) => s.examId === req.params.examId);
    const total = examSubs.length;
    const avg = total > 0 ? Number((examSubs.reduce((a, b) => a + b.score, 0) / total).toFixed(2)) : null;
    const highest = total > 0 ? Math.max(...examSubs.map((s) => s.score)) : null;
    const mySubs = examSubs.filter((s) => s.studentId === req.student!.id);
    res.json({ totalSubmissions: total, averageScore: avg, highestScore: highest, mySubmissions: mySubs });
  });

  // ==================== AI BIOLOGY TUTOR (GEMINI SERVER-SIDE) ====================
  app.post('/api/ai/chat', requireStudent, async (req: AuthenticatedRequest, res) => {
    const student = req.student!;
    const { persona, mode, message, imageBase64, imageMimeType } = req.body as {
      persona?: AiPersona;
      mode?: AiMode;
      message?: string;
      imageBase64?: string;
      imageMimeType?: string;
    };

    const resolvedPersona: AiPersona = persona ?? 'co_ai';
    if (resolvedPersona !== 'co_ai') {
      res.status(400).json({ error: 'Nhân vật AI không hợp lệ.' });
      return;
    }
    if (mode !== 'tutor' && mode !== 'quick_grade') {
      res.status(400).json({ error: 'Chế độ hỗ trợ AI không hợp lệ.' });
      return;
    }

    const trimmedMsg = typeof message === 'string' ? message.trim().slice(0, 2000) : '';
    if (!trimmedMsg && !imageBase64) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi hoặc tải lên ảnh bài tập.' });
      return;
    }

    if (imageBase64) {
      const allowedMimes = new Set(['image/png', 'image/jpeg', 'image/webp']);
      if (!imageMimeType || !allowedMimes.has(imageMimeType)) {
        res.status(400).json({ error: 'Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.' });
        return;
      }
      if (imageBase64.length > 7_000_000) {
        res.status(400).json({ error: 'Kích thước ảnh quá lớn (tối đa 5MB).' });
        return;
      }
    }

    const history = db.aiChats[student.id] || [];

    try {
      const aiResult = await askBiologyTutor({
        grade: student.grade,
        persona: resolvedPersona,
        mode,
        studentName: student.fullName,
        message: trimmedMsg,
        history: history.map((h) => ({ role: h.role, text: h.text })),
        imageBase64,
        imageMimeType,
        config: db.aiConfig,
      });

      const now = new Date().toISOString();
      const userEntry = {
        id: `msg_${crypto.randomUUID()}`,
        role: 'user' as const,
        persona: resolvedPersona,
        mode,
        text: trimmedMsg || '[Đã gửi hình ảnh bài tập Sinh học]',
        imagePreview: imageBase64 ? `data:${imageMimeType};base64,${imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64}` : undefined,
        createdAt: now,
      };
      const assistantEntry = {
        id: `msg_${crypto.randomUUID()}`,
        role: 'assistant' as const,
        persona: resolvedPersona,
        mode,
        text: aiResult.text,
        createdAt: new Date().toISOString(),
      };

      const nextHistory = [...history, userEntry, assistantEntry].slice(-40);
      db.aiChats[student.id] = nextHistory;
      student.aiQuestionCount += 1;
      student.lastActiveAt = assistantEntry.createdAt;
      saveDb();

      res.json({
        reply: assistantEntry,
        messages: nextHistory,
        aiQuestionCount: student.aiQuestionCount,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối Trợ giảng AI.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/report', requireStudent, (req: AuthenticatedRequest, res) => {
    const student = req.student!;
    const { messageId, reason } = req.body as { messageId?: string; reason?: string };
    const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 500) : '';
    if (!messageId || !cleanReason) {
      res.status(400).json({ error: 'Vui lòng mô tả lý do nghi ngờ câu trả lời chưa chính xác.' });
      return;
    }

    const history = db.aiChats[student.id] || [];
    const idx = history.findIndex((m) => m.id === messageId && m.role === 'assistant');
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy nội dung câu trả lời AI để báo cáo.' });
      return;
    }

    const aiMsg = history[idx];
    const prevUserMsg = idx > 0 ? history[idx - 1] : null;
    aiMsg.reported = true;

    db.aiReports.unshift({
      id: `rep_${crypto.randomUUID()}`,
      studentId: student.id,
      studentName: student.fullName,
      grade: student.grade,
      persona: aiMsg.persona,
      mode: aiMsg.mode,
      studentQuestion: prevUserMsg?.text || '(Không rõ câu hỏi)',
      aiResponse: aiMsg.text,
      reason: cleanReason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });

    saveDb();
    res.json({ ok: true, messages: history });
  });

  // ==================== ADMIN AUTHENTICATION & MANAGEMENT ====================
  app.get('/api/admin/status', (_req, res) => {
    const envConfigured = isEnvAdminConfigured();
    const needsBootstrap = !envConfigured && !db.adminAccount;
    res.json({
      needsBootstrap,
      envConfigured,
      geminiConfigured: isGeminiConfigured(),
      configuredEmail: envConfigured
        ? process.env.ADMIN_EMAIL || 'admin@thcshiepphuoc.edu.vn'
        : db.adminAccount?.email || null,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    if (isEnvAdminConfigured() || db.adminAccount) {
      res.status(409).json({ error: 'Tài khoản Quản trị viên đã được thiết lập trước đó.' });
      return;
    }
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPass = typeof password === 'string' ? password : '';

    if (!cleanEmail || !cleanEmail.includes('@')) {
      res.status(400).json({ error: 'Vui lòng nhập địa chỉ email hợp lệ cho giáo viên/quản trị viên.' });
      return;
    }
    if (cleanPass.length < 6) {
      res.status(400).json({ error: 'Mật khẩu quản trị viên phải có ít nhất 6 ký tự.' });
      return;
    }

    const { salt, hash } = hashPassword(cleanPass);
    db.adminAccount = {
      email: cleanEmail,
      salt,
      passwordHash: hash,
      updatedAt: new Date().toISOString(),
    };
    saveDb();

    const token = signToken({ role: 'admin', sub: 'admin', email: cleanEmail });
    res.status(201).json({ token, email: cleanEmail });
  });

  app.post('/api/admin/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPass = typeof password === 'string' ? password : '';

    if (!cleanEmail || !cleanPass) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ Email và Mật khẩu.' });
      return;
    }

    if (isEnvAdminConfigured()) {
      const envEmail = (process.env.ADMIN_EMAIL || 'admin@thcshiepphuoc.edu.vn').trim().toLowerCase();
      const envPass = process.env.ADMIN_PASSWORD || '';
      const emailOk = cleanEmail === envEmail;
      const passBuf = Buffer.from(cleanPass, 'utf-8');
      const expectedBuf = Buffer.from(envPass, 'utf-8');
      const passOk = passBuf.length === expectedBuf.length && crypto.timingSafeEqual(passBuf, expectedBuf);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: 'Email hoặc mật khẩu Quản trị viên không chính xác.' });
        return;
      }
      const token = signToken({ role: 'admin', sub: 'admin', email: envEmail });
      res.json({ token, email: envEmail });
      return;
    }

    if (!db.adminAccount) {
      res.status(400).json({ error: 'Chưa khởi tạo tài khoản Quản trị viên. Vui lòng thiết lập lần đầu.' });
      return;
    }

    if (
      cleanEmail !== db.adminAccount.email.toLowerCase() ||
      !verifyPassword(cleanPass, db.adminAccount.salt, db.adminAccount.passwordHash)
    ) {
      res.status(401).json({ error: 'Email hoặc mật khẩu Quản trị viên không chính xác.' });
      return;
    }

    const token = signToken({ role: 'admin', sub: 'admin', email: db.adminAccount.email });
    res.json({ token, email: db.adminAccount.email });
  });

  // Verify Firebase Auth ID Token cryptographically (RS256 against Google public x509 certs)
  let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;
  async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email: string; emailVerified: boolean }> {
    const parts = idToken.split('.');
    if (parts.length !== 3) throw new Error('Firebase token không hợp lệ.');
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) {
      throw new Error('Thuật toán ký Firebase token không hợp lệ.');
    }

    if (!cachedCerts || Date.now() > cachedCerts.expiresAt) {
      const certRes = await fetch(
        'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
      );
      if (!certRes.ok) throw new Error('Không thể tải chứng chỉ xác thực Firebase.');
      const certs = (await certRes.json()) as Record<string, string>;
      cachedCerts = { certs, expiresAt: Date.now() + 30 * 60 * 1000 };
    }

    const pem = cachedCerts.certs[header.kid];
    if (!pem) throw new Error('Không tìm thấy chứng chỉ khóa công khai Firebase phù hợp.');

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signature = Buffer.from(sigB64, 'base64url');
    if (!verifier.verify(pem, signature)) {
      throw new Error('Chữ ký Firebase ID token không hợp lệ.');
    }

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean;
    };

    const fbCfg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf-8')
    ) as { projectId: string };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== fbCfg.projectId) {
      throw new Error('Firebase project ID không khớp.');
    }
    if (payload.iss !== `https://securetoken.google.com/${fbCfg.projectId}`) {
      throw new Error('Firebase issuer không khớp.');
    }
    if (!payload.sub || !payload.exp || payload.exp <= nowSec) {
      throw new Error('Phiên đăng nhập Firebase đã hết hạn.');
    }
    if (!payload.email || !payload.email_verified) {
      throw new Error('Tài khoản Firebase cần xác minh email.');
    }

    return { uid: payload.sub, email: payload.email, emailVerified: payload.email_verified };
  }

  app.post('/api/admin/firebase-login', async (req, res) => {
    const { idToken } = req.body as { idToken?: string };
    if (!idToken || typeof idToken !== 'string') {
      res.status(400).json({ error: 'Thiếu Firebase ID token.' });
      return;
    }
    try {
      const verified = await verifyFirebaseIdToken(idToken);
      const allowedEmails = new Set(
        [
          'nguyenthihongtham.shtu@gmail.com',
          process.env.ADMIN_EMAIL?.trim().toLowerCase(),
          db.adminAccount?.email?.trim().toLowerCase(),
        ].filter((v): v is string => Boolean(v))
      );

      if (!allowedEmails.has(verified.email.trim().toLowerCase())) {
        res.status(403).json({
          error: `Tài khoản ${verified.email} chưa được cấp quyền Quản trị viên Trường THCS Hiệp Phước.`,
        });
        return;
      }

      const token = signToken({ role: 'admin', sub: verified.uid, email: verified.email });
      res.json({ token, email: verified.email });
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? err.message : 'Xác thực Firebase thất bại.',
      });
    }
  });

  app.get('/api/admin/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({ email: req.auth?.email, role: 'admin' });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const recentAiLogs = Object.entries(db.aiChats).flatMap(([studentId, messages]) => {
      const st = db.students.find((s) => s.id === studentId);
      return messages.map((m) => ({
        ...m,
        studentId,
        studentName: st?.fullName || 'Học sinh',
        grade: st?.grade || 8,
      }));
    });
    recentAiLogs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      students: db.students,
      lessons: db.lessons,
      questions: db.questions,
      materials: db.materials,
      exams: db.exams,
      submissions: db.submissions,
      practiceAttempts: db.practiceAttempts,
      aiReports: db.aiReports,
      aiConfig: db.aiConfig,
      recentAiLogs: recentAiLogs.slice(0, 60),
      geminiConfigured: isGeminiConfigured(),
    });
  });

  app.delete('/api/admin/students/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    db.students = db.students.filter((s) => s.id !== id);
    db.submissions = db.submissions.filter((s) => s.studentId !== id);
    db.practiceAttempts = db.practiceAttempts.filter((p) => p.studentId !== id);
    delete db.aiChats[id];
    saveDb();
    res.json({ ok: true });
  });

  // Lessons CRUD
  const sanitizeSafeUrl = (raw?: string): string | undefined => {
    const val = raw?.trim();
    if (!val) return undefined;
    if (val.startsWith('/src/assets/')) return val;
    try {
      const parsed = new URL(val);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
    } catch {
      return undefined;
    }
    return undefined;
  };

  app.post('/api/admin/lessons', requireAdmin, (req, res) => {
    const body = req.body as Partial<Lesson>;
    if ((body.grade !== 8 && body.grade !== 9) || !body.title?.trim() || !body.chapter?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ khối lớp (8 hoặc 9), chương và tên bài giảng.' });
      return;
    }
    const newLesson: Lesson = {
      id: `khtn${body.grade}-${crypto.randomUUID().slice(0, 8)}`,
      grade: body.grade,
      chapter: body.chapter.trim(),
      lessonNumber: Number(body.lessonNumber) || 1,
      title: body.title.trim(),
      summary: (body.summary || '').trim(),
      theorySections: Array.isArray(body.theorySections) ? body.theorySections : [],
      imageUrl: sanitizeSafeUrl(body.imageUrl),
      imageCaption: body.imageCaption?.trim() || undefined,
      videoUrl: sanitizeSafeUrl(body.videoUrl),
      mindMap: Array.isArray(body.mindMap) ? body.mindMap : [],
      glossary: Array.isArray(body.glossary) ? body.glossary : [],
      updatedAt: new Date().toISOString(),
    };
    db.lessons.push(newLesson);
    saveDb();
    res.status(201).json({ lesson: newLesson });
  });

  app.put('/api/admin/lessons/:id', requireAdmin, (req, res) => {
    const idx = db.lessons.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy bài giảng.' });
      return;
    }
    const body = req.body as Partial<Lesson>;
    const current = db.lessons[idx];
    db.lessons[idx] = {
      ...current,
      grade: body.grade === 8 || body.grade === 9 ? body.grade : current.grade,
      chapter: body.chapter?.trim() || current.chapter,
      lessonNumber: body.lessonNumber !== undefined ? Number(body.lessonNumber) : current.lessonNumber,
      title: body.title?.trim() || current.title,
      summary: body.summary !== undefined ? body.summary.trim() : current.summary,
      theorySections: Array.isArray(body.theorySections) ? body.theorySections : current.theorySections,
      imageUrl: body.imageUrl !== undefined ? sanitizeSafeUrl(body.imageUrl) : current.imageUrl,
      imageCaption: body.imageCaption !== undefined ? body.imageCaption.trim() || undefined : current.imageCaption,
      videoUrl: body.videoUrl !== undefined ? sanitizeSafeUrl(body.videoUrl) : current.videoUrl,
      mindMap: Array.isArray(body.mindMap) ? body.mindMap : current.mindMap,
      glossary: Array.isArray(body.glossary) ? body.glossary : current.glossary,
      updatedAt: new Date().toISOString(),
    };
    saveDb();
    res.json({ lesson: db.lessons[idx] });
  });

  app.delete('/api/admin/lessons/:id', requireAdmin, (req, res) => {
    db.lessons = db.lessons.filter((l) => l.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  // Study Materials CRUD (supports Firebase Storage URL or safe local file upload)
  app.post('/api/admin/materials', requireAdmin, (req, res) => {
    const { grade, lessonId, title, description, type, content, fileName, fileBase64, externalFileUrl } = req.body as {
      grade?: GradeLevel;
      lessonId?: string;
      title?: string;
      description?: string;
      type?: StudyMaterial['type'];
      content?: string;
      fileName?: string;
      fileBase64?: string;
      externalFileUrl?: string;
    };

    if ((grade !== 8 && grade !== 9) || !title?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập khối lớp và tiêu đề tài liệu.' });
      return;
    }

    let storedFileUrl: string | undefined = sanitizeSafeUrl(externalFileUrl);
    let storedFileName: string | undefined = fileName ? path.basename(fileName) : undefined;

    if (!storedFileUrl && fileBase64 && fileName) {
      const ext = path.extname(fileName).toLowerCase();
      if (!SAFE_UPLOAD_EXTS.has(ext)) {
        res.status(400).json({ error: 'Định dạng tệp không được hỗ trợ.' });
        return;
      }
      const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length > 6 * 1024 * 1024) {
        res.status(400).json({ error: 'Kích thước tệp tối đa là 6MB.' });
        return;
      }
      const diskName = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}${ext}`;
      const uploadsDir = getUploadsDir();
      const targetPath = path.resolve(uploadsDir, diskName);
      if (!targetPath.startsWith(uploadsDir + path.sep)) {
        res.status(400).json({ error: 'Đường dẫn tệp không hợp lệ.' });
        return;
      }
      fs.writeFileSync(targetPath, buffer);
      storedFileUrl = `/api/uploads/${diskName}`;
      storedFileName = path.basename(fileName);
    }

    const material: StudyMaterial = {
      id: `mat_${crypto.randomUUID().slice(0, 8)}`,
      grade,
      lessonId: lessonId || undefined,
      title: title.trim(),
      description: (description || '').trim(),
      type: type || 'Tóm tắt kiến thức',
      content: (content || '').trim(),
      fileUrl: storedFileUrl,
      fileName: storedFileName,
      createdAt: new Date().toISOString(),
    };

    db.materials.unshift(material);
    saveDb();
    res.status(201).json({ material });
  });

  app.delete('/api/admin/materials/:id', requireAdmin, (req, res) => {
    db.materials = db.materials.filter((m) => m.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  // Question Bank CRUD
  app.post('/api/admin/questions', requireAdmin, (req, res) => {
    const body = req.body as Partial<Question>;
    const allowedTypes: QuestionType[] = ['mcq', 'true_false', 'short_answer', 'essay'];
    if (
      (body.grade !== 8 && body.grade !== 9) ||
      !body.lessonId ||
      !body.type ||
      !allowedTypes.includes(body.type) ||
      !body.prompt?.trim() ||
      !body.correctAnswer?.trim()
    ) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ khối lớp, bài học, loại câu hỏi, đề bài và đáp án.' });
      return;
    }

    const q: Question = {
      id: `q${body.grade}-${crypto.randomUUID().slice(0, 8)}`,
      grade: body.grade,
      lessonId: body.lessonId,
      type: body.type,
      prompt: body.prompt.trim(),
      options: body.type === 'mcq' && Array.isArray(body.options) ? body.options.slice(0, 4) : undefined,
      correctAnswer: body.correctAnswer.trim(),
      explanation: (body.explanation || '').trim(),
      difficulty: body.difficulty || 'Thông hiểu',
    };
    db.questions.unshift(q);
    saveDb();
    res.status(201).json({ question: q });
  });

  app.put('/api/admin/questions/:id', requireAdmin, (req, res) => {
    const idx = db.questions.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
      return;
    }
    const body = req.body as Partial<Question>;
    const current = db.questions[idx];
    db.questions[idx] = {
      ...current,
      ...body,
      id: current.id,
    };
    saveDb();
    res.json({ question: db.questions[idx] });
  });

  app.delete('/api/admin/questions/:id', requireAdmin, (req, res) => {
    db.questions = db.questions.filter((q) => q.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  // Exams CRUD
  app.post('/api/admin/exams', requireAdmin, (req, res) => {
    const body = req.body as Partial<Exam>;
    if (
      (body.grade !== 8 && body.grade !== 9) ||
      !body.title?.trim() ||
      !Array.isArray(body.questionIds) ||
      body.questionIds.length === 0
    ) {
      res.status(400).json({ error: 'Vui lòng nhập tên đề, khối lớp và chọn ít nhất 1 câu hỏi.' });
      return;
    }
    const exam: Exam = {
      id: `exam-${body.grade}-${crypto.randomUUID().slice(0, 8)}`,
      title: body.title.trim(),
      grade: body.grade,
      classLabel: (body.classLabel || `Khối ${body.grade}`).trim(),
      durationMinutes: Math.max(5, Math.min(90, Number(body.durationMinutes) || 15)),
      questionIds: body.questionIds,
      isPublished: body.isPublished !== false,
      createdAt: new Date().toISOString(),
    };
    db.exams.unshift(exam);
    saveDb();
    res.status(201).json({ exam });
  });

  app.put('/api/admin/exams/:id', requireAdmin, (req, res) => {
    const idx = db.exams.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy đề kiểm tra.' });
      return;
    }
    const body = req.body as Partial<Exam>;
    db.exams[idx] = {
      ...db.exams[idx],
      ...body,
      id: db.exams[idx].id,
    };
    saveDb();
    res.json({ exam: db.exams[idx] });
  });

  app.delete('/api/admin/exams/:id', requireAdmin, (req, res) => {
    db.exams = db.exams.filter((e) => e.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  // Submissions / Gradebook management
  app.put('/api/admin/submissions/:id', requireAdmin, (req, res) => {
    const sub = db.submissions.find((s) => s.id === req.params.id);
    if (!sub) {
      res.status(404).json({ error: 'Không tìm thấy bài nộp.' });
      return;
    }
    const { score, teacherComment } = req.body as { score?: number; teacherComment?: string };
    if (typeof score === 'number' && score >= 0 && score <= 10) {
      sub.score = Number(score.toFixed(2));
    }
    if (typeof teacherComment === 'string') {
      sub.teacherComment = teacherComment.trim();
    }
    recalculateStudentMetrics(sub.studentId);
    saveDb();
    res.json({ submission: sub });
  });

  // AI Content & Gemini API Check
  app.put('/api/admin/ai-config', requireAdmin, (req, res) => {
    const { coAiPrompt, strictScopeGuard, allowImageAnalysis } = req.body as Partial<typeof db.aiConfig>;
    if (typeof coAiPrompt === 'string' && coAiPrompt.trim()) db.aiConfig.coAiPrompt = coAiPrompt.trim();
    if (typeof strictScopeGuard === 'boolean') db.aiConfig.strictScopeGuard = strictScopeGuard;
    if (typeof allowImageAnalysis === 'boolean') db.aiConfig.allowImageAnalysis = allowImageAnalysis;
    saveDb();
    res.json({ aiConfig: db.aiConfig });
  });

  app.post('/api/admin/ai-test', requireAdmin, async (_req, res) => {
    try {
      const result = await testGeminiConnection();
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể kết nối Gemini API.';
      res.status(502).json({ error: msg });
    }
  });

  // Moderation of Reported AI Responses
  app.put('/api/admin/reports/:id', requireAdmin, (req, res) => {
    const rep = db.aiReports.find((r) => r.id === req.params.id);
    if (!rep) {
      res.status(404).json({ error: 'Không tìm thấy báo cáo.' });
      return;
    }
    const { status, teacherCorrection } = req.body as {
      status?: 'resolved' | 'dismissed';
      teacherCorrection?: string;
    };
    if (status === 'resolved' || status === 'dismissed') {
      rep.status = status;
    }
    if (typeof teacherCorrection === 'string') {
      rep.teacherCorrection = teacherCorrection.trim();
    }
    rep.resolvedAt = new Date().toISOString();
    saveDb();
    res.json({ report: rep });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // ==================== VITE DEV / PROD STATIC SERVING ====================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      })
    );
    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite middleware:', err);
    });
    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const resolvePort = (): number => {
    const portFlagIdx = process.argv.indexOf('--port');
    if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
      const cliPort = Number(process.argv[portFlagIdx + 1]);
      if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
    }
    const envPort = Number(process.env.PORT);
    if (!isProd && envPort === Number(process.env.NGINX_PORT)) {
      return Number(process.env.DEFAULT_APP_PORT) || 3000;
    }
    return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
  };

  const port = resolvePort();
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

createApp();
