// Security Rules Specification Tests for JAN/01 Sealed New Year Notes
// Verifies the 12 Dirty Dozen payloads listed in security_spec.md.
// Run against the Firebase Emulator Suite using @firebase/rules-unit-testing.

export interface RulesTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_TESTS: RulesTestCase[] = [
  {
    id: 1,
    name: 'Early owner read of sealed message body',
    operation: 'get',
    path: 'capsuleSecrets/note_1',
    expected: 'PERMISSION_DENIED',
    rationale: 'Owner cannot read capsuleSecrets when request.time < timestamp.date(2027, 1, 1).',
  },
  {
    id: 2,
    name: 'Unverified owner email spoofing',
    operation: 'list',
    path: 'capsules',
    expected: 'PERMISSION_DENIED',
    rationale: 'isOwner() requires request.auth.token.email_verified == true.',
  },
  {
    id: 3,
    name: 'Cross-user or unauthenticated guest envelope read',
    operation: 'get',
    path: 'capsules/note_1',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only the verified owner or a signed-in non-guest authorUid can read an envelope.',
  },
  {
    id: 4,
    name: 'Cross-user or unauthenticated guest secret read',
    operation: 'get',
    path: 'capsuleSecrets/note_1',
    expected: 'PERMISSION_DENIED',
    rationale: 'Guests and non-owners cannot read any sealed secret body.',
  },
  {
    id: 5,
    name: 'Identity spoofing on create (guest or signed-in)',
    operation: 'create',
    path: 'capsules/note_2',
    expected: 'PERMISSION_DENIED',
    rationale: 'Unauthenticated writers must use authorUid "guest"; signed-in writers must use request.auth.uid != "guest".',
  },
  {
    id: 6,
    name: 'Shadow field / PII injection',
    operation: 'create',
    path: 'capsules/note_3',
    expected: 'PERMISSION_DENIED',
    rationale: 'data.keys().hasOnly(...) rejects email and unknown fields.',
  },
  {
    id: 7,
    name: 'Broken anonymity invariant',
    operation: 'create',
    path: 'capsules/note_3b',
    expected: 'PERMISSION_DENIED',
    rationale: 'isAnonymous == true requires displayName == "Anonymous".',
  },
  {
    id: 8,
    name: 'Oversized message body poisoning',
    operation: 'create',
    path: 'capsuleSecrets/note_4',
    expected: 'PERMISSION_DENIED',
    rationale: 'body.size() must be between 1 and 2000.',
  },
  {
    id: 9,
    name: 'Invalid pixel avatar grid payload',
    operation: 'create',
    path: 'capsules/note_4b',
    expected: 'PERMISSION_DENIED',
    rationale: 'avatarGrid must match ^[0-9a-f]{100}$.',
  },
  {
    id: 10,
    name: 'Orphaned envelope without secret body',
    operation: 'create',
    path: 'capsules/note_5',
    expected: 'PERMISSION_DENIED',
    rationale: 'existsAfter(/capsuleSecrets/{noteId}) must hold atomically.',
  },
  {
    id: 11,
    name: 'Backdated client timestamp spoofing',
    operation: 'create',
    path: 'capsules/note_6',
    expected: 'PERMISSION_DENIED',
    rationale: 'createdAt and updatedAt must equal request.time.',
  },
  {
    id: 12,
    name: 'Path variable poisoning',
    operation: 'create',
    path: 'capsules/bad$id!@#',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(noteId) enforces ^[a-zA-Z0-9_\\-]+$ and max 128 chars.',
  },
];
