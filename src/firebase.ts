import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';
import {
  AiReport,
  AiSystemConfig,
  Exam,
  ExamSubmission,
  Lesson,
  Question,
  StudentProfile,
  StudyMaterial,
} from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionChecked = false;
export async function testConnection(): Promise<boolean> {
  if (connectionChecked) return true;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Vui lòng kiểm tra lại cấu hình kết nối Firebase Firestore.');
    }
    return false;
  }
}

export function subscribeFirebaseAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInAdminWithGoogle(): Promise<{ user: User; idToken: string }> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
}

export async function signInAdminWithFirebaseEmail(
  email: string,
  password: string
): Promise<{ user: User; idToken: string }> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function uploadMaterialToFirebaseStorage(
  file: File
): Promise<{ fileUrl: string; fileName: string }> {
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `materials/${safeName}`);
  await uploadBytes(storageRef, file);
  const fileUrl = await getDownloadURL(storageRef);
  return { fileUrl, fileName: file.name };
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export async function syncOverviewToFirestore(payload: {
  lessons: Lesson[];
  materials: StudyMaterial[];
  questions: Question[];
  exams: Exam[];
  students: StudentProfile[];
  submissions: ExamSubmission[];
  aiReports: AiReport[];
  aiConfig: AiSystemConfig;
}): Promise<number> {
  if (!auth.currentUser) {
    throw new Error('Cần đăng nhập Firebase Auth (Google) để đồng bộ lên Cloud Firestore.');
  }

  let syncedCount = 0;
  try {
    const batch = writeBatch(db);

    for (const l of payload.lessons.slice(0, 80)) {
      batch.set(
        doc(db, 'lessons', l.id),
        stripUndefined({
          id: l.id,
          grade: l.grade,
          chapter: l.chapter,
          lessonNumber: l.lessonNumber,
          title: l.title,
          summary: l.summary,
          theorySections: l.theorySections,
          imageUrl: l.imageUrl,
          imageCaption: l.imageCaption,
          videoUrl: l.videoUrl,
          mindMap: l.mindMap,
          glossary: l.glossary,
          updatedAt: l.updatedAt,
        })
      );
      syncedCount++;
    }

    for (const m of payload.materials.slice(0, 60)) {
      batch.set(
        doc(db, 'materials', m.id),
        stripUndefined({
          id: m.id,
          grade: m.grade,
          lessonId: m.lessonId,
          title: m.title,
          description: m.description,
          type: m.type,
          content: m.content,
          fileUrl: m.fileUrl,
          fileName: m.fileName,
          createdAt: m.createdAt,
        })
      );
      syncedCount++;
    }

    for (const q of payload.questions.slice(0, 100)) {
      batch.set(
        doc(db, 'questions', q.id),
        stripUndefined({
          id: q.id,
          grade: q.grade,
          lessonId: q.lessonId,
          type: q.type,
          prompt: q.prompt,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          difficulty: q.difficulty,
        })
      );
      syncedCount++;
    }

    for (const ex of payload.exams.slice(0, 40)) {
      batch.set(
        doc(db, 'exams', ex.id),
        stripUndefined({
          id: ex.id,
          title: ex.title,
          grade: ex.grade,
          classLabel: ex.classLabel,
          durationMinutes: ex.durationMinutes,
          questionIds: ex.questionIds,
          isPublished: ex.isPublished,
          createdAt: ex.createdAt,
        })
      );
      syncedCount++;
    }

    for (const st of payload.students.slice(0, 100)) {
      batch.set(
        doc(db, 'students', st.id),
        stripUndefined({
          id: st.id,
          studentCode: st.studentCode,
          fullName: st.fullName,
          normalizedName: st.normalizedName,
          grade: st.grade,
          classRoom: st.classRoom,
          aiQuestionCount: st.aiQuestionCount,
          completedLessonIds: st.completedLessonIds,
          practiceCount: st.practiceCount,
          examCount: st.examCount,
          averageScore: st.averageScore,
          weakTopics: st.weakTopics,
          createdAt: st.createdAt,
          lastActiveAt: st.lastActiveAt,
        })
      );
      syncedCount++;
    }

    for (const sub of payload.submissions.slice(0, 100)) {
      batch.set(
        doc(db, 'submissions', sub.id),
        stripUndefined({
          id: sub.id,
          examId: sub.examId,
          examTitle: sub.examTitle,
          studentId: sub.studentId,
          studentName: sub.studentName,
          grade: sub.grade,
          score: sub.score,
          objectiveScore: sub.objectiveScore,
          maxScore: sub.maxScore,
          answers: sub.answers,
          teacherComment: sub.teacherComment,
          submittedAt: sub.submittedAt,
        })
      );
      syncedCount++;
    }

    for (const rep of payload.aiReports.slice(0, 60)) {
      batch.set(
        doc(db, 'aiReports', rep.id),
        stripUndefined({
          id: rep.id,
          studentId: rep.studentId,
          studentName: rep.studentName,
          grade: rep.grade,
          persona: rep.persona,
          mode: rep.mode,
          studentQuestion: rep.studentQuestion,
          aiResponse: rep.aiResponse,
          reason: rep.reason,
          status: rep.status,
          teacherCorrection: rep.teacherCorrection,
          createdAt: rep.createdAt,
          resolvedAt: rep.resolvedAt,
        })
      );
      syncedCount++;
    }

    batch.set(
      doc(db, 'config', 'ai_system'),
      stripUndefined({
        coAiPrompt: payload.aiConfig.coAiPrompt,
        strictScopeGuard: payload.aiConfig.strictScopeGuard,
        allowImageAnalysis: payload.aiConfig.allowImageAnalysis,
        modelName: payload.aiConfig.modelName,
      })
    );
    syncedCount++;

    await batch.commit();
    return syncedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_sync');
  }
}

export async function fetchPublicLessonsFromFirestore(): Promise<Lesson[]> {
  const path = 'lessons';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Lesson);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function ensureAdminFirestoreDoc(user: User): Promise<void> {
  const path = `admins/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'admins', user.uid),
      {
        uid: user.uid,
        email: user.email || '',
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export { firebaseConfig };
