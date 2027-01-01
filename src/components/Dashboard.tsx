import { useEffect, useMemo, useState } from 'react';
import { type User } from 'firebase/auth';
import { Check, Copy, Download, Link2, Lock, LockOpen, Palette, Pencil, Search, Trash2, X } from 'lucide-react';
import { isOwnerUser } from '../lib/firebase';
import { ACCENT_BY_ID } from '../lib/pixelAvatar';
import {
  exportBoardSummaryPng,
  exportNoteCardPng,
  STORY_STYLES,
  type StoryStyle,
} from '../lib/exportPng';
import {
  ensureMyInbox,
  getPublicInbox,
  LEGACY_INBOX_ID,
  updateMyInbox,
  type InboxConfig,
} from '../lib/inboxes';
import {
  deleteNoteAtomic,
  getIqMeta,
  getSecretByNoteId,
  getSlapIntensityMeta,
  IQ_LEVELS,
  listCapsulesForInbox,
  MAX_RECIPIENT_NAME,
  RELATIONSHIP_BY_ID,
  RELATIONSHIP_OPTIONS,
  sanitizeRecipientName,
  type CapsuleNote,
  type RelationshipType,
} from '../lib/notes';
import { THEME_OPTIONS, type ThemeId } from '../lib/themes';
import { PixelAvatarCanvas } from './PixelAvatarCanvas';

type FilterMode = 'all' | 'named' | 'anonymous';
type SortMode = 'newest' | 'oldest' | 'most_slaps' | 'highest_impact' | 'highest_iq' | 'lowest_iq';

interface DashboardProps {
  activeThemeId: ThemeId;
  onChangeTheme: (themeId: ThemeId) => void;
  onMyInboxReady: (inbox: InboxConfig | null) => void;
  user: User | null;
  authReady: boolean;
  isUnlocked: boolean;
  refreshToken: number;
  onEditNote: (note: CapsuleNote, body: string) => void;
  onRequireSignIn: () => void;
}

