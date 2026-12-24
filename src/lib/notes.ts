import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  ACCENT_BY_ID,
  sanitizeAvatarBg,
  sanitizeAvatarGrid,
  type AccentColor,
  type AvatarBgHex,
} from './pixelAvatar';

export const CAPSULES_COLLECTION = 'capsules';
export const SECRETS_COLLECTION = 'capsuleSecrets';
export const GUEST_AUTHOR_UID = 'guest';
export const DEFAULT_RECIPIENT_NAME = 'Miad';
export const MAX_RECIPIENT_NAME = 30;
export const MAX_DISPLAY_NAME = 40;
export const MAX_BODY_LENGTH = 2000;
export const MIN_SLAP_COUNT = 0;
export const MAX_SLAP_COUNT = 20;
export const MIN_SLAP_INTENSITY = 1;
export const MAX_SLAP_INTENSITY = 10;
export const MIN_IQ_ESTIMATE = 1;
export const MAX_IQ_ESTIMATE = 4;
export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export type RelationshipType =
  | 'cousin'
  | 'twin'
  | 'friend'
  | 'hater'
  | 'ex'
  | 'fake_friend'
  | 'idk'
  | 'sister'
  | 'brother';

export interface RelationshipOption {
  id: RelationshipType;
  label: string;
  shortLabel: string;
  color: string;
}

export const RELATIONSHIP_OPTIONS: readonly RelationshipOption[] = [
  { id: 'cousin', label: 'Cousin', shortLabel: 'Cousin', color: '#7CC7FF' },
  { id: 'twin', label: 'Twin', shortLabel: 'Twin', color: '#A98BF7' },
  { id: 'friend', label: 'Friend', shortLabel: 'Friend', color: '#22C98A' },
  { id: 'hater', label: 'Hater', shortLabel: 'Hater', color: '#FF5A5A' },
  { id: 'ex', label: 'Ex', shortLabel: 'Ex', color: '#FF8FC4' },
  { id: 'fake_friend', label: 'Fake friend', shortLabel: 'Fake friend', color: '#FFE17D' },
  { id: 'idk', label: 'idk (wait who are you again?)', shortLabel: 'idk?', color: '#F3ACF0' },
  { id: 'sister', label: 'Sister', shortLabel: 'Sister', color: '#FF8FC4' },
  { id: 'brother', label: 'Brother', shortLabel: 'Brother', color: '#7CC7FF' },
] as const;

export const RELATIONSHIP_BY_ID: Record<RelationshipType, RelationshipOption> = {
  cousin: RELATIONSHIP_OPTIONS[0],
  twin: RELATIONSHIP_OPTIONS[1],
  friend: RELATIONSHIP_OPTIONS[2],
  hater: RELATIONSHIP_OPTIONS[3],
  ex: RELATIONSHIP_OPTIONS[4],
  fake_friend: RELATIONSHIP_OPTIONS[5],
  idk: RELATIONSHIP_OPTIONS[6],
  sister: RELATIONSHIP_OPTIONS[7],
  brother: RELATIONSHIP_OPTIONS[8],
};

export interface IqLevelMeta {
  value: number;
  label: string;
  color: string;
}

export const IQ_LEVELS: readonly IqLevelMeta[] = [
  { value: 1, label: 'Dumber', color: '#FF5A5A' },
  { value: 2, label: 'Dumb', color: '#FFE17D' },
  { value: 3, label: 'Smart', color: '#7CC7FF' },
  { value: 4, label: 'Genius', color: '#22C98A' },
] as const;

