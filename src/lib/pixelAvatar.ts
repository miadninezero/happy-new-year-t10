export type AccentColor = 'pink' | 'green' | 'lavender' | 'blue' | 'coral' | 'mint';

export interface AccentMeta {
  id: AccentColor;
  label: string;
  bg: string;
  fg: string;
}

export const ACCENT_COLORS: readonly AccentMeta[] = [
  { id: 'pink', label: 'Pink', bg: '#D873B3', fg: '#0A0A0A' },
  { id: 'green', label: 'Green', bg: '#2BA676', fg: '#0A0A0A' },
  { id: 'lavender', label: 'Lavender', bg: '#A98BF7', fg: '#0A0A0A' },
  { id: 'blue', label: 'Blue', bg: '#2370E8', fg: '#FFFFFF' },
  { id: 'coral', label: 'Coral', bg: '#FF5A5A', fg: '#0A0A0A' },
  { id: 'mint', label: 'Mint', bg: '#22C98A', fg: '#0A0A0A' },
] as const;

export const ACCENT_BY_ID: Record<AccentColor, AccentMeta> = {
  pink: ACCENT_COLORS[0],
  green: ACCENT_COLORS[1],
  lavender: ACCENT_COLORS[2],
  blue: ACCENT_COLORS[3],
  coral: ACCENT_COLORS[4],
  mint: ACCENT_COLORS[5],
};

export const AVATAR_SIZE = 10;
export const AVATAR_CELLS = AVATAR_SIZE * AVATAR_SIZE;
export const AVATAR_GRID_REGEX = /^[0-9a-f]{100}$/;

export interface PaletteColor {
  code: string;
  label: string;
  hex: string | null; // null = transparent (shows avatarBg)
}

export const AVATAR_PALETTE: readonly PaletteColor[] = [
  { code: '0', label: 'Eraser', hex: null },
  { code: '1', label: 'Ink', hex: '#0A0A0A' },
  { code: '2', label: 'Paper', hex: '#FFFFFF' },
  { code: '3', label: 'Sodium', hex: '#F3ACF0' },
  { code: '4', label: 'Blue', hex: '#2370E8' },
  { code: '5', label: 'Pink', hex: '#D873B3' },
  { code: '6', label: 'Green', hex: '#2BA676' },
  { code: '7', label: 'Lavender', hex: '#A98BF7' },
  { code: '8', label: 'Coral', hex: '#FF5A5A' },
  { code: '9', label: 'Mint', hex: '#22C98A' },
  { code: 'a', label: 'Butter', hex: '#FFE17D' },
  { code: 'b', label: 'Peach', hex: '#FFC7A2' },
  { code: 'c', label: 'Brown', hex: '#8B5A3C' },
  { code: 'd', label: 'Slate', hex: '#52525B' },
  { code: 'e', label: 'Sky', hex: '#7CC7FF' },
  { code: 'f', label: 'Rose', hex: '#FF8FC4' },
] as const;

export const PALETTE_HEX_MAP: Record<string, string | null> = Object.fromEntries(
  AVATAR_PALETTE.map((c) => [c.code, c.hex])
);

export const AVATAR_BG_OPTIONS = [
  { hex: '#F3ACF0', label: 'Sodium' },
  { hex: '#FFFFFF', label: 'Paper' },
  { hex: '#0A0A0A', label: 'Ink' },
  { hex: '#2370E8', label: 'Blue' },
  { hex: '#D873B3', label: 'Pink' },
  { hex: '#2BA676', label: 'Green' },
  { hex: '#A98BF7', label: 'Lavender' },
  { hex: '#FF5A5A', label: 'Coral' },
  { hex: '#22C98A', label: 'Mint' },
] as const;

export type AvatarBgHex = (typeof AVATAR_BG_OPTIONS)[number]['hex'];

export const ALLOWED_BG_SET = new Set<string>(AVATAR_BG_OPTIONS.map((o) => o.hex));

export type AvatarCategory = 'all' | 'female' | 'male' | 'aesthetic' | 'cute';

export const AVATAR_CATEGORIES: readonly { id: AvatarCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'female', label: 'Female' },
  { id: 'male', label: 'Male' },
  { id: 'aesthetic', label: 'Aesthetic' },
  { id: 'cute', label: 'Cute' },
] as const;

export interface AvatarPreset {
  id: string;
  label: string;
  category: Exclude<AvatarCategory, 'all'>;
  bg: AvatarBgHex;
  grid: string;
}

