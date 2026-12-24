import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_RECIPIENT_NAME, ID_REGEX, sanitizeRecipientName } from './notes';
import { DEFAULT_THEME_ID, sanitizeThemeId, type ThemeId } from './themes';

export const INBOXES_COLLECTION = 'inboxes';
export const LEGACY_INBOX_ID = 'legacy';

export interface InboxConfig {
  ownerUid: string;
  displayName: string;
  themeId: ThemeId;
}

export function isValidInboxId(id: string | null | undefined): id is string {
  if (!id) return false;
  return id.length >= 1 && id.length <= 128 && ID_REGEX.test(id);
}

export async function getPublicInbox(inboxId: string): Promise<InboxConfig | null> {
  if (!isValidInboxId(inboxId) || inboxId === LEGACY_INBOX_ID) {
    return null;
  }
  const path = `${INBOXES_COLLECTION}/${inboxId}`;
  try {
    const snap = await getDoc(doc(db, INBOXES_COLLECTION, inboxId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      ownerUid: String(data.ownerUid ?? inboxId),
      displayName: sanitizeRecipientName(String(data.displayName ?? DEFAULT_RECIPIENT_NAME)),
      themeId: sanitizeThemeId(data.themeId),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribePublicInbox(
  inboxId: string,
  onInbox: (inbox: InboxConfig | null) => void
): () => void {
  if (!isValidInboxId(inboxId) || inboxId === LEGACY_INBOX_ID) {
    onInbox(null);
    return () => undefined;
  }

  return onSnapshot(
    doc(db, INBOXES_COLLECTION, inboxId),
    (snap) => {
      if (!snap.exists()) {
        onInbox(null);
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      onInbox({
        ownerUid: String(data.ownerUid ?? inboxId),
        displayName: sanitizeRecipientName(String(data.displayName ?? DEFAULT_RECIPIENT_NAME)),
        themeId: sanitizeThemeId(data.themeId),
      });
    },
    () => onInbox(null)
  );
}

export async function ensureMyInbox(
  defaultDisplayName?: string | null,
  defaultThemeId: ThemeId = DEFAULT_THEME_ID
): Promise<InboxConfig> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Gmail to create your private inbox link.');
  }
  const path = `${INBOXES_COLLECTION}/${user.uid}`;
  const existing = await getPublicInbox(user.uid);
  if (existing) return existing;

  const firstName = defaultDisplayName?.trim().split(/\s+/)[0] || user.displayName?.trim().split(/\s+/)[0] || DEFAULT_RECIPIENT_NAME;
  const cleanName = sanitizeRecipientName(firstName);
  const cleanTheme = sanitizeThemeId(defaultThemeId);

  try {
    await setDoc(doc(db, INBOXES_COLLECTION, user.uid), {
      ownerUid: user.uid,
      displayName: cleanName,
      themeId: cleanTheme,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ownerUid: user.uid,
      displayName: cleanName,
      themeId: cleanTheme,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMyInbox(updates: {
  displayName?: string;
  themeId?: ThemeId;
}): Promise<InboxConfig> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Gmail to update your inbox settings.');
  }
  const path = `${INBOXES_COLLECTION}/${user.uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    payload.displayName = sanitizeRecipientName(updates.displayName);
  }
  if (updates.themeId !== undefined) {
    payload.themeId = sanitizeThemeId(updates.themeId);
  }

  try {
    await updateDoc(doc(db, INBOXES_COLLECTION, user.uid), payload);
    const refreshed = await getPublicInbox(user.uid);
    return (
      refreshed ?? {
        ownerUid: user.uid,
        displayName: sanitizeRecipientName(updates.displayName),
        themeId: sanitizeThemeId(updates.themeId),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