export function sanitizeRecipientName(raw?: string | null): string {
  if (!raw) return DEFAULT_RECIPIENT_NAME;
  const cleaned = raw.replace(/[^a-zA-Z0-9\s\-'.]/g, '').trim().slice(0, MAX_RECIPIENT_NAME);
  return cleaned || DEFAULT_RECIPIENT_NAME;
}

export function sanitizeRelationship(raw: unknown): RelationshipType {
  const key = String(raw ?? 'friend');
  return key in RELATIONSHIP_BY_ID ? (key as RelationshipType) : 'friend';
}

export function clampIqEstimate(val: number): number {
  if (!Number.isFinite(val)) return 3;
  return Math.max(MIN_IQ_ESTIMATE, Math.min(MAX_IQ_ESTIMATE, Math.round(val)));
}

export function getIqMeta(level: number): IqLevelMeta {
  const safe = clampIqEstimate(level);
  return IQ_LEVELS[safe - 1];
}

export function clampSlapCount(val: number): number {
  if (!Number.isFinite(val)) return MIN_SLAP_COUNT;
  return Math.max(MIN_SLAP_COUNT, Math.min(MAX_SLAP_COUNT, Math.round(val)));
}

export function clampSlapIntensity(val: number): number {
  if (!Number.isFinite(val)) return 3;
  return Math.max(MIN_SLAP_INTENSITY, Math.min(MAX_SLAP_INTENSITY, Math.round(val)));
}

export function getSlapIntensityMeta(level: number): { label: string; color: string } {
  const safe = clampSlapIntensity(level);
  if (safe <= 2) return { label: 'Gentle tap', color: '#22C98A' };
  if (safe <= 4) return { label: 'Cheeky flick', color: '#7CC7FF' };
  if (safe <= 6) return { label: 'Proper smack', color: '#FFE17D' };
  if (safe <= 8) return { label: 'Heavy whack', color: '#FF8FC4' };
  return { label: 'Full-power slap', color: '#FF5A5A' };
}

export interface CapsuleNote {
  id: string;
  inboxId: string;
  authorUid: string;
  displayName: string;
  isAnonymous: boolean;
  accentColor: AccentColor;
  avatarGrid: string;
  avatarBg: AvatarBgHex;
  charCount: number;
  slapCount: number;
  slapIntensity: number;
  iqEstimate: number;
  relationship: RelationshipType;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface CapsuleSecretDoc {
  noteId: string;
  inboxId?: string;
  authorUid: string;
  body: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface NoteDraftInput {
  inboxId?: string;
  displayName: string;
  isAnonymous: boolean;
  accentColor: AccentColor;
  avatarGrid: string;
  avatarBg: AvatarBgHex;
  slapCount: number;
  slapIntensity: number;
  iqEstimate: number;
  relationship: RelationshipType;
  body: string;
}

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val && typeof val === 'object' && 'toDate' in val && typeof val.toDate === 'function') {
    return val.toDate() as Date;
  }
  return null;
}

function mapCapsuleDoc(id: string, data: Record<string, unknown>): CapsuleNote {
  const accentRaw = String(data.accentColor ?? 'pink');
  const accentColor: AccentColor =
    accentRaw in ACCENT_BY_ID ? (accentRaw as AccentColor) : 'pink';
  const isAnonymous = Boolean(data.isAnonymous);
  const rawName = String(data.displayName ?? 'Anonymous').trim().slice(0, MAX_DISPLAY_NAME);
  return {
    id,
    inboxId: String(data.inboxId ?? 'legacy'),
    authorUid: String(data.authorUid ?? ''),
    displayName: isAnonymous ? 'Anonymous' : rawName || 'Anonymous',
    isAnonymous,
    accentColor,
    avatarGrid: sanitizeAvatarGrid(String(data.avatarGrid ?? '')),
    avatarBg: sanitizeAvatarBg(String(data.avatarBg ?? '#A98BF7')),
    charCount: Math.max(1, Math.min(MAX_BODY_LENGTH, Number(data.charCount) || 1)),
    slapCount: clampSlapCount(Number(data.slapCount ?? 0)),
    slapIntensity: clampSlapIntensity(Number(data.slapIntensity ?? 3)),
    iqEstimate: clampIqEstimate(Number(data.iqEstimate ?? 3)),
    relationship: sanitizeRelationship(data.relationship),
    createdAt: toDateOrNull(data.createdAt),
    updatedAt: toDateOrNull(data.updatedAt),
  };
}

function sanitizeNoteInput(input: NoteDraftInput): {
  displayName: string;
  isAnonymous: boolean;
  accentColor: AccentColor;
  avatarGrid: string;
  avatarBg: AvatarBgHex;
  slapCount: number;
  slapIntensity: number;
  iqEstimate: number;
  relationship: RelationshipType;
  body: string;
  charCount: number;
} {
  const isAnonymous = Boolean(input.isAnonymous);
  const cleanedName = isAnonymous
    ? 'Anonymous'
    : input.displayName.trim().slice(0, MAX_DISPLAY_NAME);

  if (!isAnonymous && cleanedName.length < 1) {
    throw new Error('Enter your name or choose Stay anonymous.');
  }

  const trimmedBody = input.body.trim().slice(0, MAX_BODY_LENGTH);
  if (trimmedBody.length < 1) {
    throw new Error('Write a short message before sealing your note.');
  }

  const accentColor: AccentColor =
    input.accentColor in ACCENT_BY_ID ? input.accentColor : 'pink';

  return {
    displayName: cleanedName,
    isAnonymous,
    accentColor,
    avatarGrid: sanitizeAvatarGrid(input.avatarGrid),
    avatarBg: sanitizeAvatarBg(input.avatarBg),
    slapCount: clampSlapCount(input.slapCount),
    slapIntensity: clampSlapIntensity(input.slapIntensity),
    iqEstimate: clampIqEstimate(input.iqEstimate),
    relationship: sanitizeRelationship(input.relationship),
    body: trimmedBody,
    charCount: trimmedBody.length,
  };
}

function generateNoteId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 18);
  const candidate = `note_${Date.now()}_${rand}`;
  return ID_REGEX.test(candidate) ? candidate : `note_${Date.now()}`;
}