const rowsToGrid = (rows: string[]): string => {
  const joined = rows.join('');
  return AVATAR_GRID_REGEX.test(joined) ? joined : '0'.repeat(AVATAR_CELLS);
};

export const AVATAR_PRESETS: readonly AvatarPreset[] = [
  // ---- Female (6) ----
  {
    id: 'fem_luna',
    label: 'Luna',
    category: 'female',
    bg: '#F3ACF0',
    grid: rowsToGrid([
      '0011111100',
      '0111111110',
      '011bbbb110',
      '01b1bb1b10',
      '01bfbbfb10',
      '011b22b110',
      '0111bb1110',
      '0055555500',
      '0555225550',
      '0555555550',
    ]),
  },
  {
    id: 'fem_mina',
    label: 'Mina',
    category: 'female',
    bg: '#FFFFFF',
    grid: rowsToGrid([
      '0cc0000cc0',
      '0cc1111cc0',
      '01cccccc10',
      '01cbbbbc10',
      '01b1bb1b10',
      '01bfbbfb10',
      '001bbbb100',
      '0077227700',
      '0777777770',
      '0777777770',
    ]),
  },
  {
    id: 'fem_chloe',
    label: 'Chloe',
    category: 'female',
    bg: '#22C98A',
    grid: rowsToGrid([
      '0011881100',
      '01cccccc10',
      '01cbbbbc10',
      '01b1bb1b10',
      '01bfbbfb10',
      '01cbbbb110',
      '01ccbbcc10',
      '01c2222c10',
      '01c2ff2c10',
      '0002222000',
    ]),
  },
  {
    id: 'fem_sora',
    label: 'Sora',
    category: 'female',
    bg: '#A98BF7',
    grid: rowsToGrid([
      '0055555500',
      '05f5ff5f50',
      '0fbbbbbbf0',
      '0111bb1110',
      '01e1bb1e10',
      '0111bb1110',
      '00fbffbf00',
      '0099229900',
      '0999229990',
      '0999999990',
    ]),
  },
  {
    id: 'fem_aria',
    label: 'Aria',
    category: 'female',
    bg: '#0A0A0A',
    grid: rowsToGrid([
      '00a0aa0a00',
      '00aaaaaa00',
      '01aaaaaa10',
      '01abbbba10',
      '01b1bb1b10',
      '01bfbbfb10',
      '01abbbba10',
      '0a888888a0',
      '0888aa8880',
      '0888888880',
    ]),
  },
  {
    id: 'fem_kira',
    label: 'Kira',
    category: 'female',
    bg: '#D873B3',
    grid: rowsToGrid([
      '0001111000',
      '0011111120',
      '0111111122',
      '011bbbb110',
      '01b1bb1b10',
      '01bfbbfb10',
      '001bbbb100',
      '0044224400',
      '0444ee4440',
      '0444444440',
    ]),
  },

  // ---- Male (6) ----
  {
    id: 'male_leo',
    label: 'Leo',
    category: 'male',
    bg: '#22C98A',
    grid: rowsToGrid([
      '001c1c1100',
      '01cccccc10',
      '01cbbbbc10',
      '01b1bb1b10',
      '01bbbbbb10',
      '001bbbb100',
      '0044444400',
      '0442442440',
      '0442442440',
      '0444444440',
    ]),
  },
  {
    id: 'male_max',
    label: 'Max',
    category: 'male',
    bg: '#FFFFFF',
    grid: rowsToGrid([
      '0088888800',
      '0888828880',
      '8888888880',
      '01cbbbbc10',
      '01b1bb1b10',
      '01bb11bb10',
      '001bbbb100',
      '0011111100',
      '0111221110',
      '0111111110',
    ]),
  },
  {
    id: 'male_kai',
    label: 'Kai',
    category: 'male',
    bg: '#F3ACF0',
    grid: rowsToGrid([
      '0011111100',
      '01111d1110',
      '011bbbb110',
      '0111bb1110',
      '01e1bb1e10',
      '0111bb1110',
      '001bbbb100',
      '0066666600',
      '0662662660',
      '0666666660',
    ]),
  },
  {
    id: 'male_nico',
    label: 'Nico',
    category: 'male',
    bg: '#0A0A0A',
    grid: rowsToGrid([
      '0007777000',
      '0077777700',
      '0333333330',
      '01cbbbbc10',
      '01b1bb1b10',
      '01b2222b10',
      '001bbbb100',
      '00dddddd00',
      '0dd2dd2dd0',
      '0dddddddd0',
    ]),
  },
  {
    id: 'male_zane',
    label: 'Zane',
    category: 'male',
    bg: '#A98BF7',
    grid: rowsToGrid([
      '0a0aa0a0a0',
      '0aaaaaaaa0',
      '01abbbba10',
      '0111111110',
      '0112111210',
      '01b1111b10',
      '001bbbb100',
      '0011881100',
      '0111881110',
      '0111881110',
    ]),
  },
  {
    id: 'male_buddy',
    label: 'Buddy',
    category: 'male',
    bg: '#2370E8',
    grid: rowsToGrid([
      '0011111100',
      '01cccccc10',
      '01cbbbbc10',
      '01b1bb1b10',
      '01bbbbbb10',
      '001b88b100',
      '0001111000',
      '0022222200',
      '0222aa2220',
      '0222222220',
    ]),
  },

  // ---- Aesthetic (6) ----
  {
    id: 'aes_moon',
    label: 'Moon',
    category: 'aesthetic',
    bg: '#0A0A0A',
    grid: rowsToGrid([
      '0000000200',
      '000aaa0000',
      '00aa200000',
      '00aa0000a0',
      '00aa000000',
      '00aa000e00',
      '00aaa00000',
      '000aaa0000',
      '0200000000',
      '0000002000',
    ]),
  },
  {
    id: 'aes_cloud',
    label: 'Cloud',
    category: 'aesthetic',
    bg: '#2370E8',
    grid: rowsToGrid([
      '0000000000',
      '0000220000',
      '0002222000',
      '0022222200',
      '0221221220',
      '022f22f220',
      '0222222220',
      '0022222200',
      '0000000000',
      '00000e00e0',
    ]),
  },
  {
    id: 'aes_sakura',
    label: 'Sakura',
    category: 'aesthetic',
    bg: '#F3ACF0',
    grid: rowsToGrid([
      '0000220000',
      '0002ff2000',
      '0222ff2220',
      '02ff88ff20',
      '0028aa8200',
      '0008aa8000',
      '002f88f200',
      '02ff22ff20',
      '0220000220',
      '0000000000',
    ]),
  },
  {
    id: 'aes_matcha',
    label: 'Matcha',
    category: 'aesthetic',
    bg: '#FFFFFF',
    grid: rowsToGrid([
      '000e00e000',
      '0000e00e00',
      '0000000000',
      '0111111100',
      '0199999110',
      '0122222101',
      '0122922110',
      '0122222100',
      '0011111000',
      '0000000000',
    ]),
  },
  {
    id: 'aes_planet',
    label: 'Saturn',
    category: 'aesthetic',
    bg: '#0A0A0A',
    grid: rowsToGrid([
      '0000000200',
      '0000aa0000',
      '000aaaa00e',
      '0033333300',
      '0eee337eee',
      '0ee37773e0',
      '0007777000',
      '0000770000',
      '0200000000',
      '0000000a00',
    ]),
  },
  {
    id: 'aes_butterfly',
    label: 'Wing',
    category: 'aesthetic',
    bg: '#A98BF7',
    grid: rowsToGrid([
      '0000000000',
      '02f0110f20',
      '0fff11fff0',
      '0f3f11f3f0',
      '00ff11ff00',
      '0055115500',
      '0053113500',
      '0055115500',
      '0000110000',
      '0000000000',
    ]),
  },

  // ---- Cute (6) ----
  {
    id: 'cat',
    label: 'Cat',
    category: 'cute',
    bg: '#A98BF7',
    grid: rowsToGrid([
      '0000000000',
      '0110000110',
      '0151111510',
      '0122222210',
      '0121221210',
      '0122882210',
      '0121221210',
      '0011221100',
      '0001111000',
      '0000000000',
    ]),
  },
  {
    id: 'smile',
    label: 'Smile',
    category: 'cute',
    bg: '#2370E8',
    grid: rowsToGrid([
      '0000000000',
      '0011111100',
      '01aaaaaa10',
      '01a1aa1a10',
      '01aaaaaa10',
      '01a8aa8a10',
      '01aa11aa10',
      '0011111100',
      '0000000000',
      '0000000000',
    ]),
  },
  {
    id: 'ghost',
    label: 'Ghost',
    category: 'cute',
    bg: '#0A0A0A',
    grid: rowsToGrid([
      '0000000000',
      '0002222000',
      '0022222200',
      '0021221200',
      '0022222200',
      '0025225200',
      '0022222200',
      '0022222200',
      '0020220200',
      '0000000000',
    ]),
  },
  {
    id: 'bot',
    label: 'Robot',
    category: 'cute',
    bg: '#22C98A',
    grid: rowsToGrid([
      '0000880000',
      '0000110000',
      '0111111110',
      '0122222210',
      '0124224210',
      '0122222210',
      '0121111210',
      '0111111110',
      '0001001000',
      '0000000000',
    ]),
  },
  {
    id: 'heart',
    label: 'Heart',
    category: 'cute',
    bg: '#F3ACF0',
    grid: rowsToGrid([
      '0000000000',
      '0011001100',
      '0188118810',
      '0182888810',
      '0188888810',
      '0018888100',
      '0001881000',
      '0000110000',
      '0000000000',
      '0000000000',
    ]),
  },
  {
    id: 'duck',
    label: 'Duck',
    category: 'cute',
    bg: '#D873B3',
    grid: rowsToGrid([
      '0000000000',
      '000aaaa000',
      '00aaaaaa00',
      '00a1aaaa00',
      '088aaaaa00',
      '000aa2aa00',
      '00aaaaaa20',
      '000aaaa000',
      '0008008000',
      '0000000000',
    ]),
  },
];

