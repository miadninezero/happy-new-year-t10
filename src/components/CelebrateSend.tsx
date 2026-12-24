import { useMemo, useState, type CSSProperties } from 'react';
import { Check, PartyPopper, RotateCcw, Sparkles } from 'lucide-react';
import { ACCENT_BY_ID, type AccentColor, type AvatarBgHex } from '../lib/pixelAvatar';
import {
  getIqMeta,
  getSlapIntensityMeta,
  RELATIONSHIP_BY_ID,
  type RelationshipType,
} from '../lib/notes';
import { PixelAvatarCanvas } from './PixelAvatarCanvas';

export interface SentReceiptData {
  displayName: string;
  avatarGrid: string;
  avatarBg: AvatarBgHex;
  accentColor: AccentColor;
  slapCount: number;
  slapIntensity: number;
  iqEstimate: number;
  relationship: RelationshipType;
}

interface CelebrateSendProps {
  recipientName: string;
  receipt: SentReceiptData;
  onWriteAnother: () => void;
}

const CONFETTI_COLORS = [
  '#F3ACF0',
  '#22C98A',
  '#2370E8',
  '#FFE17D',
  '#FF5A5A',
  '#A98BF7',
  '#7CC7FF',
];

export function CelebrateSend({
  recipientName,
  receipt,
  onWriteAnother,
}: CelebrateSendProps) {
  const [confettiOn, setConfettiOn] = useState<boolean>(true);
  const [burstKey, setBurstKey] = useState<number>(0);

  const pieces = useMemo(() => {
    return Array.from({ length: 34 }, (_, idx) => {
      const left = ((idx * 29 + burstKey * 7) % 96) + 2;
      const drift = (((idx * 17) % 120) - 60);
      const spin = ((idx * 73) % 540) - 270;
      const dur = 1.4 + ((idx * 13) % 12) * 0.1;
      const delay = ((idx * 11) % 8) * 0.06;
      const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length];
      return { idx, left, drift, spin, dur, delay, color };
    });
  }, [burstKey]);

  const accent = ACCENT_BY_ID[receipt.accentColor];
  const relMeta = RELATIONSHIP_BY_ID[receipt.relationship];
  const iqMeta = getIqMeta(receipt.iqEstimate);
  const slapMeta = getSlapIntensityMeta(receipt.slapIntensity);

  return (
    <div className="relative overflow-hidden border-2 border-[#0A0A0A] bg-[#FFFFFF] p-6 md:p-10 my-2">
      {/* Optional Pixel Confetti Layer */}
      {confettiOn && (
        <div
          key={burstKey}
          className="absolute inset-0 overflow-hidden pointer-events-none"
          aria-hidden="true"
        >
          {pieces.map((p) => (
            <span
              key={p.idx}
              className="pixel-confetti"
              style={
                {
                  left: `${p.left}%`,
                  backgroundColor: p.color,
                  animationDelay: `${p.delay}s`,
                  '--drift': `${p.drift}px`,
                  '--spin': `${p.spin}deg`,
                  '--dur': `${p.dur}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] gap-8 items-center">
        {/* Miniature Sealed Card Preview */}
        <div className="w-full max-w-[200px] border-2 border-[#0A0A0A] bg-[#FFFFFF] mx-auto md:mx-0">
          <PixelAvatarCanvas
            grid={receipt.avatarGrid}
            bg={receipt.avatarBg}
            label={`Sealed avatar from ${receipt.displayName}`}
            className="w-full aspect-square block"
          />
          <div
            className="p-3 border-t-2 border-[#0A0A0A]"
            style={{ backgroundColor: accent.bg, color: accent.fg }}
          >
            <div className="text-[11px] font-semibold opacity-85 truncate">
              {relMeta.shortLabel} · {recipientName} IQ: {iqMeta.label}
            </div>
            <div className="text-lg font-bold tracking-tight truncate mt-0.5">
              {receipt.displayName}
            </div>
            {receipt.slapCount > 0 && (
              <div className="mt-1.5">
                <span
                  className="inline-block px-1.5 py-0.5 border border-[#0A0A0A] text-[#0A0A0A] font-bold text-[10px] tnum"
                  style={{ backgroundColor: slapMeta.color }}
                >
                  For {recipientName}: {receipt.slapCount}× slap · L{receipt.slapIntensity}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Celebratory Copy + Actions */}
        <div className="flex flex-col gap-5 text-left">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 border border-[#0A0A0A] bg-[#22C98A] text-[#0A0A0A] text-xs font-bold">
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Sealed for {recipientName}</span>
          </div>

          <div>
            <h3 className="text-3xl md:text-5xl font-semibold tracking-tight text-[#0A0A0A] leading-[1.06] balance">
              Your New Year note is locked in!
            </h3>
            <p className="mt-3 text-base text-[#0A0A0A]/75 max-w-xl">
              Only {recipientName} can see your avatar and ratings now, and your message stays
              sealed until the countdown reaches zero on 01 January 2027.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onWriteAnother}
              className="btn-primary"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Write another note</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!confettiOn) {
                  setConfettiOn(true);
                }
                setBurstKey((k) => k + 1);
              }}
              className="btn-secondary"
            >
              <PartyPopper className="w-4 h-4" aria-hidden="true" />
              <span>Pop confetti</span>
            </button>

            <button
              type="button"
              aria-pressed={confettiOn}
              onClick={() => setConfettiOn((v) => !v)}
              className="seg-btn"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{confettiOn ? 'Confetti: On' : 'Confetti: Off'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
