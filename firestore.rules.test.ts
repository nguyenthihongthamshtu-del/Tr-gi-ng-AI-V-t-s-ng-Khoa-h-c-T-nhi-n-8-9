/**
 * Security Rules Verification Spec for Firestore Emulator / Rules Unit Testing
 * Covers the "Dirty Dozen" adversarial payloads from security_spec.md.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated read on private student profile', path: '/students/stu_1', op: 'get', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated list on students collection', path: '/students', op: 'list', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin user read on student profile', path: '/students/stu_1', op: 'get', auth: { uid: 'u1', email: 'student@example.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email spoofing admin email', path: '/lessons/khtn8-test', op: 'create', auth: { uid: 'u2', email: 'Nguyenthihongtham.SHTU@gmail.com', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { name: 'Privilege escalation into /admins', path: '/admins/u1', op: 'create', auth: { uid: 'u1', email: 'attacker@example.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Shadow ghost field on lesson create', path: '/lessons/khtn8-99', op: 'create', auth: { uid: 'admin', email: 'Nguyenthihongtham.SHTU@gmail.com', email_verified: true }, payload: { isSystemVerified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Invalid ID poisoning on lesson create', path: '/lessons/invalid.id$123', op: 'create', auth: { uid: 'admin', email: 'Nguyenthihongtham.SHTU@gmail.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated question answer-key list', path: '/questions', op: 'list', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated read of unpublished exam', path: '/exams/exam-draft', op: 'get', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Out-of-scope grade 6 lesson injection', path: '/lessons/khtn6-1', op: 'create', auth: { uid: 'admin', email: 'Nguyenthihongtham.SHTU@gmail.com', email_verified: true }, payload: { grade: 6 }, expected: 'PERMISSION_DENIED' },
  { name: 'Oversized title string (>240 chars)', path: '/materials/mat-big', op: 'create', auth: { uid: 'admin', email: 'Nguyenthihongtham.SHTU@gmail.com', email_verified: true }, payload: { title: 'A'.repeat(300) }, expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin update on moderation report', path: '/aiReports/rep-1', op: 'update', auth: { uid: 'u1', email: 'student@example.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
] as const;
