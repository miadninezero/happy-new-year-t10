import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, isDateUnlocked, logOut, signInWithGoogle } from './lib/firebase';
import { getPublicInbox, isValidInboxId, LEGACY_INBOX_ID, type InboxConfig } from './lib/inboxes';
import { DEFAULT_RECIPIENT_NAME, sanitizeRecipientName, type CapsuleNote } from './lib/notes';
import { DEFAULT_THEME_ID, type ThemeId } from './lib/themes';
import { CountdownBand } from './components/CountdownBand';
import { NoteComposer, type EditingNoteState } from './components/NoteComposer';
import { Dashboard } from './components/Dashboard';

function readInitialBoxParam(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const box = params.get('box');
    return isValidInboxId(box) ? box : null;
  } catch {
    return null;
  }
}

function readInitialForParam(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const name = params.get('for');
    return name ? sanitizeRecipientName(name) : null;
  } catch {
    return null;
  }
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => isDateUnlocked());
  const [refreshToken, setRefreshToken] = useState<number>(0);
  const [editing, setEditing] = useState<EditingNoteState | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [urlBoxId] = useState<string | null>(() => readInitialBoxParam());
  const [targetInbox, setTargetInbox] = useState<InboxConfig | null>(null);
  const [myInbox, setMyInbox] = useState<InboxConfig | null>(null);
  const [themeId, setThemeId] = useState<ThemeId>(DEFAULT_THEME_ID);

  // Sync theme to document root CSS variables
  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
  }, [themeId]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public non-PII inbox settings when a writer visits ?box=<inboxId>
  useEffect(() => {
    if (!urlBoxId) return;
    let cancelled = false;
    getPublicInbox(urlBoxId)
      .then((inbox) => {
        if (cancelled || !inbox) return;
        setTargetInbox(inbox);
        setThemeId(inbox.themeId);
      })
      .catch(() => {
        // Ignore invalid/missing box links cleanly
      });
    return () => {
      cancelled = true;
    };
  }, [urlBoxId]);

  const handleMyInboxReady = useCallback(
    (inbox: InboxConfig | null) => {
      setMyInbox(inbox);
      if (inbox && !urlBoxId) {
        setThemeId(inbox.themeId);
      }
    },
    [urlBoxId]
  );

  const handleSignIn = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    try {
      const cred = await signInWithGoogle();
      return cred.user;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in was canceled.';
      setAuthError(message);
      return null;
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setEditing(null);
    setMyInbox(null);
    await logOut();
  }, []);

  const handleSaved = useCallback((_noteId: string, wasEdit: boolean) => {
    setRefreshToken((n) => n + 1);
    if (wasEdit) {
      setEditing(null);
    }
  }, []);

  const handleEditNote = useCallback((note: CapsuleNote, body: string) => {
    setEditing({ note, body });
  }, []);

  // Active target inbox for new notes: URL ?box= first, else signed-in user's own inbox, else legacy default
  const effectiveTargetInboxId =
    targetInbox?.ownerUid || myInbox?.ownerUid || LEGACY_INBOX_ID;
  const effectiveRecipientName =
    targetInbox?.displayName ||
    myInbox?.displayName ||
    readInitialForParam() ||
    DEFAULT_RECIPIENT_NAME;

  useEffect(() => {
    document.title = `Write a Happy New Year note for ${effectiveRecipientName}`;
  }, [effectiveRecipientName]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar — 3 Zones: Wordmark | Nav Links | Reader Auth */}
      <header
        data-surface="sodium"
        className="fixed top-0 left-0 right-0 h-[var(--header-h)] z-40 border-b border-[#0A0A0A] px-5 md:px-7"
      >
        <div className="max-w-[1440px] mx-auto h-full flex items-center justify-between gap-8">
          <a
            href="#countdown"
            className="inline-flex items-center whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-[#0A0A0A]"
          >
            Sealed Notes
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#0A0A0A]"
          >
            <a href="#countdown" className="u-anim whitespace-nowrap shrink-0">
              Countdown
            </a>
            <a href="#write" className="u-anim whitespace-nowrap shrink-0">
              Write a note
            </a>
            <a href="#dashboard" className="u-anim whitespace-nowrap shrink-0">
              My inbox
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            {authReady && user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-secondary btn-sm whitespace-nowrap shrink-0"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="btn-primary btn-sm whitespace-nowrap shrink-0"
              >
                <span>Reader sign in</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {authError && (
          <div className="bg-[#FF5A5A] border-b border-[#0A0A0A] px-5 md:px-7 py-3 text-sm font-medium text-[#0A0A0A]">
            <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
              <span>{authError}</span>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                className="underline font-semibold shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Hero Countdown Band */}
        <CountdownBand
          recipientName={effectiveRecipientName}
          isSignedIn={Boolean(user)}
          onUnlockChange={setIsUnlocked}
          onReaderSignIn={() => void handleSignIn()}
        />

        {/* Writer Studio: Ready-Made Pixel Avatar Picker + Composer (No Sign-in Required) */}
        <NoteComposer
          targetInboxId={effectiveTargetInboxId}
          recipientName={effectiveRecipientName}
          isUnlocked={isUnlocked}
          editing={editing}
          onCancelEdit={() => setEditing(null)}
          onSaved={handleSaved}
        />

        {/* Private Reader Inbox Dashboard (Any Gmail user can create their own link) */}
        <Dashboard
          activeThemeId={themeId}
          onChangeTheme={setThemeId}
          onMyInboxReady={handleMyInboxReady}
          user={user}
          authReady={authReady}
          isUnlocked={isUnlocked}
          refreshToken={refreshToken}
          onEditNote={handleEditNote}
          onRequireSignIn={() => void handleSignIn()}
        />
      </main>

      {/* Quiet Footer */}
      <footer
        data-surface="ink"
        className="border-t border-[var(--sodium)]/30 px-5 md:px-7 py-8"
      >
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-medium text-[var(--sodium)]/80">
          <div>Happy New Year 2027 · Sealed until 01 Jan, 00:00 UTC</div>
          <div className="flex items-center gap-6">
            <a href="#countdown" className="u-anim">
              Countdown
            </a>
            <a href="#write" className="u-anim">
              Write a note
            </a>
            <a href="#dashboard" className="u-anim">
              My inbox
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
