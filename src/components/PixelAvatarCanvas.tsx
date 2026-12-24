import { AVATAR_SIZE, PALETTE_HEX_MAP, sanitizeAvatarBg, sanitizeAvatarGrid } from '../lib/pixelAvatar';

interface PixelAvatarCanvasProps {
  grid: string;
  bg: string;
  className?: string;
  label?: string;
  showBorder?: boolean;
}

export function PixelAvatarCanvas({
  grid,
  bg,
  className = 'w-full aspect-square block',
  label = 'Pixel avatar',
  showBorder = false,
}: PixelAvatarCanvasProps) {
  const safeGrid = sanitizeAvatarGrid(grid);
  const safeBg = sanitizeAvatarBg(bg);

  const rects: { x: number; y: number; fill: string }[] = [];
  for (let i = 0; i < safeGrid.length; i++) {
    const hex = PALETTE_HEX_MAP[safeGrid[i]];
    if (hex) {
      rects.push({
        x: i % AVATAR_SIZE,
        y: Math.floor(i / AVATAR_SIZE),
        fill: hex,
      });
    }
  }

  return (
    <svg
      viewBox={`0 0 ${AVATAR_SIZE} ${AVATAR_SIZE}`}
      className={`${className} ${showBorder ? 'border border-[#0A0A0A]' : ''}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      style={{ backgroundColor: safeBg }}
    >
      <rect x={0} y={0} width={AVATAR_SIZE} height={AVATAR_SIZE} fill={safeBg} />
      {rects.map((r) => (
        <rect
          key={`${r.x}-${r.y}`}
          x={r.x}
          y={r.y}
          width={1}
          height={1}
          fill={r.fill}
        />
      ))}
    </svg>
  );
}
