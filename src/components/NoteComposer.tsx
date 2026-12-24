import { useEffect, useState, type FormEvent } from 'react';
import { Lock, RotateCcw } from 'lucide-react';
import {
  ACCENT_BY_ID,
  ACCENT_COLORS,
  AVATAR_PRESETS,
  type AccentColor,
  type AvatarBgHex,
} from '../lib/pixelAvatar';
import {
  clampIqEstimate,
  clampSlapCount,
  clampSlapIntensity,
  createNoteAtomic,
  MAX_BODY_LENGTH,
  MAX_DISPLAY_NAME,
  RELATIONSHIP_OPTIONS,
  sanitizeRelationship,
  updateNoteAtomic,
  type CapsuleNote,
  type RelationshipType,
} from '../lib/notes';
import { AvatarEditor } from './AvatarEditor';
import { CelebrateSend, type SentReceiptData } from './CelebrateSend';
import { IqScale } from './IqScale';
import { SlapMeter } from './SlapMeter';

const DRAFT_STORAGE_KEY = 'jan01_note_draft_v1';

interface SavedDraft {
  displayName: string;
  isAnonymous: boolean;
  accentColor: AccentColor;
  avatarGrid: string;
  avatarBg: AvatarBgHex;
  slapCount?: number;
  slapIntensity?: number;
  iqEstimate?: number;
  relationship?: RelationshipType;
  body: string;
}

export interface EditingNoteState {
  note: CapsuleNote;
  body: string;
}

interface NoteComposerProps {
  targetInboxId: string;
  recipientName: string;
  isUnlocked: boolean;
  editing: EditingNoteState | null;
  onCancelEdit: () => void;
  onSaved: (noteId: string, wasEdit: boolean) => void;
}

function loadDraft(): SavedDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedDraft;
  } catch {
    return null;
  }
}