function formatDate(d: Date | null): string {
  if (!d) return 'Just now';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function Dashboard({
  activeThemeId,
  onChangeTheme,
  onMyInboxReady,
  user,
  authReady,
  isUnlocked,
  refreshToken,
  onEditNote,
  onRequireSignIn,
}: DashboardProps) {
  const legacyOwner = isOwnerUser(user?.email, user?.emailVerified);
  const uid = user?.uid ?? null;

  const [myInbox, setMyInbox] = useState<InboxConfig | null>(null);
  const [inboxLoading, setInboxLoading] = useState<boolean>(false);
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [linkNameDraft, setLinkNameDraft] = useState<string>('Miad');
  const displayOwnerName = myInbox?.displayName || linkNameDraft || 'Miad';
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [viewLegacy, setViewLegacy] = useState<boolean>(false);

  const [notes, setNotes] = useState<CapsuleNote[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filter & Sort state
  const [filter, setFilter] = useState<FilterMode>('all');
  const [relFilter, setRelFilter] = useState<'all' | RelationshipType>('all');
  const [iqFilter, setIqFilter] = useState<'all' | number>('all');
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [search, setSearch] = useState<string>('');

  // Selected note detail dialog state
  const [selectedNote, setSelectedNote] = useState<CapsuleNote | null>(null);
  const [revealedBody, setRevealedBody] = useState<string | null>(null);
  const [loadingBody, setLoadingBody] = useState<boolean>(false);
  const [bodyError, setBodyError] = useState<string | null>(null);
  const [exportStyle, setExportStyle] = useState<StoryStyle>('pink');
  const [exporting, setExporting] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [busyEditId, setBusyEditId] = useState<string | null>(null);

  // Load signed-in user's own private inbox config
  useEffect(() => {
    if (!authReady || !uid) {
      setMyInbox(null);
      onMyInboxReady(null);
      return;
    }

    let cancelled = false;
    setInboxLoading(true);
    getPublicInbox(uid)
      .then((inbox) => {
        if (cancelled) return;
        setMyInbox(inbox);
        onMyInboxReady(inbox);
        if (inbox) {
          setLinkNameDraft(inbox.displayName);
        } else {
          const defaultFirst = user?.displayName?.trim().split(/\s+/)[0] || 'Miad';
          setLinkNameDraft(sanitizeRecipientName(defaultFirst));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMyInbox(null);
          onMyInboxReady(null);
        }
      })
      .finally(() => {
        if (!cancelled) setInboxLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, user?.displayName, onMyInboxReady]);

  // Load notes strictly for the user's private inbox (or legacy inbox if legacy owner toggles it)
  useEffect(() => {
    if (!authReady || !uid) {
      setNotes([]);
      setLoading(false);
      return;
    }
    const targetBox = viewLegacy && legacyOwner ? LEGACY_INBOX_ID : myInbox?.ownerUid;
    if (!targetBox) {
      setNotes([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    listCapsulesForInbox(targetBox)
      .then((rows) => {
        if (!cancelled) setNotes(rows);
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Unable to load notes.';
          setLoadError(msg);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, myInbox?.ownerUid, viewLegacy, legacyOwner, refreshToken]);

  const handleCreateInbox = async () => {
    if (!uid) return;
    setSavingSettings(true);
    setLoadError(null);
    try {
      const created = await ensureMyInbox(linkNameDraft, activeThemeId);
      setMyInbox(created);
      setLinkNameDraft(created.displayName);
      onMyInboxReady(created);
      onChangeTheme(created.themeId);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not create your inbox link.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveName = async () => {
    const cleaned = sanitizeRecipientName(linkNameDraft);
    setLinkNameDraft(cleaned);
    if (!myInbox || cleaned === myInbox.displayName) return;
    setSavingSettings(true);
    try {
      const updated = await updateMyInbox({ displayName: cleaned });
      setMyInbox(updated);
      onMyInboxReady(updated);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not save your name.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSelectTheme = async (themeId: ThemeId) => {
    onChangeTheme(themeId);
    if (!myInbox) return;
    setSavingSettings(true);
    try {
      const updated = await updateMyInbox({ themeId });
      setMyInbox(updated);
      onMyInboxReady(updated);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not save your theme.');
    } finally {
      setSavingSettings(false);
    }
  };

  const stats = useMemo(() => {
    const total = notes.length;
    const anonymousCount = notes.filter((n) => n.isAnonymous).length;
    const namedCount = total - anonymousCount;
    const totalSlaps = notes.reduce((sum, n) => sum + n.slapCount, 0);
    const avgIqVal =
      total > 0 ? notes.reduce((sum, n) => sum + n.iqEstimate, 0) / total : 3;
    const avgIqMeta = getIqMeta(Math.round(avgIqVal));
    const relCounts = new Map<string, number>();
    for (const n of notes) {
      const label = RELATIONSHIP_BY_ID[n.relationship].shortLabel;
      relCounts.set(label, (relCounts.get(label) ?? 0) + 1);
    }
    const topRelationships = Array.from(relCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return {
      total,
      namedCount,
      anonymousCount,
      totalSlaps,
      avgIqVal,
      avgIqMeta,
      topRelationships,
    };
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = notes.filter((note) => {
      if (filter === 'named' && note.isAnonymous) return false;
      if (filter === 'anonymous' && !note.isAnonymous) return false;
      if (relFilter !== 'all' && note.relationship !== relFilter) return false;
      if (iqFilter !== 'all' && note.iqEstimate !== iqFilter) return false;
      if (q) {
        const relLabel = RELATIONSHIP_BY_ID[note.relationship].label.toLowerCase();
        if (!note.displayName.toLowerCase().includes(q) && !relLabel.includes(q)) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0);
        case 'most_slaps':
          return b.slapCount - a.slapCount || b.slapIntensity - a.slapIntensity;
        case 'highest_impact':
          return b.slapCount * b.slapIntensity - a.slapCount * a.slapIntensity;
        case 'highest_iq':
          return b.iqEstimate - a.iqEstimate;
        case 'lowest_iq':
          return a.iqEstimate - b.iqEstimate;
        case 'newest':
        default:
          return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
      }
    });
    return sorted;
  }, [filter, iqFilter, notes, relFilter, search, sortBy]);

  const hasActiveFilters =
    filter !== 'all' || relFilter !== 'all' || iqFilter !== 'all' || search.trim() !== '' || sortBy !== 'newest';

  const clearAllFilters = () => {
    setFilter('all');
    setRelFilter('all');
    setIqFilter('all');
    setSortBy('newest');
    setSearch('');
  };

  const handleCopyInvite = async () => {
    if (!myInbox) return;
    const params = new URLSearchParams({
      box: myInbox.ownerUid,
      for: displayOwnerName,
    });
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}#write`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback: ignore silently
    }
  };

  const canReadSecret = (note: CapsuleNote) =>
    isUnlocked || (note.authorUid !== 'guest' && note.authorUid === uid);

  const handleOpenCard = async (note: CapsuleNote) => {
    setSelectedNote(note);
    setRevealedBody(null);
    setBodyError(null);
    setExportError(null);
    setConfirmDeleteId(null);

    if (!canReadSecret(note)) {
      return;
    }

    setLoadingBody(true);
    try {
      const secret = await getSecretByNoteId(note.id);
      setRevealedBody(secret?.body ?? 'Message not found.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read this note right now.';
      setBodyError(
        msg.includes('permission')
          ? 'Locked until 01 January 2027, 00:00 UTC.'
          : msg
      );
    } finally {
      setLoadingBody(false);
    }
  };

  const handleExportPng = async (note: CapsuleNote) => {
    if (exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      await exportNoteCardPng(note, {
        isUnlocked,
        body: revealedBody,
        recipientName: displayOwnerName,
        style: exportStyle,
      });
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Could not export the image. Please try again.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleStartEdit = async (note: CapsuleNote) => {
    setBusyEditId(note.id);
    try {
      const secret = await getSecretByNoteId(note.id);
      if (secret) {
        onEditNote(note, secret.body);
        setSelectedNote(null);
        document.getElementById('write')?.scrollIntoView({ behavior: 'smooth' });
      }
    } catch {
      setBodyError('Unable to load your note for editing.');
    } finally {
      setBusyEditId(null);
    }
  };

  const handleDelete = async (noteId: string) => {
    setDeleting(true);
    try {
      await deleteNoteAtomic(noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      setSelectedNote(null);
      setConfirmDeleteId(null);
    } catch (err) {
      setBodyError(err instanceof Error ? err.message : 'Could not delete note.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section
      id="dashboard"
      data-surface="sodium"
      className="border-t border-[#0A0A0A] py-16 md:py-24 px-5 md:px-7"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-8 border-b border-[#0A0A0A]">
          <div>
            <p className="text-xs font-medium text-[#0A0A0A]/75 mb-2">
              {user && myInbox
                ? `Private inbox · For ${displayOwnerName}`
                : 'Private reader inbox'}
              {' · '}
              {isUnlocked ? 'Unlocked' : 'Messages sealed until countdown ends'}
            </p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight text-[#0A0A0A] balance">
              {user && myInbox
                ? viewLegacy
                  ? 'Earlier sealed notes.'
                  : 'Who wrote you a note.'
                : 'Your private inbox.'}
            </h2>
          </div>

          {user && myInbox && (
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              {legacyOwner && (
                <button
                  type="button"
                  onClick={() => setViewLegacy((v) => !v)}
                  className="btn-secondary btn-sm"
                >
                  {viewLegacy ? 'Back to my link' : 'Earlier notes'}
                </button>
              )}
              {notes.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    exportBoardSummaryPng(
                      filteredNotes.length ? filteredNotes : notes,
                      isUnlocked,
                      displayOwnerName
                    )
                  }
                  className="btn-primary btn-sm"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export PNG</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyInvite}
                className="btn-secondary btn-sm"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Link copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy invite link</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Signed-out state */}
        {!user && authReady && (
          <div className="mt-10 border-2 border-[#0A0A0A] bg-[#FFFFFF] p-8 md:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h3 className="text-2xl font-semibold tracking-tight text-[#0A0A0A]">
                Create your own private inbox link.
              </h3>
              <p className="text-base text-[#0A0A0A]/75 mt-2">
                Sign in with Gmail to get your own shareable link, pick a theme for your writers,
                export PNGs, and unlock messages when the countdown hits zero. Sending a note
                requires no account.
              </p>
            </div>
            <button type="button" onClick={onRequireSignIn} className="btn-primary">
              <span>Sign in with Gmail</span>
            </button>
          </div>
        )}

        {/* Signed-in, no inbox created yet */}
        {user && !inboxLoading && !myInbox && (
          <div className="mt-10 border-2 border-[#0A0A0A] bg-[#FFFFFF] p-8 md:p-10 flex flex-col gap-6">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight text-[#0A0A0A]">
                Set up your private New Year link.
              </h3>
              <p className="text-sm md:text-base text-[#0A0A0A]/75 mt-1.5 max-w-xl">
                Choose the name friends see in the relationship prompt and pick the color theme
                they’ll get when opening your link.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <label className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-[#0A0A0A]">Your name</span>
                <input
                  type="text"
                  maxLength={MAX_RECIPIENT_NAME}
                  value={linkNameDraft}
                  onChange={(e) => setLinkNameDraft(e.target.value)}
                  placeholder="e.g. Miad"
                  className="h-12 px-4 border border-[#0A0A0A] bg-[#FFFFFF] text-[#0A0A0A] text-base"
                />
              </label>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-[#0A0A0A]">
                  Theme for your writers
                </span>
                <div className="flex flex-wrap gap-2">
                  {THEME_OPTIONS.map((t) => {
                    const selected = activeThemeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChangeTheme(t.id)}
                        className="h-10 px-3 border border-[#0A0A0A] text-xs font-bold flex items-center gap-2 cursor-pointer"
                        style={{
                          backgroundColor: selected ? t.surface : '#FFFFFF',
                          outline: selected ? '2px solid #0A0A0A' : 'none',
                          outlineOffset: selected ? '-2px' : '0',
                        }}
                      >
                        <span
                          className="w-3 h-3 border border-[#0A0A0A]"
                          style={{ backgroundColor: t.surface }}
                          aria-hidden="true"
                        />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={savingSettings}
                onClick={() => void handleCreateInbox()}
                className="btn-primary"
              >
                <Link2 className="w-4 h-4" aria-hidden="true" />
                <span>{savingSettings ? 'Creating...' : 'Create my private inbox link'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Signed-in with active inbox */}
        {user && myInbox && (
          <>
            {/* Reader Inbox Settings Strip (Link name + Writer Theme Picker) */}
            <div className="py-5 border-b border-[#0A0A0A] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center h-10 border border-[#0A0A0A] bg-[#FFFFFF] px-3 gap-2 text-xs font-semibold text-[#0A0A0A]">
                  <span className="opacity-65 whitespace-nowrap">Your name</span>
                  <input
                    type="text"
                    maxLength={MAX_RECIPIENT_NAME}
                    value={linkNameDraft}
                    onChange={(e) => setLinkNameDraft(e.target.value)}
                    onBlur={() => void handleSaveName()}
                    aria-label="Your name shown to writers"
                    className="w-28 bg-transparent text-[#0A0A0A] font-bold focus:outline-none"
                  />
                </label>
                <span className="text-xs font-medium text-[#0A0A0A]/75">
                  Senders only appear here — never public.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A0A0A] mr-1">
                  <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Writer theme</span>
                </span>
                {THEME_OPTIONS.map((t) => {
                  const selected = (myInbox.themeId || activeThemeId) === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      disabled={savingSettings}
                      aria-pressed={selected}
                      onClick={() => void handleSelectTheme(t.id)}
                      className="h-8 px-2.5 border border-[#0A0A0A] text-xs font-bold flex items-center gap-1.5 cursor-pointer bg-[#FFFFFF]"
                      style={{
                        backgroundColor: selected ? '#0A0A0A' : '#FFFFFF',
                        color: selected ? t.surface : '#0A0A0A',
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 border border-current"
                        style={{ backgroundColor: t.surface }}
                        aria-hidden="true"
                      />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4-column Summary Strip */}
            <div
              className={`grid grid-cols-2 ${isUnlocked ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} border-b border-[#0A0A0A]`}
            >
              <div className="py-6 pr-6 border-b lg:border-b-0 border-r border-[#0A0A0A]">
                <div className="text-xs font-medium text-[#0A0A0A]/70">Total notes</div>
                <div className="text-4xl font-semibold tracking-tight mt-2 tnum">
                  {stats.total}
                </div>
              </div>
              <div className="py-6 pl-6 lg:px-6 border-b lg:border-b-0 lg:border-r border-[#0A0A0A]">
                <div className="text-xs font-medium text-[#0A0A0A]/70">Named</div>
                <div className="text-4xl font-semibold tracking-tight mt-2 tnum">
                  {stats.namedCount}
                </div>
              </div>
              <div className="py-6 pr-6 lg:px-6 border-r border-[#0A0A0A]">
                <div className="text-xs font-medium text-[#0A0A0A]/70">Anonymous</div>
                <div className="text-4xl font-semibold tracking-tight mt-2 tnum">
                  {stats.anonymousCount}
                </div>
              </div>
              {isUnlocked && (
                <div className="py-6 pl-6">
                  <div className="text-xs font-medium text-[#0A0A0A]/70">
                    Total slaps for {displayOwnerName}
                  </div>
                  <div className="text-4xl font-semibold tracking-tight mt-2 tnum">
                    {stats.totalSlaps}
                  </div>
                </div>
              )}
            </div>

            {/* IQ & Relationship Quick Summary Bar */}
            {stats.total > 0 && (
              <div className="py-3.5 border-b border-[#0A0A0A] flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-[#0A0A0A]">
                {isUnlocked && (
                  <div className="flex items-center gap-2">
                    <span className="opacity-70">
                      Average IQ estimate for {displayOwnerName}:
                    </span>
                    <span
                      className="px-2 py-0.5 border border-[#0A0A0A] tnum"
                      style={{ backgroundColor: stats.avgIqMeta.color }}
                    >
                      {stats.avgIqMeta.label} ({stats.avgIqVal.toFixed(1)}/4)
                    </span>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {stats.topRelationships.map(([label, count]) => (
                    <span
                      key={label}
                      className="px-2 py-0.5 border border-[#0A0A0A] bg-[#FFFFFF] tnum"
                    >
                      {count} {label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Full Filter & Sorting Toolbar */}
            <div className="py-6 flex flex-col gap-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center">
                    {(['all', 'named', 'anonymous'] as FilterMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        className="seg-btn"
                        aria-pressed={filter === mode}
                        onClick={() => setFilter(mode)}
                      >
                        {mode === 'all' ? 'All' : mode === 'named' ? 'Named' : 'Anonymous'}
                      </button>
                    ))}
                  </div>

                  <select
                    value={relFilter}
                    onChange={(e) => setRelFilter(e.target.value as 'all' | RelationshipType)}
                    aria-label="Filter by relationship"
                    className="h-9 px-2.5 border border-[#0A0A0A] bg-[#FFFFFF] text-xs font-semibold text-[#0A0A0A]"
                  >
                    <option value="all">All relationships</option>
                    {RELATIONSHIP_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  {isUnlocked && (
                    <select
                      value={iqFilter === 'all' ? 'all' : String(iqFilter)}
                      onChange={(e) =>
                        setIqFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                      }
                      aria-label="Filter by IQ estimate"
                      className="h-9 px-2.5 border border-[#0A0A0A] bg-[#FFFFFF] text-xs font-semibold text-[#0A0A0A]"
                    >
                      <option value="all">All IQ levels</option>
                      {IQ_LEVELS.map((lvl) => (
                        <option key={lvl.value} value={String(lvl.value)}>
                          IQ: {lvl.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortMode)}
                    aria-label="Sort notes"
                    className="h-9 px-2.5 border border-[#0A0A0A] bg-[#FFFFFF] text-xs font-semibold text-[#0A0A0A]"
                  >
                    <option value="newest">Sort: Newest</option>
                    <option value="oldest">Sort: Oldest</option>
                    {isUnlocked && <option value="most_slaps">Sort: Most slaps</option>}
                    {isUnlocked && <option value="highest_impact">Sort: Highest impact</option>}
                    {isUnlocked && <option value="highest_iq">Sort: Highest IQ</option>}
                    {isUnlocked && <option value="lowest_iq">Sort: Lowest IQ</option>}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64 sm:flex-none">
                    <Search
                      className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#0A0A0A]/60 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search name or relationship..."
                      aria-label="Search by sender name or relationship"
                      className="w-full h-9 pl-9 pr-3 border border-[#0A0A0A] bg-[#FFFFFF] text-sm text-[#0A0A0A] placeholder:text-[#0A0A0A]/45"
                    />
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="btn-secondary btn-sm"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {loadError && (
              <div className="border border-[#0A0A0A] bg-[#FF5A5A] p-4 text-sm font-medium mb-6">
                {loadError}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="border border-[#0A0A0A] bg-[#FFFFFF]/60 aspect-[3/4] animate-pulse"
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="border border-[#0A0A0A] bg-[#FFFFFF] p-8 md:p-12">
                <h3 className="text-xl font-semibold tracking-tight text-[#0A0A0A]">
                  {notes.length === 0
                    ? 'No notes in your inbox yet.'
                    : 'No notes match your filters.'}
                </h3>
                <p className="text-sm md:text-base text-[#0A0A0A]/70 mt-2 max-w-md">
                  {notes.length === 0
                    ? 'Share your invite link so friends can pick a pixel avatar and send you a sealed New Year message.'
                    : 'Try resetting your filters or search term.'}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {notes.length === 0 ? (
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="btn-primary btn-sm"
                    >
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Copy invite link</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={clearAllFilters}
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {filteredNotes.map((note) => {
                  const accent = ACCENT_BY_ID[note.accentColor];
                  const slapMeta = getSlapIntensityMeta(note.slapIntensity);
                  const iqMeta = getIqMeta(note.iqEstimate);
                  const relMeta = RELATIONSHIP_BY_ID[note.relationship];
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => handleOpenCard(note)}
                      className="group flex flex-col text-left border border-[#0A0A0A] bg-[#FFFFFF] hover:outline hover:outline-2 hover:outline-[#0A0A0A] hover:outline-offset-2 transition-transform active:translate-y-[1px]"
                    >
                      <PixelAvatarCanvas
                        grid={note.avatarGrid}
                        bg={note.avatarBg}
                        label={`Pixel avatar from ${note.displayName}`}
                        className="w-full aspect-square block"
                      />
                      <div
                        className="flex-1 w-full p-4 border-t border-[#0A0A0A] flex flex-col justify-between gap-3"
                        style={{ backgroundColor: accent.bg, color: accent.fg }}
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-medium">
                            <span className="opacity-85 truncate">
                              {relMeta.shortLabel}
                            </span>
                            {isUnlocked && (
                              <span
                                className="px-1.5 py-0.5 border border-[#0A0A0A] text-[#0A0A0A] font-bold text-[10px]"
                                style={{ backgroundColor: iqMeta.color }}
                              >
                                {displayOwnerName} IQ: {iqMeta.label}
                              </span>
                            )}
                            {!isUnlocked && (
                              <span
                                className="inline-block w-16 h-4 border border-[#0A0A0A]/70"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="text-xl font-semibold tracking-tight leading-tight mt-1.5 truncate">
                            {note.displayName}
                          </div>
                          {!isUnlocked && (
                            <div className="mt-1.5">
                              <span
                                className="inline-block w-20 h-4 border border-[#0A0A0A]/70"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                          {isUnlocked && note.slapCount > 0 && (
                            <div className="mt-1.5">
                              <span
                                className="inline-block px-1.5 py-0.5 border border-[#0A0A0A] text-[#0A0A0A] font-bold text-[10px] tnum"
                                style={{ backgroundColor: slapMeta.color }}
                              >
                                For {displayOwnerName}: {note.slapCount}× slap · L
                                {note.slapIntensity}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-medium opacity-90 pt-2 border-t border-current/25">
                          <span className="inline-flex items-center gap-1.5">
                            {isUnlocked ? (
                              <>
                                <LockOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Read note</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Sealed · 01 Jan</span>
                              </>
                            )}
                          </span>
                          <span className="tnum">{formatDate(note.createdAt)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Note Detail Dialog */}
      {selectedNote && (
        <div
          className="fixed inset-0 z-50 bg-[#0A0A0A]/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="note-modal-title"
          onClick={() => setSelectedNote(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#FFFFFF] text-[#0A0A0A] border-2 border-[#0A0A0A] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#0A0A0A]"
              style={{
                backgroundColor: ACCENT_BY_ID[selectedNote.accentColor].bg,
                color: ACCENT_BY_ID[selectedNote.accentColor].fg,
              }}
            >
              <div className="min-w-0">
                <div className="text-xs font-medium opacity-80">
                  {selectedNote.isAnonymous ? 'Anonymous sender' : 'Sender'}
                  {' · '}
                  <span className="tnum">{formatDate(selectedNote.createdAt)}</span>
                </div>
                <h3
                  id="note-modal-title"
                  className="text-2xl font-semibold tracking-tight truncate"
                >
                  {selectedNote.displayName}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setSelectedNote(null)}
                className="w-10 h-10 border border-current flex items-center justify-center hover:opacity-75 shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] gap-6 p-6 items-start">
              <div className="w-full max-w-[200px]">
                <PixelAvatarCanvas
                  grid={selectedNote.avatarGrid}
                  bg={selectedNote.avatarBg}
                  label={`Pixel avatar from ${selectedNote.displayName}`}
                  showBorder
                  className="w-full aspect-square block"
                />
                <div className="mt-2 text-xs font-medium text-[#0A0A0A]/70 tnum">
                  {selectedNote.charCount} characters sealed
                </div>
              </div>

              <div className="flex flex-col gap-4">
                {/* Relationship + unlocked IQ readout */}
                <div className={`grid grid-cols-1 ${isUnlocked ? 'sm:grid-cols-2' : ''} gap-3`}>
                  {(() => {
                    const relMeta = RELATIONSHIP_BY_ID[selectedNote.relationship];
                    return (
                      <div className="border border-[#0A0A0A] p-3 flex flex-col gap-1.5 bg-[#FFFFFF]">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#0A0A0A]/65">
                          Relationship to {displayOwnerName}
                        </span>
                        <span
                          className="inline-block self-start px-2 py-0.5 border border-[#0A0A0A] text-xs font-bold text-[#0A0A0A]"
                          style={{ backgroundColor: relMeta.color }}
                        >
                          {relMeta.label}
                        </span>
                      </div>
                    );
                  })()}

                  <div
                    className="border border-[#0A0A0A] p-3 flex flex-col gap-2 bg-[#FFFFFF]"
                    aria-label={isUnlocked ? undefined : 'IQ estimate hidden until countdown ends'}
                  >
                    {isUnlocked ? (
                      (() => {
                        const iqMeta = getIqMeta(selectedNote.iqEstimate);
                        return (
                          <>
                            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#0A0A0A]/65">
                              <span>IQ estimate for {displayOwnerName}</span>
                              <span className="text-[#0A0A0A] font-bold">{iqMeta.label}</span>
                            </div>
                            <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                              {IQ_LEVELS.map((lvl) => (
                                <div
                                  key={lvl.value}
                                  className="h-2.5 border border-[#0A0A0A]"
                                  style={{
                                    backgroundColor:
                                      lvl.value <= selectedNote.iqEstimate ? iqMeta.color : '#FFFFFF',
                                  }}
                                />
                              ))}
                            </div>
                          </>
                        );
                      })()
                    ) : (
                      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                        {IQ_LEVELS.map((lvl) => (
                          <div key={lvl.value} className="h-2.5 border border-[#0A0A0A]" />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Slap-o-meter readout */}
                <div
                  className="border border-[#0A0A0A] bg-[#F4F4F5] p-3.5 flex flex-col gap-2"
                  aria-label={isUnlocked ? undefined : 'Slap estimate hidden until countdown ends'}
                >
                  {isUnlocked ? (
                    (() => {
                      const meta = getSlapIntensityMeta(selectedNote.slapIntensity);
                      const activeBars = selectedNote.slapCount === 0 ? 0 : selectedNote.slapIntensity;
                      return (
                        <>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#0A0A0A]/65">
                            <span>Slaps for {displayOwnerName}</span>
                            <span className="text-[#0A0A0A] font-bold tnum">
                              {selectedNote.slapCount === 0
                                ? '0 slaps · Peaceful'
                                : `${selectedNote.slapCount}× · ${meta.label} (${selectedNote.slapIntensity}/10)`}
                            </span>
                          </div>
                          <div className="grid grid-cols-10 gap-1" aria-hidden="true">
                            {Array.from({ length: 10 }, (_, idx) => (
                              <div
                                key={idx}
                                className="h-2.5 border border-[#0A0A0A]"
                                style={{ backgroundColor: idx < activeBars ? meta.color : '#FFFFFF' }}
                              />
                            ))}
                          </div>
                        </>
                      );
                    })()
                  ) : (
                    <div className="grid grid-cols-10 gap-1" aria-hidden="true">
                      {Array.from({ length: 10 }, (_, idx) => (
                        <div key={idx} className="h-2.5 border border-[#0A0A0A]" />
                      ))}
                    </div>
                  )}
                </div>

                {!canReadSecret(selectedNote) ? (
                  <div className="border border-[#0A0A0A] bg-[#0A0A0A] text-[var(--sodium)] p-6">
                    <div className="flex items-center gap-2 text-sm font-semibold mb-2">
                      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Sealed until 01 January 2027</span>
                    </div>
                    <p className="text-sm opacity-85 leading-relaxed">
                      You can see {selectedNote.displayName}’s avatar and relationship now. The IQ
                      and slap estimates, along with the message, stay hidden until the countdown
                      ends.
                    </p>
                  </div>
                ) : loadingBody ? (
                  <div className="border border-[#0A0A0A] p-6 text-sm text-[#0A0A0A]/70">
                    Opening sealed message...
                  </div>
                ) : bodyError ? (
                  <div className="border border-[#0A0A0A] bg-[#FF5A5A] p-4 text-sm font-medium">
                    {bodyError}
                  </div>
                ) : (
                  <div className="border border-[#0A0A0A] bg-[#F4F4F5] p-5">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#0A0A0A]/70 mb-3">
                      <LockOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isUnlocked ? 'Unlocked message' : 'Your sealed message (only you can preview)'}
                      </span>
                    </div>
                    <p className="text-base text-[#0A0A0A] whitespace-pre-wrap leading-relaxed">
                      {revealedBody}
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div
                    role="group"
                    aria-label="Export image style"
                    className="flex items-center gap-1.5"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0A0A0A]/70">
                      Style
                    </span>
                    {STORY_STYLES.map((item) => {
                      const selected = exportStyle === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={selected}
                          disabled={exporting}
                          onClick={() => setExportStyle(item.id)}
                          className={`h-8 cursor-pointer border border-[#0A0A0A] px-2.5 text-xs font-bold disabled:opacity-50 ${
                            selected
                              ? 'bg-[#0A0A0A] text-[var(--sodium)]'
                              : 'bg-[#FFFFFF] text-[#0A0A0A]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={loadingBody || exporting}
                    onClick={() => void handleExportPng(selectedNote)}
                    className="btn-primary btn-sm"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{exporting ? 'Exporting...' : 'Export PNG'}</span>
                  </button>
                  {exportError && (
                    <p className="w-full text-xs font-medium text-[#FF5A5A]">{exportError}</p>
                  )}

                  {!isUnlocked && selectedNote.authorUid === uid && selectedNote.authorUid !== 'guest' && (
                    <button
                      type="button"
                      disabled={busyEditId === selectedNote.id}
                      onClick={() => handleStartEdit(selectedNote)}
                      className="btn-secondary btn-sm"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{busyEditId === selectedNote.id ? 'Loading...' : 'Edit note'}</span>
                    </button>
                  )}

                  {confirmDeleteId === selectedNote.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => handleDelete(selectedNote.id)}
                        className="btn-secondary btn-sm bg-[#FF5A5A] text-[#0A0A0A] border-[#0A0A0A]"
                      >
                        {deleting ? 'Deleting...' : 'Confirm delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-secondary btn-sm"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selectedNote.id)}
                      className="btn-secondary btn-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
