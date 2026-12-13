# Security Specification: Trợ giảng AI Vật sống – THCS Hiệp Phước

## 1. Data Invariants
1. **Default Deny**: No Firestore collection is readable or writable unless explicitly permitted by a match rule.
2. **Verified Admin Only**: Administrative mutations (`lessons`, `materials`, `questions`, `exams`, `students`, `submissions`, `aiReports`, `config`) require an authenticated Firebase user with `request.auth.token.email_verified == true` AND either the bootstrapped administrator email (`Nguyenthihongtham.SHTU@gmail.com`) or a trusted document in `/admins/{uid}`.
3. **Student PII & Result Isolation**: Student profiles (`/students/{studentId}`), exam submissions (`/submissions/{submissionId}`), question answer keys (`/questions/{questionId}`), and moderation reports (`/aiReports/{reportId}`) are NEVER readable or listable by unauthenticated callers or other students.
4. **Published Exam Gate**: Unauthenticated list/get queries on `/exams/{examId}` are permitted ONLY when `resource.data.isPublished == true`.
5. **Path Variable Hardening & Strict Keys**: Every document ID path variable must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars. Every write payload enforces strict `hasAll` / `hasOnly`, data types, and explicit `.size()` bounds.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Student Read**: `get /students/stu_1` with `auth = null`.
2. **Unauthenticated Student List**: `list /students` with `auth = null`.
3. **Non-Admin Authenticated Student Read**: `get /students/stu_1` with `auth = { uid: 'u1', email: 'student@example.com', email_verified: true }`.
4. **Email Spoofing Without Verification**: `create /lessons/khtn8-test` with `auth = { uid: 'u2', email: 'Nguyenthihongtham.SHTU@gmail.com', email_verified: false }`.
5. **Self-Assigned Admin Escalation**: `create /admins/u1` with `{ uid: 'u1', email: 'attacker@example.com', role: 'admin' }` by non-admin.
6. **Shadow Field Injection on Lesson**: `create /lessons/khtn8-99` by admin with extra ghost field `isSystemVerified: true`.
7. **ID Poisoning**: `create /lessons/bad$id/../../../etc` or 200-char ID string.
8. **Question Bank Answer Key Scraping**: `list /questions` with `auth = null`.
9. **Unpublished Exam Leak**: `get /exams/exam-draft` where `isPublished == false` with `auth = null`.
10. **Grade Tampering**: `create /lessons/khtn6-1` with `grade: 6` (violating Grade 8/9 scope invariant).
11. **Oversized String Exhaustion**: `create /materials/mat-1` with `title` length > 240 chars.
12. **Terminal Moderation Tampering**: `update /aiReports/rep-1` attempting to modify immutable `studentId` or `createdAt` or revert `resolved` status by non-admin.
