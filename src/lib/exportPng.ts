import {
  ACCENT_BY_ID,
  AVATAR_SIZE,
  PALETTE_HEX_MAP,
  sanitizeAvatarBg,
  sanitizeAvatarGrid,
} from './pixelAvatar';
import {
  getIqMeta,
  getSlapIntensityMeta,
  IQ_LEVELS,
  RELATIONSHIP_BY_ID,
  type CapsuleNote,
} from './notes';

const FONT_STACK = '"Inter Tight", "Helvetica Neue", Helvetica, Arial, sans-serif';
const INK = '#0A0A0A';
const SODIUM = '#F3ACF0';

/* ------------------------------------------------------------------ */
/*  Note story export — same 1080×1920 story canvas as Secret Knock    */
/* ------------------------------------------------------------------ */

const STORY_W = 1080;
const STORY_H = 1920;

// Card geometry — everything important stays inside the central 1080×1400 story safe area.
const CARD_X = 56;
const CARD_Y = 248;
const CARD_W = 968;
const CARD_H = 1372;
const PAD = 46;
const BAND_H = 84;
const FOOTER_H = 76;
const AVATAR_SIZE_PX = 204;
const HEADER_TOP = CARD_Y + BAND_H + 34;
const DIVIDER_Y = HEADER_TOP + AVATAR_SIZE_PX + 32;
const REGION_TOP = DIVIDER_Y + 28;
const REGION_BOTTOM = CARD_Y + CARD_H - FOOTER_H - 26;
const REGION_H = REGION_BOTTOM - REGION_TOP;
const INNER_X = CARD_X + PAD;
const INNER_W = CARD_W - PAD * 2;
const GAP = 22;
const MIN_MESSAGE_BOX_H = 280;
const BODY_SIZES = [56, 52, 48, 44, 40, 36, 33, 30, 27, 25, 23, 22] as const;

export type StoryStyle = 'pink' | 'clean' | 'dark';

export const STORY_STYLES: readonly { id: StoryStyle; label: string }[] = [
  { id: 'pink', label: 'Pink' },
  { id: 'clean', label: 'Clean' },
  { id: 'dark', label: 'Dark' },
] as const;

interface StoryTheme {
  background: string;
  confetti: string[];
  card: string;
  ink: string;
  soft: string;
  shade: string;
  messageBg: string;
  answerBg: string;
  footerBg: string;
  footerBrand: string;
  footerMeta: string;
}

const STORY_THEMES: Record<StoryStyle, StoryTheme> = {
  pink: {
    background: '#F3ACF0',
    confetti: ['#0A0A0A', '#FFFFFF', '#FFE17D', '#2370E8', '#A98BF7', '#22C98A'],
    card: '#FFFFFF',
    ink: '#0A0A0A',
    soft: 'rgba(10,10,10,0.6)',
    shade: '#0A0A0A',
    messageBg: '#FFFFFF',
    answerBg: '#F4F4F5',
    footerBg: '#0A0A0A',
    footerBrand: '#F3ACF0',
    footerMeta: '#F3ACF0',
  },
  clean: {
    background: '#F1EEE6',
    confetti: ['#0A0A0A', '#2370E8', '#FFE17D', '#FFFFFF', '#A98BF7'],
    card: '#FFFFFF',
    ink: '#0A0A0A',
    soft: 'rgba(10,10,10,0.6)',
    shade: '#0A0A0A',
    messageBg: '#FAF8F3',
    answerBg: '#FAF8F3',
    footerBg: '#0A0A0A',
    footerBrand: '#FFFFFF',
    footerMeta: '#FFFFFF',
  },
  dark: {
    background: '#0B0B0E',
    confetti: ['#F3ACF0', '#FFE17D', '#2370E8', '#FFFFFF', '#22C98A'],
    card: '#17171B',
    ink: '#F5F5F7',
    soft: 'rgba(245,245,247,0.62)',
    shade: '#000000',
    messageBg: '#1F1F24',
    answerBg: '#1F1F24',
    footerBg: '#F3ACF0',
    footerBrand: '#0A0A0A',
    footerMeta: '#0A0A0A',
  },
};

