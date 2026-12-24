import { useMemo, useState } from 'react';

const GLYPHS: Record<string, string[]> = {
  J: ['00001', '00001', '00001', '00001', '10001', '10001', '01110'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  '/': ['00001', '00001', '00010', '00100', '01000', '10000', '10000'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ':': ['00', '01', '01', '00', '01', '01', '00'],
};

const HOVER_COLORS = ['#2370E8', '#D873B3', '#2BA676', '#A98BF7', '#FF5A5A', '#22C98A'];

interface PixelWordProps {
  text: string;
  color?: string;
  interactive?: boolean;
  className?: string;
}

export function PixelWord({
  text,
  color = '#0A0A0A',
  interactive = false,
  className = '',
}: PixelWordProps) {
  const [hoveredMap, setHoveredMap] = useState<Record<string, string>>({});

  const layout = useMemo(() => {
    const rects: { key: string; x: number; y: number }[] = [];
    let cursorX = 0;
    const upper = text.toUpperCase();
    for (let i = 0; i < upper.length; i++) {
      const ch = upper[i];
      const glyph = GLYPHS[ch];
      if (!glyph) {
        cursorX += 2;
        continue;
      }
      const w = glyph[0].length;
      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < w; c++) {
          if (glyph[r][c] === '1') {
            rects.push({ key: `${i}-${r}-${c}`, x: cursorX + c, y: r });
          }
        }
      }
      cursorX += w + (i < upper.length - 1 ? 1 : 0);
    }
    return { rects, width: cursorX, height: 7 };
  }, [text]);

  const handleEnter = (key: string) => {
    if (!interactive) return;
    const picked = HOVER_COLORS[Math.floor(Math.random() * HOVER_COLORS.length)];
    setHoveredMap((prev) => ({ ...prev, [key]: picked }));
    window.setTimeout(() => {
      setHoveredMap((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 900);
  };

  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={className}
      shapeRendering="crispEdges"
      role="img"
      aria-label={text}
    >
      {layout.rects.map((rect) => (
        <rect
          key={rect.key}
          x={rect.x}
          y={rect.y}
          width={0.94}
          height={0.94}
          fill={hoveredMap[rect.key] ?? color}
          onMouseEnter={() => handleEnter(rect.key)}
          style={
            interactive
              ? { transition: 'fill 160ms steps(2)', cursor: 'crosshair' }
              : undefined
          }
        />
      ))}
    </svg>
  );
}

interface PixelDigitsProps {
  value: string;
  color: string;
  className?: string;
}

export function PixelDigits({ value, color, className = '' }: PixelDigitsProps) {
  return (
    <PixelWord
      text={value}
      color={color}
      interactive={false}
      className={className}
    />
  );
}
