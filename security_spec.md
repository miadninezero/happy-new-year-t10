# Security Specification — JAN/01 Sealed New Year Notes

## 1. Data Invariants
1. **Split-Collection Time-Lock**: Message bodies live exclusively in `/capsuleSecrets/{noteId}` and never inside `/capsules/{noteId}`.
2. **Server-Enforced Unlock Gate**: Before `2027-01-01T00:00:00Z` (`timestamp.date(2027, 1, 1)`), only the original writer (`resource.data.authorUid == request.auth.uid`) may read `/capsuleSecrets/{noteId}`. Even the verified owner (`nnyad90@gmail.com`) receives `PERMISSION_DENIED` until `request.time >= timestamp.date(2027, 1, 1)`.
3. **Owner Visibility of Envelopes**: The verified owner (`request.auth.token.email == 'nnyad90@gmail.com' && request.auth.token.email_verified == true`) may read `/capsules/{noteId}` envelopes before and after unlock to see avatars, display names (or `'Anonymous'`), accent colors, and character counts.
4. **Zero PII**: Neither collection accepts `email`, `phone`, `photoURL`, or arbitrary shadow fields.
5. **Strict Anonymity Consistency**: Whenever `isAnonymous == true`, `displayName` must equal `'Anonymous'`.
6. **Atomic Creation**: Creating a `/capsules/{noteId}` document requires creating its paired `/capsuleSecrets/{noteId}` document in the same batch (`existsAfter` + matching `authorUid`), and vice versa.
7. **Immutable Identity & Creation Timestamp**: `authorUid` and `createdAt` (and `noteId` on secrets) can never change on update. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
8. **Post-Unlock Freeze**: Neither writers nor owners can edit notes or secrets once `request.time >= timestamp.date(2027, 1, 1)`.
9. **Path Hardening**: All single-document operations validate `noteId` against `^[a-zA-Z0-9_\-]+$` (max length 128).
10. **Reader Gmail Auth vs. Guest Writer Submission**: Writers may submit new notes atomically without signing in strictly using `authorUid: 'guest'`. Guest notes cannot be read, updated, or deleted without verified owner sign-in. Signed-in writes still require `request.auth.token.email_verified == true` and `authorUid == request.auth.uid` (`!= 'guest'`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Early Owner Read of Secret**: Verified owner calls `getDoc` on `/capsuleSecrets/note_1` when `request.time < 2027-01-01` -> **DENY**.
2. **Unverified Owner Email Spoof**: User with `email: 'nnyad90@gmail.com'` and `email_verified: false` calls `list` on `/capsules` -> **DENY**.
3. **Cross-User / Guest Envelope Read**: Unauthenticated guest or non-owner User B reads `/capsules/note_1` (including guest notes) -> **DENY**.
4. **Cross-User / Guest Secret Read**: Unauthenticated guest or non-owner User B reads `/capsuleSecrets/note_1` -> **DENY**.
5. **Identity Spoofing on Create**: Guest submits `authorUid: 'user_b_uid'` or User A submits `authorUid: 'guest'` -> **DENY**.
6. **Shadow Field / PII Injection**: User submits `{ email: 'spy@example.com' }` on `/capsules/note_3` -> **DENY**.
7. **Broken Anonymity Flag**: User sets `{ isAnonymous: true, displayName: 'Real Name' }` -> **DENY**.
8. **Oversized Message / Value Poisoning**: User submits `/capsuleSecrets/note_4` with a 5000-char `body` -> **DENY**.
9. **Invalid Pixel Grid Payload**: User submits `avatarGrid: '<script>alert(1)</script>'` -> **DENY**.
10. **Orphaned Envelope Create**: User writes `/capsules/note_5` without writing `/capsuleSecrets/note_5` in the same batch -> **DENY**.
11. **Backdated Timestamp Spoofing**: User sets `createdAt` to a client timestamp in the past -> **DENY**.
12. **Path Variable Poisoning**: User creates `/capsules/bad$id!@#` with invalid characters -> **DENY**.
