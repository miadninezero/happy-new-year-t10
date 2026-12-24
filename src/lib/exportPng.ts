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

function drawPixelAvatar(
  ctx: CanvasRenderingContext2D,
  grid: string,
  bg: string,
  x: number,
  y: number,
  size: number
) {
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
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
    }
    if (current) lines.push(current);
  }
  return lines;
}

function formatDateLabel(d: Date | null): string {
  if (!d) return 'Sealed';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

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

export function exportNoteCardPng(
  note: CapsuleNote,
  options: { isUnlocked: boolean; body: string | null; recipientName?: string }
): void {
  const width = 900;
  const pad = 48;
  const accent = ACCENT_BY_ID[note.accentColor];
  const slapMeta = getSlapIntensityMeta(note.slapIntensity);
  const iqMeta = getIqMeta(note.iqEstimate);
  const relMeta = RELATIONSHIP_BY_ID[note.relationship];
  const recipient = options.recipientName || 'Miad';

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) return;

  const contentWidth = width - pad * 2;
  const messageText =
    options.isUnlocked && options.body
      ? options.body
      : 'This message stays sealed until 01 January 2027, 00:00 UTC.';

  mctx.font = `400 24px ${FONT_STACK}`;
  const wrappedLines = wrapText(mctx, messageText, contentWidth - 48);
  const lineHeight = 36;
  const bodyBoxHeight = Math.max(120, wrappedLines.length * lineHeight + 56);

  const headerH = 128;
  const mainRowH = 220;
  const statsRowH = 98;
  const slapBoxH = 110;
  const footerH = 60;
  const height =
    headerH + 36 + mainRowH + 24 + statsRowH + 24 + slapBoxH + 28 + bodyBoxHeight + 36 + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Accent header band
  ctx.fillStyle = accent.bg;
  ctx.fillRect(0, 0, width, headerH);
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, headerH - 3, width, 3);

  ctx.fillStyle = accent.fg;
  ctx.font = `600 16px ${FONT_STACK}`;
  ctx.globalAlpha = 0.8;
  ctx.fillText(
    `${note.isAnonymous ? 'ANONYMOUS NOTE' : 'SEALED NOTE'}  ·  ${formatDateLabel(note.createdAt).toUpperCase()}`,
    pad,
    46
  );
  ctx.globalAlpha = 1;
  ctx.font = `700 44px ${FONT_STACK}`;
  ctx.fillText(note.displayName, pad, 98, width - pad * 2);

  // Pixel avatar + metadata row
  const rowY = headerH + 36;
  const avatarSize = 200;
  drawPixelAvatar(ctx, note.avatarGrid, note.avatarBg, pad, rowY, avatarSize);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, rowY, avatarSize, avatarSize);

  const metaX = pad + avatarSize + 36;
  ctx.fillStyle = '#0A0A0A';
  ctx.font = `600 16px ${FONT_STACK}`;
  ctx.fillText(`FOR ${recipient.toUpperCase()}`, metaX, rowY + 34);

  ctx.font = `700 32px ${FONT_STACK}`;
  ctx.fillText(note.displayName, metaX, rowY + 78, width - metaX - pad);

  ctx.font = `500 20px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(10,10,10,0.75)';
  ctx.fillText(`${note.charCount} characters sealed`, metaX, rowY + 116);
  ctx.fillText(
    options.isUnlocked && options.body ? 'Status: Unlocked' : 'Status: Sealed until 01 Jan 2027',
    metaX,
    rowY + 150
  );

  // Relationship + IQ Scale 2-column row
  const statsY = rowY + mainRowH + 24;
  const halfGap = 20;
  const halfW = (contentWidth - halfGap) / 2;

  // Relationship card
  ctx.fillStyle = relMeta.color;
  ctx.fillRect(pad, statsY, halfW, statsRowH);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, statsY, halfW, statsRowH);

  ctx.fillStyle = '#0A0A0A';
  ctx.font = `700 14px ${FONT_STACK}`;
  ctx.fillText(`RELATIONSHIP TO ${recipient.toUpperCase()}`, pad + 20, statsY + 32);
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillText(relMeta.label, pad + 20, statsY + 70, halfW - 40);

  // IQ Scale card
  const iqX = pad + halfW + halfGap;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(iqX, statsY, halfW, statsRowH);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 3;
  ctx.strokeRect(iqX, statsY, halfW, statsRowH);

  ctx.fillStyle = '#0A0A0A';
  if (options.isUnlocked) {
    ctx.font = `700 14px ${FONT_STACK}`;
    ctx.fillText(`IQ ESTIMATE FOR ${recipient.toUpperCase()}`, iqX + 20, statsY + 32);
    ctx.textAlign = 'right';
    ctx.fillText(iqMeta.label.toUpperCase(), iqX + halfW - 20, statsY + 32);
    ctx.textAlign = 'left';
  }

  const iqGap = 8;
  const iqBarW = (halfW - 40 - iqGap * 3) / 4;
  IQ_LEVELS.forEach((lvl, idx) => {
    const bx = iqX + 20 + idx * (iqBarW + iqGap);
    ctx.fillStyle = options.isUnlocked && lvl.value <= note.iqEstimate ? iqMeta.color : '#FFFFFF';
    ctx.fillRect(bx, statsY + 48, iqBarW, 28);
    ctx.strokeStyle = '#0A0A0A';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, statsY + 48, iqBarW, 28);
  });

  // Slap-o-meter box
  const slapY = statsY + statsRowH + 24;
  ctx.fillStyle = '#F3ACF0';
  ctx.fillRect(pad, slapY, contentWidth, slapBoxH);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, slapY, contentWidth, slapBoxH);

  if (options.isUnlocked) {
    ctx.fillStyle = '#0A0A0A';
    ctx.font = `700 14px ${FONT_STACK}`;
    ctx.fillText(`SLAPS FOR ${recipient.toUpperCase()}`, pad + 24, slapY + 34);

    const slapSummary =
      note.slapCount === 0
        ? '0 slaps · Peaceful note'
        : `${note.slapCount} ${note.slapCount === 1 ? 'slap' : 'slaps'} · ${slapMeta.label} (${note.slapIntensity}/10)`;
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillText(slapSummary, pad + 24, slapY + 72);
  }

  const barCount = 10;
  const barW = 20;
  const barGap = 6;
  const barH = 38;
  const barStartX = width - pad - 24 - (barCount * barW + (barCount - 1) * barGap);
  const barY = slapY + 38;
  const activeBars = note.slapCount === 0 ? 0 : note.slapIntensity;
  for (let i = 0; i < barCount; i++) {
    ctx.fillStyle = options.isUnlocked && i < activeBars ? slapMeta.color : '#FFFFFF';
    ctx.fillRect(barStartX + i * (barW + barGap), barY, barW, barH);
    ctx.strokeStyle = '#0A0A0A';
    ctx.lineWidth = 2;
    ctx.strokeRect(barStartX + i * (barW + barGap), barY, barW, barH);
  }

  // Message box
  const bodyY = slapY + slapBoxH + 28;
  ctx.fillStyle = options.isUnlocked && options.body ? '#FFFFFF' : '#0A0A0A';
  ctx.fillRect(pad, bodyY, contentWidth, bodyBoxHeight);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, bodyY, contentWidth, bodyBoxHeight);

  ctx.fillStyle = options.isUnlocked && options.body ? '#0A0A0A' : '#F3ACF0';
  ctx.font = `400 24px ${FONT_STACK}`;
  wrappedLines.forEach((line, idx) => {
    ctx.fillText(line, pad + 24, bodyY + 46 + idx * lineHeight);
  });

  // Footer strip
  const footY = height - footerH;
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, footY, width, footerH);
  ctx.fillStyle = '#F3ACF0';
  ctx.font = `600 15px ${FONT_STACK}`;
  ctx.fillText('SEALED NOTES  ·  READER EXPORT', pad, footY + 36);
  ctx.textAlign = 'right';
  ctx.fillText('01 JANUARY 2027', width - pad, footY + 36);
  ctx.textAlign = 'left';

  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, width - 6, height - 6);

  triggerDownload(canvas, `sealed-note-${sanitizeFilename(note.displayName)}.png`);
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