const SEALED_BODY_TEXT = 'This message stays sealed until 01 January 2027, 00:00 UTC.';
const SITE_URL = 'miadninezero.github.io/happy-new-year-t10';

export interface NoteStoryOptions {
  note: CapsuleNote;
  body: string | null;
  isUnlocked: boolean;
  recipientName?: string;
  style?: StoryStyle;
}

function drawPixelAvatar(
  ctx: CanvasRenderingContext2D,
  grid: string,
  bg: string,
  x: number,
  y: number,
  size: number
): void {
  const safeGrid = sanitizeAvatarGrid(grid);
  const safeBg = sanitizeAvatarBg(bg);
  const cell = size / AVATAR_SIZE;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = safeBg;
  ctx.fillRect(x, y, size, size);

  for (let i = 0; i < safeGrid.length; i++) {
    const hex = PALETTE_HEX_MAP[safeGrid[i]];
    if (!hex) continue;
    const col = i % AVATAR_SIZE;
    const row = Math.floor(i / AVATAR_SIZE);
    ctx.fillStyle = hex;
    ctx.fillRect(
      Math.floor(x + col * cell),
      Math.floor(y + row * cell),
      Math.ceil(cell),
      Math.ceil(cell)
    );
  }
  ctx.restore();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      if (lines.length > 0) lines.push('');
      continue;
    }
    const words = para.trim().split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of Array.from(word)) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight: number
): number {
  for (let size = startSize; size >= minSize; size -= 2) {
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
  }
  return minSize;
}

function formatDateLabel(d: Date | null): string {
  if (!d) return 'Sealed';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function sanitizeFilenamePart(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  return cleaned || 'note';
}

function storyFilename(options: NoteStoryOptions): string {
  const note = options.note;
  const who = note.isAnonymous ? 'anonymous' : sanitizeFilenamePart(note.displayName);
  const date = sanitizeFilenamePart(formatDateLabel(note.createdAt));
  return `sealed-note-story-${who}-${date}.png`;
}

function drawBackground(ctx: CanvasRenderingContext2D, theme: StoryTheme): void {
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, STORY_W, STORY_H);

  const confetti: [number, number, number][] = [
    // top strip
    [34, 54, 24],
    [72, 92, 14],
    [940, 54, 28],
    [994, 106, 16],
    [1028, 46, 14],
    [70, 156, 14],
    [982, 176, 16],
    [902, 132, 12],
    [178, 82, 12],
    // side strips
    [18, 468, 14],
    [28, 760, 10],
    [20, 1250, 16],
    [1044, 560, 14],
    [1034, 980, 12],
    [1040, 1380, 16],
    // bottom strip
    [30, 1724, 26],
    [78, 1782, 14],
    [1000, 1704, 28],
    [958, 1766, 14],
    [1040, 1808, 16],
    [52, 1846, 16],
    [1022, 1870, 14],
    [150, 1768, 12],
    [900, 1858, 12],
  ];
  const colors = theme.confetti;
  confetti.forEach(([x, y, size], index) => {
    ctx.fillStyle = colors[index % colors.length];
    ctx.fillRect(x, y, size, size);
  });
}

/* --------------------------- verdict block --------------------------- */

const VERDICT_LABEL_H = 46;
const VERDICT_ROW_H = 116;
const VERDICT_GAP = 14;
const VERDICT_H = VERDICT_LABEL_H + VERDICT_ROW_H + VERDICT_GAP + VERDICT_ROW_H;
const VERDICT_PAD = 20;