export function NoteComposer({
  targetInboxId,
  recipientName,
  isUnlocked,
  editing,
  onCancelEdit,
  onSaved,
}: NoteComposerProps) {
  const initialPreset = AVATAR_PRESETS[0];

  const [displayName, setDisplayName] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [accentColor, setAccentColor] = useState<AccentColor>('pink');
  const [avatarGrid, setAvatarGrid] = useState<string>(initialPreset.grid);
  const [avatarBg, setAvatarBg] = useState<AvatarBgHex>(initialPreset.bg);
  const [slapCount, setSlapCount] = useState<number>(0);
  const [slapIntensity, setSlapIntensity] = useState<number>(3);
  const [iqEstimate, setIqEstimate] = useState<number>(3);
  const [relationship, setRelationship] = useState<RelationshipType>('friend');
  const [body, setBody] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<SentReceiptData | null>(null);

  useEffect(() => {
    if (editing) return;
    const saved = loadDraft();
    if (saved) {
      setDisplayName(saved.displayName ?? '');
      setIsAnonymous(Boolean(saved.isAnonymous));
      setAccentColor(saved.accentColor in ACCENT_BY_ID ? saved.accentColor : 'pink');
      setAvatarGrid(saved.avatarGrid || initialPreset.grid);
      setAvatarBg(saved.avatarBg || initialPreset.bg);
      setSlapCount(clampSlapCount(Number(saved.slapCount ?? 0)));
      setSlapIntensity(clampSlapIntensity(Number(saved.slapIntensity ?? 3)));
      setIqEstimate(clampIqEstimate(Number(saved.iqEstimate ?? 3)));
      setRelationship(sanitizeRelationship(saved.relationship));
      setBody(saved.body ?? '');
    }
  }, [editing, initialPreset.bg, initialPreset.grid]);

  useEffect(() => {
    if (!editing) return;
    setDisplayName(editing.note.isAnonymous ? '' : editing.note.displayName);
    setIsAnonymous(editing.note.isAnonymous);
    setAccentColor(editing.note.accentColor);
    setAvatarGrid(editing.note.avatarGrid);
    setAvatarBg(editing.note.avatarBg);
    setSlapCount(clampSlapCount(editing.note.slapCount));
    setSlapIntensity(clampSlapIntensity(editing.note.slapIntensity));
    setIqEstimate(clampIqEstimate(editing.note.iqEstimate));
    setRelationship(sanitizeRelationship(editing.note.relationship));
    setBody(editing.body);
    setErrorMsg(null);
    setCelebration(null);
  }, [editing]);

  useEffect(() => {
    if (editing) return;
    try {
      const payload: SavedDraft = {
        displayName,
        isAnonymous,
        accentColor,
        avatarGrid,
        avatarBg,
        slapCount,
        slapIntensity,
        iqEstimate,
        relationship,
        body,
      };
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    accentColor,
    avatarBg,
    avatarGrid,
    body,
    displayName,
    editing,
    iqEstimate,
    isAnonymous,
    relationship,
    slapCount,
    slapIntensity,
  ]);

  const accentMeta = ACCENT_BY_ID[accentColor];
  const previewName = isAnonymous
    ? 'Anonymous'
    : displayName.trim() || 'Your name';

  const handleReset = () => {
    if (editing) {
      onCancelEdit();
      return;
    }
    const preset = AVATAR_PRESETS[0];
    setDisplayName('');
    setIsAnonymous(false);
    setAccentColor('pink');
    setAvatarGrid(preset.grid);
    setAvatarBg(preset.bg);
    setSlapCount(0);
    setSlapIntensity(3);
    setIqEstimate(3);
    setRelationship('friend');
    setBody('');
    setErrorMsg(null);
    setCelebration(null);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isUnlocked) {
      setErrorMsg('The capsule is already open. New notes are closed.');
      return;
    }

    const trimmedName = displayName.trim();
    if (!isAnonymous && trimmedName.length === 0) {
      setErrorMsg('Enter your name or switch on Stay anonymous.');
      return;
    }

    const trimmedBody = body.trim();
    if (trimmedBody.length === 0) {
      setErrorMsg('Write a message before sealing your note.');
      return;
    }

    setSubmitting(true);
    try {
      const finalName = isAnonymous ? 'Anonymous' : trimmedName.slice(0, MAX_DISPLAY_NAME);
      const safeSlapCount = clampSlapCount(slapCount);
      const safeSlapIntensity = clampSlapIntensity(slapIntensity);
      const safeIq = clampIqEstimate(iqEstimate);
      const safeRel = sanitizeRelationship(relationship);
      const payload = {
        inboxId: targetInboxId,
        displayName: finalName,
        isAnonymous,
        accentColor,
        avatarGrid,
        avatarBg,
        slapCount: safeSlapCount,
        slapIntensity: safeSlapIntensity,
        iqEstimate: safeIq,
        relationship: safeRel,
        body: trimmedBody.slice(0, MAX_BODY_LENGTH),
      };

      if (editing) {
        await updateNoteAtomic(editing.note.id, payload);
        onSaved(editing.note.id, true);
      } else {
        const noteId = await createNoteAtomic(payload);
        setCelebration({
          displayName: finalName,
          avatarGrid,
          avatarBg,
          accentColor,
          slapCount: safeSlapCount,
          slapIntensity: safeSlapIntensity,
          iqEstimate: safeIq,
          relationship: safeRel,
        });
        setBody('');
        setDisplayName('');
        setIsAnonymous(false);
        setSlapCount(0);
        setSlapIntensity(3);
        setIqEstimate(3);
        setRelationship('friend');
        try {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // Ignore
        }
        onSaved(noteId, false);
        window.setTimeout(() => {
          document.getElementById('write')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Could not save your note.';
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        setErrorMsg(parsed.error || raw);
      } catch {
        setErrorMsg(raw);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="write"
      data-surface="paper"
      className="writer-canvas border-t border-[#0A0A0A] py-14 md:py-22 px-5 md:px-7"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#0A0A0A]">
          <div>
            <p className="text-xs font-medium text-[#0A0A0A]/65 mb-2">
              {editing ? 'Editing sealed note' : `For ${recipientName} · No sign-in required`}
            </p>
            <h2 className="text-3xl md:text-5xl font-semibold tracking-tight text-[#0A0A0A] balance">
              {celebration
                ? 'Sent & sealed.'
                : editing
                  ? 'Update your avatar or message.'
                  : 'Choose an avatar. Send a sealed note.'}
            </h2>
          </div>
          {editing && !celebration && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="btn-secondary btn-sm self-start md:self-auto"
            >
              Cancel edit
            </button>
          )}
        </div>

        {celebration ? (
          <div className="pt-8">
            <CelebrateSend
              recipientName={recipientName}
              receipt={celebration}
              onWriteAnother={handleReset}
            />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pt-10 items-start"
          >
            {/* Left Side: Ready-Made Pixel Avatar Picker + Collapsible Custom Maker */}
            <div className="lg:col-span-6 lg:pr-8 lg:border-r lg:border-[#0A0A0A]">
              <AvatarEditor
                grid={avatarGrid}
                bg={avatarBg}
                onChangeGrid={setAvatarGrid}
                onChangeBg={setAvatarBg}
                previewName={previewName}
                previewAccentBg={accentMeta.bg}
                previewAccentFg={accentMeta.fg}
                slapCount={slapCount}
                slapIntensity={slapIntensity}
              />
            </div>

            {/* Right Side: Relationship + IQ Scale + Slap-o-Meter + Message Composer */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-[#0A0A0A]">
                  Write your message
                </h3>
                <p className="text-sm text-[#0A0A0A]/70">
                  No account needed. Send right away — your message stays locked until the countdown ends.
                </p>
              </div>

              {/* Name + Stay Anonymous Toggle */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="note-display-name"
                    className="text-sm font-semibold text-[#0A0A0A]"
                  >
                    From
                  </label>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isAnonymous}
                    onClick={() => setIsAnonymous((v) => !v)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#0A0A0A] cursor-pointer"
                  >
                    <span
                      className="w-10 h-5 border border-[#0A0A0A] relative inline-block transition-colors"
                      style={{
                        backgroundColor: isAnonymous ? '#0A0A0A' : '#FFFFFF',
                      }}
                      aria-hidden="true"
                    >
                      <span
                        className="block w-3.5 h-3.5 absolute top-[2px] transition-transform"
                        style={{
                          backgroundColor: isAnonymous ? 'var(--sodium)' : '#0A0A0A',
                          transform: isAnonymous ? 'translateX(22px)' : 'translateX(2px)',
                        }}
                      />
                    </span>
                    <span>Stay anonymous</span>
                  </button>
                </div>

                {isAnonymous ? (
                  <div className="border border-[#0A0A0A] bg-[#FFFFFF] px-4 py-3 text-sm text-[#0A0A0A]">
                    Your note will appear as <strong>Anonymous</strong> with your pixel avatar.
                    No email or personal info is collected.
                  </div>
                ) : (
                  <input
                    id="note-display-name"
                    type="text"
                    maxLength={MAX_DISPLAY_NAME}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name or nickname"
                    className="w-full h-12 px-4 border border-[#0A0A0A] bg-[#FFFFFF] text-[#0A0A0A] text-base placeholder:text-[#0A0A0A]/40 focus-visible:outline-[#2370E8]"
                  />
                )}
              </div>

              {/* Dynamic Relationship Selector */}
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-semibold text-[#0A0A0A]">
                  What is your relationship with {recipientName}?
                </span>
                <div className="flex flex-wrap gap-2">
                  {RELATIONSHIP_OPTIONS.map((opt) => {
                    const selected = relationship === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setRelationship(opt.id)}
                        className="px-3 py-2 border border-[#0A0A0A] text-xs font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: selected ? opt.color : '#FFFFFF',
                          color: '#0A0A0A',
                          outline: selected ? '2px solid #0A0A0A' : 'none',
                          outlineOffset: selected ? '-2px' : '0',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Accent Band Selector */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-[#0A0A0A]">
                  Card color band
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {ACCENT_COLORS.map((color) => {
                    const selected = accentColor === color.id;
                    return (
                      <button
                        key={color.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setAccentColor(color.id)}
                        className="h-10 px-2 border border-[#0A0A0A] text-xs font-semibold flex items-center justify-center whitespace-nowrap"
                        style={{
                          backgroundColor: selected ? color.bg : '#FFFFFF',
                          color: selected ? color.fg : '#0A0A0A',
                          outline: selected ? '2px solid #0A0A0A' : 'none',
                          outlineOffset: selected ? '2px' : '0',
                        }}
                      >
                        {color.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4-Point IQ Scale */}
              <IqScale
                recipientName={recipientName}
                iqEstimate={iqEstimate}
                onChange={setIqEstimate}
              />

              {/* Dual Slap Sliders / Slap-o-Meter */}
              <SlapMeter
                recipientName={recipientName}
                slapCount={slapCount}
                slapIntensity={slapIntensity}
                onChangeCount={setSlapCount}
                onChangeIntensity={setSlapIntensity}
              />

              {/* Message Textarea */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="note-body"
                    className="text-sm font-semibold text-[#0A0A0A]"
                  >
                    Your message
                  </label>
                  <span className="text-xs font-medium text-[#0A0A0A]/65 tnum">
                    {body.length} / {MAX_BODY_LENGTH}
                  </span>
                </div>
                <textarea
                  id="note-body"
                  maxLength={MAX_BODY_LENGTH}
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a Happy New Year wish, memory, or roast to unlock on January 1..."
                  className="w-full p-4 border border-[#0A0A0A] bg-[#FFFFFF] text-[#0A0A0A] text-base leading-relaxed resize-y placeholder:text-[#0A0A0A]/40 focus-visible:outline-[#2370E8]"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="border border-[#0A0A0A] bg-[#FF5A5A] text-[#0A0A0A] px-4 py-3 text-sm font-medium"
                >
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting || isUnlocked}
                  className="btn-primary"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isUnlocked
                      ? 'Capsule is open'
                      : submitting
                        ? 'Sealing...'
                        : editing
                          ? 'Save sealed changes'
                          : 'Seal & send note'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={submitting}
                  className="btn-secondary"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{editing ? 'Discard edit' : 'Reset'}</span>
                </button>
              </div>

              <p className="text-xs text-[#0A0A0A]/65 leading-relaxed">
                Only {recipientName} (signed in with Gmail) can see senders, export PNGs, and open
                messages when the countdown reaches zero.
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
