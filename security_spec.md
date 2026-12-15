# Security Specification — PyRover Akademi Firestore Rules

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false;`).
2. **Strict Owner Isolation (PII & Private Progress)**: `/users/{userId}` and `/users/{userId}/solutions/{solutionId}` may ONLY be read or written by the verified authenticated user whose `request.auth.uid == userId` (`request.auth.token.email_verified == true`).
3. **Master Gate**: Subcollection `/users/{userId}/solutions/{solutionId}` verifies the parent profile `/users/{userId}` exists (`exists(...)`) on create/update/delete and that `incoming().ownerId == userId == request.auth.uid`.
4. **Immutable Fields**: `uid`, `ownerId`, `levelId`, and `createdAt` can never be mutated on update.
5. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. **Strict Schema & Bounds**: Exact key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on action-branched updates), strict string `.size()` caps, bounded arrays (`completedLevels.size() <= 10`, `earnedBadges.size() <= 15`), and valid path IDs (`isValidId`).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/studentA` with `auth = null`.
2. **Cross-User Read (PII/Progress Leak)**: `GET /users/studentB` as `studentA`.
3. **Unverified Email Write**: `CREATE /users/studentA` with `auth.token.email_verified = false`.
4. **Identity Spoofing on Create**: `CREATE /users/studentA` with `uid: "studentB"`.
5. **Shadow / Ghost Field Injection**: `CREATE /users/studentA` adding `isAdmin: true` or `role: "admin"`.
6. **Value Poisoning (Oversized Display Name)**: `UPDATE /users/studentA` with `displayName` of 500 chars.
7. **Unbounded Array Injection**: `UPDATE /users/studentA` with `earnedBadges` containing 50 strings.
8. **Invalid Enum Injection**: `UPDATE /users/studentA` with `gradeLevel: "Hacked"`.
9. **Client Timestamp Forgery**: `CREATE /users/studentA` with arbitrary past `createdAt` instead of `request.time`.
10. **Immutable Field Tampering**: `UPDATE /users/studentA` attempting to change `uid` or `createdAt`.
11. **Orphaned Subcollection Solution**: `CREATE /users/studentA/solutions/level_1` when parent `/users/studentA` does not exist.
12. **Resource Poisoning / Invalid Path ID**: `CREATE /users/studentA/solutions/bad$$id` or `code` exceeding 4000 chars.