function drawVerdict(
  ctx: CanvasRenderingContext2D,
  note: CapsuleNote,
  isUnlocked: boolean,
  recipient: string,
  x: number,
  top: number,
  accentBg: string,
  accentFg: string,
  theme: StoryTheme
): void {
  const name = recipient.toUpperCase();
  let y = top;

  // Label chip
  ctx.font = `700 22px ${FONT_STACK}`;
  const label = 'THE VERDICT';
  const labelW = ctx.measureText(label).width + 34;
  ctx.fillStyle = accentBg;
  ctx.fillRect(x, y, labelW, 40);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, labelW, 40);
  ctx.fillStyle = accentFg;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, x + 17, y + 28);
  y += VERDICT_LABEL_H;

  const halfW = (INNER_W - VERDICT_GAP) / 2;
  const textW = halfW - VERDICT_PAD * 2;

  /* --- Relationship card (left) --- */
  ctx.fillStyle = theme.answerBg;
  ctx.fillRect(x, y, halfW, VERDICT_ROW_H);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, halfW, VERDICT_ROW_H);

  ctx.fillStyle = theme.soft;
  ctx.font = `600 20px ${FONT_STACK}`;
  ctx.fillText(`RELATIONSHIP TO ${name}`, x + VERDICT_PAD, y + 34, textW);

  const relMeta = RELATIONSHIP_BY_ID[note.relationship];
  const relText = relMeta.label;
  ctx.font = `700 30px ${FONT_STACK}`;
  const relSize = fitFontSize(ctx, relText, textW - 28, 30, 15, 700);
  ctx.font = `700 ${relSize}px ${FONT_STACK}`;
  const chipW = Math.min(textW, Math.ceil(ctx.measureText(relText).width) + 28);
  const chipH = 46;
  const chipY = y + 50;
  ctx.fillStyle = relMeta.color;
  ctx.fillRect(x + VERDICT_PAD, chipY, chipW, chipH);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + VERDICT_PAD, chipY, chipW, chipH);
  ctx.fillStyle = INK;
  ctx.fillText(relText, x + VERDICT_PAD + 14, chipY + chipH / 2 + relSize * 0.35, chipW - 28);

  /* --- IQ card (right) --- */
  const iqX = x + halfW + VERDICT_GAP;
  ctx.fillStyle = theme.answerBg;
  ctx.fillRect(iqX, y, halfW, VERDICT_ROW_H);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(iqX, y, halfW, VERDICT_ROW_H);

  ctx.fillStyle = theme.soft;
  ctx.font = `600 20px ${FONT_STACK}`;
  ctx.fillText(`IQ FOR ${name}`, iqX + VERDICT_PAD, y + 34, textW);

  const iqMeta = getIqMeta(note.iqEstimate);
  if (isUnlocked) {
    ctx.fillStyle = theme.ink;
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(iqMeta.label.toUpperCase(), iqX + halfW - VERDICT_PAD, y + 34, textW);
    ctx.textAlign = 'left';
  }

  const iqGap = 8;
  const iqBarW = (textW - iqGap * 3) / 4;
  const iqBarY = y + 62;
  const iqBarH = 24;
  IQ_LEVELS.forEach((lvl, idx) => {
    const bx = iqX + VERDICT_PAD + idx * (iqBarW + iqGap);
    ctx.fillStyle = isUnlocked && lvl.value <= note.iqEstimate ? iqMeta.color : '#FFFFFF';
    ctx.fillRect(bx, iqBarY, iqBarW, iqBarH);
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, iqBarY, iqBarW, iqBarH);
  });

  /* --- Slap-o-meter card (full width) --- */
  const slapY = y + VERDICT_ROW_H + VERDICT_GAP;
  ctx.fillStyle = theme.answerBg;
  ctx.fillRect(x, slapY, INNER_W, VERDICT_ROW_H);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, slapY, INNER_W, VERDICT_ROW_H);

  ctx.fillStyle = theme.soft;
  ctx.font = `600 20px ${FONT_STACK}`;
  ctx.fillText(`SLAPS FOR ${name}`, x + VERDICT_PAD, slapY + 34);

  if (isUnlocked) {
    const slapMeta = getSlapIntensityMeta(note.slapIntensity);
    const slapSummary =
      note.slapCount === 0
        ? '0 slaps · Peaceful'
        : `${note.slapCount}× · ${slapMeta.label} (${note.slapIntensity}/10)`;
    ctx.fillStyle = theme.ink;
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(slapSummary, x + INNER_W - VERDICT_PAD, slapY + 34, INNER_W - VERDICT_PAD * 2 - 220);
    ctx.textAlign = 'left';
  }

  const slapGap = 6;
  const fullW = INNER_W - VERDICT_PAD * 2;
  const slapBarW = (fullW - slapGap * 9) / 10;
  const slapBarY = slapY + 62;
  const slapBarH = 24;
  const activeBars = note.slapCount === 0 ? 0 : note.slapIntensity;
  const slapColor = getSlapIntensityMeta(note.slapIntensity).color;
  for (let i = 0; i < 10; i++) {
    const bx = x + VERDICT_PAD + i * (slapBarW + slapGap);
    ctx.fillStyle = isUnlocked && i < activeBars ? slapColor : '#FFFFFF';
    ctx.fillRect(bx, slapBarY, slapBarW, slapBarH);
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, slapBarY, slapBarW, slapBarH);
  }
}