export function sanitizeAvatarGrid(grid: string): string {
  const lower = grid.toLowerCase();
  if (AVATAR_GRID_REGEX.test(lower)) return lower;
  return AVATAR_PRESETS[0].grid;
}

export function sanitizeAvatarBg(bg: string): AvatarBgHex {
  if (ALLOWED_BG_SET.has(bg)) return bg as AvatarBgHex;
  return '#A98BF7';
}

export function createEmptyGrid(): string {
  return '0'.repeat(AVATAR_CELLS);
}

export function setGridPixel(grid: string, index: number, colorCode: string, mirrorX = false): string {
  if (index < 0 || index >= AVATAR_CELLS) return grid;
  const code = /^[0-9a-f]$/.test(colorCode) ? colorCode : '1';
  const chars = grid.split('');
  chars[index] = code;
  if (mirrorX) {
    const row = Math.floor(index / AVATAR_SIZE);
    const col = index % AVATAR_SIZE;
    const mirrorCol = AVATAR_SIZE - 1 - col;
    chars[row * AVATAR_SIZE + mirrorCol] = code;
  }
  return chars.join('');
}

export function generateRandomAvatar(): { grid: string; bg: AvatarBgHex } {
  const bgChoice = AVATAR_BG_OPTIONS[Math.floor(Math.random() * AVATAR_BG_OPTIONS.length)];
  const usableCodes = AVATAR_PALETTE.slice(1)
    .map((p) => p.code)
    .filter((code) => PALETTE_HEX_MAP[code] !== bgChoice.hex);

  const primary = usableCodes[Math.floor(Math.random() * usableCodes.length)];
  const secondary = usableCodes[Math.floor(Math.random() * usableCodes.length)];
  const eyeColor = bgChoice.hex === '#0A0A0A' ? '2' : '1';

  const cells = new Array<string>(AVATAR_CELLS).fill('0');
  for (let r = 1; r <= 8; r++) {
    for (let c = 1; c <= 4; c++) {
      const distFromCenter = Math.abs(r - 4.5) * 0.65 + (4.5 - c);
      if (distFromCenter < 3.4 && Math.random() > 0.25) {
        const chosen = Math.random() > 0.35 ? primary : secondary;
        cells[r * AVATAR_SIZE + c] = chosen;
        cells[r * AVATAR_SIZE + (AVATAR_SIZE - 1 - c)] = chosen;
      }
    }
  }
  cells[3 * AVATAR_SIZE + 3] = eyeColor;
  cells[3 * AVATAR_SIZE + 6] = eyeColor;
  cells[4 * AVATAR_SIZE + 3] = eyeColor;
  cells[4 * AVATAR_SIZE + 6] = eyeColor;

  cells[6 * AVATAR_SIZE + 3] = eyeColor;
  cells[6 * AVATAR_SIZE + 6] = eyeColor;
  cells[7 * AVATAR_SIZE + 4] = eyeColor;
  cells[7 * AVATAR_SIZE + 5] = eyeColor;

  return {
    grid: sanitizeAvatarGrid(cells.join('')),
    bg: bgChoice.hex,
  };
}
