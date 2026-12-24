import { useEffect, useState } from 'react';
import { UNLOCK_TIMESTAMP_MS } from '../lib/firebase';
import { PixelDigits } from './PixelBitmapText';

interface CountdownParts {
  unlocked: boolean;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

function computeCountdown(nowMs: number): CountdownParts {
  const diff = Math.max(0, UNLOCK_TIMESTAMP_MS - nowMs);
  if (diff <= 0) {
    return {
      unlocked: true,
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
    };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    unlocked: false,
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

interface CountdownBandProps {
  recipientName?: string;
  isSignedIn?: boolean;
  onUnlockChange?: (unlocked: boolean) => void;
  onReaderSignIn?: () => void;
}

export function CountdownBand({
  recipientName = 'Miad',
  isSignedIn = false,
  onUnlockChange,
  onReaderSignIn,
}: CountdownBandProps) {
  const [parts, setParts] = useState<CountdownParts>(() => computeCountdown(Date.now()));

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = computeCountdown(Date.now());
      setParts(next);
      if (next.unlocked && onUnlockChange) {
        onUnlockChange(true);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [onUnlockChange]);

  return (
    <section
      id="countdown"
      data-surface="ink"
      className="py-12 md:py-16 px-5 md:px-7"
    >
      <div className="max-w-[1440px] mx-auto flex flex-col gap-10 md:gap-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide opacity-75 mb-2.5 tnum text-[var(--sodium)]">
              Happy New Year 2027 · For {recipientName} · Unlocks 01 Jan, 00:00 UTC
            </p>
            <h1 className="text-4xl md:text-6xl font-semibold tracking-tight leading-[1.04] text-[var(--sodium)] balance">
              {parts.unlocked
                ? `Happy New Year 2027, ${recipientName}.`
                : `Write a Happy New Year note for ${recipientName}.`}
            </h1>
            <p className="mt-3 text-base opacity-80 text-[var(--sodium)]">
              {parts.unlocked
                ? 'All sealed notes are open and ready to read.'
                : 'Write a note now. It unlocks when the countdown hits zero.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a href="#write" className="btn-primary">
              <span>Write a note</span>
            </a>
            {isSignedIn ? (
              <a href="#dashboard" className="btn-secondary">
                My inbox
              </a>
            ) : (
              <button
                type="button"
                onClick={onReaderSignIn}
                className="btn-secondary"
              >
                Create / open inbox
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          <div className="border-t border-[var(--sodium)]/40 pt-4">
            <PixelDigits value={parts.days} color="var(--sodium)" className="h-14 md:h-20 w-auto" />
            <div className="mt-3 text-xs font-medium tracking-wide opacity-80 text-[var(--sodium)] tnum">
              Days
            </div>
          </div>
          <div className="border-t border-[#D873B3]/70 pt-4">
            <PixelDigits value={parts.hours} color="#D873B3" className="h-14 md:h-20 w-auto" />
            <div className="mt-3 text-xs font-medium tracking-wide opacity-80 text-[var(--sodium)] tnum">
              Hours
            </div>
          </div>
          <div className="border-t border-[#22C98A]/70 pt-4">
            <PixelDigits value={parts.minutes} color="#22C98A" className="h-14 md:h-20 w-auto" />
            <div className="mt-3 text-xs font-medium tracking-wide opacity-80 text-[var(--sodium)] tnum">
              Minutes
            </div>
          </div>
          <div className="border-t border-[#A98BF7]/70 pt-4">
            <PixelDigits value={parts.seconds} color="#A98BF7" className="h-14 md:h-20 w-auto" />
            <div className="mt-3 text-xs font-medium tracking-wide opacity-80 text-[var(--sodium)] tnum">
              Seconds
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