/* ----------------------------- message box ---------------------------- */

function drawMessage(
  ctx: CanvasRenderingContext2D,
  body: string,
  boxY: number,
  boxH: number,
  textColor: string,
  theme: StoryTheme
): void {
  const text = body.trim() || '…';
  const pad = 38;
  const textW = INNER_W - pad * 2;
  const textH = Math.max(40, boxH - pad * 2);

  let chosenSize: number = BODY_SIZES[BODY_SIZES.length - 1];
  let chosenLines: string[] | null = null;
  // BODY_SIZES runs largest → smallest, so binary-search for the biggest size that fits.
  let lo = 0;
  let hi = BODY_SIZES.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const size = BODY_SIZES[mid];
    const candidateLineH = Math.round(size * 1.34);
    ctx.font = `600 ${size}px ${FONT_STACK}`;
    const lines = wrapText(ctx, text, textW);
    if (lines.length * candidateLineH <= textH) {
      chosenSize = size;
      chosenLines = lines;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  const lineH = Math.round(chosenSize * 1.34);
  if (chosenLines === null) {
    // Even the smallest size overflows: truncate to the lines that fit.
    ctx.font = `600 ${chosenSize}px ${FONT_STACK}`;
    const allLines = wrapText(ctx, text, textW);
    const maxLines = Math.max(1, Math.floor(textH / lineH));
    chosenLines = allLines.slice(0, maxLines);
    let last = chosenLines[chosenLines.length - 1] ?? '';
    while (last.length > 0 && ctx.measureText(`${last}…`).width > textW) {
      last = last.slice(0, -1).trimEnd();
    }
    chosenLines[chosenLines.length - 1] = `${last}…`;
  }

  ctx.font = `600 ${chosenSize}px ${FONT_STACK}`;
  ctx.fillStyle = textColor;
  ctx.textBaseline = 'alphabetic';
  const totalH = chosenLines.length * lineH;
  const startTop = boxY + pad + Math.max(0, (textH - totalH) / 2);
  chosenLines.forEach((line, index) => {
    ctx.fillText(line, INNER_X + pad, startTop + index * lineH + chosenSize * 0.82);
  });
}

/**
 * Draws the story image onto a fresh canvas. Exported separately so it can be used for
 * previews or tests without triggering a download.
 */
export function renderNoteStoryCanvas(options: NoteStoryOptions): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const note = options.note;
  const accent = ACCENT_BY_ID[note.accentColor] ?? ACCENT_BY_ID.pink;
  const theme = STORY_THEMES[options.style ?? 'pink'] ?? STORY_THEMES.pink;
  const recipient = (options.recipientName ?? '').trim() || 'Miad';
  const dateLabel = formatDateLabel(note.createdAt).toUpperCase();
  const unlocked = options.isUnlocked && Boolean(options.body);
  const body = unlocked && options.body ? options.body : SEALED_BODY_TEXT;

  drawBackground(ctx, theme);

  // Card shadow + surface
  ctx.fillStyle = theme.shade;
  ctx.fillRect(CARD_X + 14, CARD_Y + 14, CARD_W, CARD_H);
  ctx.fillStyle = theme.card;
  ctx.fillRect(CARD_X, CARD_Y, CARD_W, CARD_H);

  // Accent band at the top of the card
  ctx.fillStyle = accent.bg;
  ctx.fillRect(CARD_X, CARD_Y, CARD_W, BAND_H);
  ctx.fillStyle = theme.ink;
  ctx.fillRect(CARD_X, CARD_Y + BAND_H - 4, CARD_W, 4);

  ctx.fillStyle = accent.fg;
  ctx.font = `700 25px ${FONT_STACK}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(note.isAnonymous ? 'ANONYMOUS NOTE' : 'A NOTE', INNER_X, CARD_Y + 54);
  ctx.font = `600 25px ${FONT_STACK}`;
  ctx.textAlign = 'right';
  ctx.fillText(dateLabel, CARD_X + CARD_W - PAD, CARD_Y + 54);
  ctx.textAlign = 'left';

  // Avatar with a hard pixel shadow.
  const avatarX = INNER_X;
  const avatarY = HEADER_TOP;
  ctx.fillStyle = theme.shade;
  ctx.fillRect(avatarX + 8, avatarY + 8, AVATAR_SIZE_PX, AVATAR_SIZE_PX);
  drawPixelAvatar(ctx, note.avatarGrid, note.avatarBg, avatarX, avatarY, AVATAR_SIZE_PX);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(avatarX, avatarY, AVATAR_SIZE_PX, AVATAR_SIZE_PX);

  // Sender and recipient block. The avatar belongs to the sender, so "FROM Anonymous"
  // sits next to it; the reader's name goes in a separate TO chip underneath so it is
  // never mistaken for the anonymous writer's name.
  const metaX = avatarX + AVATAR_SIZE_PX + 32;
  const metaW = CARD_X + CARD_W - PAD - metaX;
  const senderLabel = note.isAnonymous ? 'Anonymous' : note.displayName;

  ctx.fillStyle = theme.soft;
  ctx.font = `700 25px ${FONT_STACK}`;
  ctx.fillText('FROM', metaX, avatarY + 28);

  const senderSize = fitFontSize(ctx, senderLabel, metaW, 62, 34, 700);
  ctx.fillStyle = theme.ink;
  ctx.font = `700 ${senderSize}px ${FONT_STACK}`;
  ctx.fillText(senderLabel, metaX, avatarY + 28 + senderSize + 14, metaW);

  const toText = `TO  ${recipient}`;
  const toSize = fitFontSize(ctx, toText, metaW - 36, 30, 20, 700);
  ctx.font = `700 ${toSize}px ${FONT_STACK}`;
  const chipW = Math.min(metaW, Math.ceil(ctx.measureText(toText).width) + 36);
  const chipH = 48;
  const chipY = avatarY + AVATAR_SIZE_PX - chipH - 8;
  ctx.fillStyle = accent.bg;
  ctx.fillRect(metaX, chipY, chipW, chipH);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(metaX, chipY, chipW, chipH);
  ctx.fillStyle = accent.fg;
  ctx.fillText(toText, metaX + 18, chipY + chipH / 2 + toSize * 0.35, chipW - 36);

  // Divider
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(INNER_X, DIVIDER_Y);
  ctx.lineTo(INNER_X + INNER_W, DIVIDER_Y);
  ctx.stroke();

  // Verdict block sits at the bottom of the region; the message box takes the rest.
  const messageH = Math.max(MIN_MESSAGE_BOX_H, REGION_H - VERDICT_H - GAP);

  // Message box
  ctx.fillStyle = theme.shade;
  ctx.fillRect(INNER_X + 8, REGION_TOP + 8, INNER_W, messageH);
  ctx.fillStyle = unlocked ? theme.messageBg : INK;
  ctx.fillRect(INNER_X, REGION_TOP, INNER_W, messageH);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(INNER_X, REGION_TOP, INNER_W, messageH);
  // Small accent corner block on the message box
  ctx.fillStyle = accent.bg;
  ctx.fillRect(INNER_X + 24, REGION_TOP - 9, 84, 18);
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(INNER_X + 24, REGION_TOP - 9, 84, 18);

  drawMessage(ctx, body, REGION_TOP, messageH, unlocked ? theme.ink : SODIUM, theme);

  drawVerdict(
    ctx,
    note,
    options.isUnlocked,
    recipient,
    INNER_X,
    REGION_TOP + messageH + GAP,
    accent.bg,
    accent.fg,
    theme
  );

  // Footer strip
  const footerY = CARD_Y + CARD_H - FOOTER_H;
  ctx.fillStyle = theme.footerBg;
  ctx.fillRect(CARD_X, footerY, CARD_W, FOOTER_H);
  ctx.fillStyle = theme.footerBrand;
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillText('SEALED NOTES', INNER_X, footerY + 48);
  ctx.fillStyle = theme.footerMeta;
  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.textAlign = 'right';
  ctx.fillText(SITE_URL, CARD_X + CARD_W - PAD, footerY + 48);
  ctx.textAlign = 'left';

  // Card border on top of everything
  ctx.strokeStyle = theme.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(CARD_X, CARD_Y, CARD_W, CARD_H);

  return canvas;
}

let storyFontsPromise: Promise<void> | null = null;

function ensureStoryFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return Promise.resolve();
  if (!storyFontsPromise) {
    storyFontsPromise = Promise.all([
      document.fonts.load(`700 64px "Inter Tight"`),
      document.fonts.load(`600 52px "Inter Tight"`),
      document.fonts.load(`600 31px "Inter Tight"`),
    ])
      .then(() => document.fonts.ready)
      .then(() => undefined)
      .catch(() => {
        // The fallback stack renders fine if the web font cannot load.
      });
  }
  return storyFontsPromise;
}

/** Renders the note and resolves with a PNG blob + a suggested filename. */
export async function buildNoteStoryImage(
  options: NoteStoryOptions
): Promise<{ blob: Blob; filename: string }> {
  await ensureStoryFonts();
  const canvas = renderNoteStoryCanvas(options);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Could not build the story image.'));
    }, 'image/png');
  });
  return { blob, filename: storyFilename(options) };
}

/** Triggers a normal browser download for the given PNG blob. */
function downloadPngBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Builds the story-style PNG for a sealed note and downloads it. */
export async function exportNoteCardPng(
  note: CapsuleNote,
  options: { isUnlocked: boolean; body: string | null; recipientName?: string; style?: StoryStyle }
): Promise<void> {
  const { blob, filename } = await buildNoteStoryImage({
    note,
    body: options.body,
    isUnlocked: options.isUnlocked,
    recipientName: options.recipientName,
    style: options.style,
  });
  downloadPngBlob(blob, filename);
}

/* ------------------------------------------------------------------ */
/*  Board summary export                                               */
/* ------------------------------------------------------------------ */

function sanitizeFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || 'note';
}

function triggerDownload(canvas: HTMLCanvasElement, filename: string) {
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportBoardSummaryPng(
  notes: CapsuleNote[],
  isUnlocked: boolean,
  recipientName = 'Miad'
): void {
  if (notes.length === 0) return;

  const cols = Math.min(4, Math.max(1, notes.length));
  const rows = Math.ceil(notes.length / cols);
  const cardW = 260;
  const cardH = 368;
  const gap = 24;
  const pad = 48;
  const headerH = 148;
  const footerH = 56;

  const gridW = cols * cardW + (cols - 1) * gap;
  const width = Math.max(720, gridW + pad * 2);
  const startX = Math.floor((width - gridW) / 2);
  const height = headerH + 36 + rows * cardH + (rows - 1) * gap + 48 + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#F3ACF0';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, 0, width, headerH);

  const totalSlaps = notes.reduce((sum, n) => sum + n.slapCount, 0);
  const avgIq = getIqMeta(
    Math.round(notes.reduce((sum, n) => sum + n.iqEstimate, 0) / notes.length)
  );
  ctx.fillStyle = '#F3ACF0';
  ctx.font = `600 15px ${FONT_STACK}`;
  ctx.fillText(
    `${isUnlocked ? 'UNLOCKED' : 'SEALED BOARD'}  ·  FOR ${recipientName.toUpperCase()}`,
    pad,
    46
  );
  ctx.font = `700 42px ${FONT_STACK}`;
  ctx.fillText(`${notes.length} ${notes.length === 1 ? 'Note' : 'Notes'}`, pad, 98);

  if (isUnlocked) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FF5A5A';
    ctx.font = `700 30px ${FONT_STACK}`;
    ctx.fillText(`${totalSlaps} Slaps for ${recipientName}`, width - pad, 86);
    ctx.fillStyle = avgIq.color;
    ctx.font = `600 18px ${FONT_STACK}`;
    ctx.fillText(`Avg IQ estimate for ${recipientName}: ${avgIq.label}`, width - pad, 120);
    ctx.textAlign = 'left';
  }

  notes.forEach((note, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (cardW + gap);
    const y = headerH + 36 + row * (cardH + gap);
    const accent = ACCENT_BY_ID[note.accentColor];
    const slapMeta = getSlapIntensityMeta(note.slapIntensity);
    const iqMeta = getIqMeta(note.iqEstimate);
    const relMeta = RELATIONSHIP_BY_ID[note.relationship];

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, cardW, cardH);

    const avSize = cardW - 24;
    drawPixelAvatar(ctx, note.avatarGrid, note.avatarBg, x + 12, y + 12, avSize);
    ctx.strokeStyle = '#0A0A0A';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 12, y + 12, avSize, avSize);

    const bandY = y + 24 + avSize;
    const bandH = cardH - (bandY - y);
    ctx.fillStyle = accent.bg;
    ctx.fillRect(x, bandY, cardW, bandH);
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(x, bandY, cardW, 2);

    ctx.fillStyle = accent.fg;
    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.globalAlpha = 0.9;
    ctx.fillText(
      isUnlocked
        ? `${relMeta.shortLabel}  ·  ${recipientName} IQ: ${iqMeta.label}`
        : relMeta.shortLabel,
      x + 14,
      bandY + 26,
      cardW - 28
    );
    if (!isUnlocked) {
      ctx.strokeStyle = '#0A0A0A';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + cardW - 74, bandY + 15, 60, 14);
    }
    ctx.globalAlpha = 1;

    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(note.displayName, x + 14, bandY + 56, cardW - 28);

    ctx.font = `600 14px ${FONT_STACK}`;
    ctx.globalAlpha = 0.85;
    if (isUnlocked) {
      const slapLabel =
        note.slapCount === 0
          ? '0 slaps · peaceful'
          : `For ${recipientName}: ${note.slapCount}× slap · ${slapMeta.label}`;
      ctx.fillText(slapLabel, x + 14, bandY + 84, cardW - 28);
    } else {
      ctx.strokeStyle = '#0A0A0A';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 14, bandY + 72, 96, 14);
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#0A0A0A';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, cardW, cardH);
  });

  const footY = height - footerH;
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, footY, width, footerH);
  ctx.fillStyle = '#F3ACF0';
  ctx.font = `600 14px ${FONT_STACK}`;
  ctx.fillText('SEALED NOTES  ·  READER SUMMARY PNG', pad, footY + 33);

  triggerDownload(canvas, `sealed-notes-${sanitizeFilename(recipientName)}.png`);
}