export async function listCapsulesForInbox(inboxId: string): Promise<CapsuleNote[]> {
  try {
    const q = query(
      collection(db, CAPSULES_COLLECTION),
      where('inboxId', '==', inboxId),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapCapsuleDoc(d.id, d.data() as Record<string, unknown>));
    return items.sort(
      (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CAPSULES_COLLECTION);
  }
}

export async function listAllCapsulesForOwner(): Promise<CapsuleNote[]> {
  return listCapsulesForInbox('legacy');
}

export async function listMyCapsules(uid: string): Promise<CapsuleNote[]> {
  try {
    const q = query(
      collection(db, CAPSULES_COLLECTION),
      where('authorUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapCapsuleDoc(d.id, d.data() as Record<string, unknown>));
    return items.sort(
      (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CAPSULES_COLLECTION);
  }
}

export async function getSecretByNoteId(noteId: string): Promise<CapsuleSecretDoc | null> {
  const path = `${SECRETS_COLLECTION}/${noteId}`;
  try {
    const snap = await getDoc(doc(db, SECRETS_COLLECTION, noteId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      noteId: String(data.noteId ?? noteId),
      authorUid: String(data.authorUid ?? ''),
      body: String(data.body ?? ''),
      createdAt: toDateOrNull(data.createdAt),
      updatedAt: toDateOrNull(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createNoteAtomic(input: NoteDraftInput): Promise<string> {
  const user = auth.currentUser;
  const authorUid = user && user.emailVerified ? user.uid : GUEST_AUTHOR_UID;
  const clean = sanitizeNoteInput(input);
  const noteId = generateNoteId();
  const targetInboxId =
    input.inboxId && ID_REGEX.test(input.inboxId) ? input.inboxId : 'legacy';
  const batch = writeBatch(db);
  const capsuleRef = doc(db, CAPSULES_COLLECTION, noteId);
  const secretRef = doc(db, SECRETS_COLLECTION, noteId);

  batch.set(capsuleRef, {
    inboxId: targetInboxId,
    authorUid,
    displayName: clean.displayName,
    isAnonymous: clean.isAnonymous,
    accentColor: clean.accentColor,
    avatarGrid: clean.avatarGrid,
    avatarBg: clean.avatarBg,
    charCount: clean.charCount,
    slapCount: clean.slapCount,
    slapIntensity: clean.slapIntensity,
    iqEstimate: clean.iqEstimate,
    relationship: clean.relationship,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(secretRef, {
    noteId,
    inboxId: targetInboxId,
    authorUid,
    body: clean.body,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return noteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${CAPSULES_COLLECTION}/${noteId}`);
  }
}

export async function updateNoteAtomic(noteId: string, input: NoteDraftInput): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google to update your note.');
  const clean = sanitizeNoteInput(input);
  const batch = writeBatch(db);
  const capsuleRef = doc(db, CAPSULES_COLLECTION, noteId);
  const secretRef = doc(db, SECRETS_COLLECTION, noteId);

  batch.update(capsuleRef, {
    displayName: clean.displayName,
    isAnonymous: clean.isAnonymous,
    accentColor: clean.accentColor,
    avatarGrid: clean.avatarGrid,
    avatarBg: clean.avatarBg,
    charCount: clean.charCount,
    slapCount: clean.slapCount,
    slapIntensity: clean.slapIntensity,
    iqEstimate: clean.iqEstimate,
    relationship: clean.relationship,
    updatedAt: serverTimestamp(),
  });

  batch.update(secretRef, {
    body: clean.body,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${CAPSULES_COLLECTION}/${noteId}`);
  }
}

export async function deleteNoteAtomic(noteId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to delete a note.');
  const batch = writeBatch(db);
  batch.delete(doc(db, CAPSULES_COLLECTION, noteId));
  batch.delete(doc(db, SECRETS_COLLECTION, noteId));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${CAPSULES_COLLECTION}/${noteId}`);
  }
}
