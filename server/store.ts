import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AiChatMessage,
  AiReport,
  AiSystemConfig,
  Exam,
  ExamSubmission,
  Lesson,
  PracticeAttempt,
  Question,
  StudentProfile,
  StudyMaterial,
} from '../src/types.ts';
import {
  DEFAULT_AI_CONFIG,
  INITIAL_EXAMS,
  INITIAL_LESSONS,
  INITIAL_MATERIALS,
  INITIAL_QUESTIONS,
} from './seedData.ts';

export interface AdminAccountRecord {
  email: string;
  salt: string;
  passwordHash: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  adminAccount: AdminAccountRecord | null;
  students: StudentProfile[];
  lessons: Lesson[];
  questions: Question[];
  materials: StudyMaterial[];
  exams: Exam[];
  submissions: ExamSubmission[];
  practiceAttempts: PracticeAttempt[];
  aiChats: Record<string, AiChatMessage[]>;
  aiReports: AiReport[];
  aiConfig: AiSystemConfig;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const getUploadsDir = (): string => UPLOADS_DIR;

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function createDefaultDb(): DatabaseSchema {
  return {
    adminAccount: null,
    students: [],
    lessons: structuredClone(INITIAL_LESSONS),
    questions: structuredClone(INITIAL_QUESTIONS),
    materials: structuredClone(INITIAL_MATERIALS),
    exams: structuredClone(INITIAL_EXAMS),
    submissions: [],
    practiceAttempts: [],
    aiChats: {},
    aiReports: [],
    aiConfig: structuredClone(DEFAULT_AI_CONFIG),
  };
}

function loadDb(): DatabaseSchema {
  if (!fs.existsSync(DB_FILE)) {
    const fresh = createDefaultDb();
    saveDb(fresh);
    return fresh;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const defaults = createDefaultDb();
    const rawAiConfig = parsed.aiConfig as Partial<AiSystemConfig> | undefined;
    const rawChats = parsed.aiChats && typeof parsed.aiChats === 'object' ? parsed.aiChats : {};
    const normalizedChats: Record<string, AiChatMessage[]> = {};
    for (const [sid, list] of Object.entries(rawChats)) {
      if (Array.isArray(list)) {
        normalizedChats[sid] = list.map((msg) => ({ ...msg, persona: 'co_ai' as const }));
      }
    }
    const normalizedReports: AiReport[] = Array.isArray(parsed.aiReports)
      ? parsed.aiReports.map((rep) => ({ ...rep, persona: 'co_ai' as const }))
      : [];
    return {
      adminAccount: parsed.adminAccount ?? null,
      students: Array.isArray(parsed.students) ? parsed.students : [],
      lessons: Array.isArray(parsed.lessons) && parsed.lessons.length > 0 ? parsed.lessons : defaults.lessons,
      questions: Array.isArray(parsed.questions) && parsed.questions.length > 0 ? parsed.questions : defaults.questions,
      materials: Array.isArray(parsed.materials) ? parsed.materials : defaults.materials,
      exams: Array.isArray(parsed.exams) ? parsed.exams : defaults.exams,
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
      practiceAttempts: Array.isArray(parsed.practiceAttempts) ? parsed.practiceAttempts : [],
      aiChats: normalizedChats,
      aiReports: normalizedReports,
      aiConfig: {
        coAiPrompt:
          typeof rawAiConfig?.coAiPrompt === 'string' && rawAiConfig.coAiPrompt.trim()
            ? rawAiConfig.coAiPrompt
            : defaults.aiConfig.coAiPrompt,
        strictScopeGuard:
          typeof rawAiConfig?.strictScopeGuard === 'boolean'
            ? rawAiConfig.strictScopeGuard
            : defaults.aiConfig.strictScopeGuard,
        allowImageAnalysis:
          typeof rawAiConfig?.allowImageAnalysis === 'boolean'
            ? rawAiConfig.allowImageAnalysis
            : defaults.aiConfig.allowImageAnalysis,
        modelName:
          typeof rawAiConfig?.modelName === 'string' && rawAiConfig.modelName.trim()
            ? rawAiConfig.modelName
            : defaults.aiConfig.modelName,
      },
    };
  } catch {
    const fresh = createDefaultDb();
    saveDb(fresh);
    return fresh;
  }
}

export const db: DatabaseSchema = loadDb();

export function saveDb(target: DatabaseSchema = db): void {
  const tmpPath = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(target, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_FILE);
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export interface TokenPayload {
  role: 'admin' | 'student';
  sub: string;
  email?: string;
  grade?: 8 | 9;
  exp: number;
}

export function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generateStudentCode(grade: 8 | 9): string {
  let code = '';
  do {
    const num = crypto.randomInt(1000, 9999);
    code = `HP${grade}-${num}`;
  } while (db.students.some((s) => s.studentCode === code));
  return code;
}

export function recalculateStudentMetrics(studentId: string): void {
  const student = db.students.find((s) => s.id === studentId);
  if (!student) return;

  const practices = db.practiceAttempts.filter((p) => p.studentId === studentId);
  const subs = db.submissions.filter((sub) => sub.studentId === studentId);

  student.practiceCount = practices.length;
  student.examCount = subs.length;

  const scores: number[] = [
    ...practices.map((p) => Number(((p.scorePercent / 100) * 10).toFixed(2))),
    ...subs.map((s) => s.score),
  ];

  student.averageScore =
    scores.length > 0 ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : null;

  const weakMap = new Map<string, number>();
  for (const p of practices) {
    if (p.scorePercent < 70) {
      weakMap.set(p.lessonTitle, (weakMap.get(p.lessonTitle) || 0) + 1);
    }
    for (const topic of p.weakTopics) {
      weakMap.set(topic, (weakMap.get(topic) || 0) + 1);
    }
  }
  student.weakTopics = Array.from(weakMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([topic]) => topic);
}
