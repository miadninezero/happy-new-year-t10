import { useCallback, useRef, useState } from 'react';
import { ChevronUp, Eraser, FlipHorizontal2, Pencil, Shuffle, Trash2 } from 'lucide-react';
import {
  AVATAR_BG_OPTIONS,
  AVATAR_CATEGORIES,
  AVATAR_PALETTE,
  AVATAR_PRESETS,
  AVATAR_SIZE,
  createEmptyGrid,
  generateRandomAvatar,
  PALETTE_HEX_MAP,
  setGridPixel,
  type AvatarBgHex,
  type AvatarCategory,
} from '../lib/pixelAvatar';
import { PixelAvatarCanvas } from './PixelAvatarCanvas';

interface AvatarEditorProps {
  grid: string;
  bg: AvatarBgHex;
  onChangeGrid: (grid: string) => void;
  onChangeBg: (bg: AvatarBgHex) => void;
  previewName: string;
  previewAccentBg: string;
  previewAccentFg: string;
  slapCount?: number;
  slapIntensity?: number;
}

export function AvatarEditor({
  grid,
  bg,
  onChangeGrid,
  onChangeBg,
  previewName,
  previewAccentBg,
  previewAccentFg,
  slapCount = 0,
  slapIntensity = 3,
}: AvatarEditorProps) {
  const [showCustomEditor, setShowCustomEditor] = useState<boolean>(false);
  const [selectedColor, setSelectedColor] = useState<string>('1');
  const [mirrorX, setMirrorX] = useState<boolean>(true);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [showGridLines, setShowGridLines] = useState<boolean>(true);
  const [presetCategory, setPresetCategory] = useState<AvatarCategory>('all');
  const activeColorRef = useRef(selectedColor);
  activeColorRef.current = selectedColor;

  const visiblePresets =
    presetCategory === 'all'
      ? AVATAR_PRESETS
      : AVATAR_PRESETS.filter((p) => p.category === presetCategory);

  const paintCell = useCallback(
    (index: number, colorOverride?: string) => {
      const code = colorOverride ?? activeColorRef.current;
      onChangeGrid(setGridPixel(grid, index, code, mirrorX));
    },
    [grid, mirrorX, onChangeGrid]
  );

  const handleRandomize = () => {
    const next = generateRandomAvatar();
    onChangeGrid(next.grid);
    onChangeBg(next.bg);
  };

  const handleClear = () => {
    onChangeGrid(createEmptyGrid());
  };

  const isEraser = selectedColor === '0';

  return (
    <div
      className="flex flex-col gap-6"
      onPointerUp={() => setIsDrawing(false)}
      onPointerLeave={() => setIsDrawing(false)}
    >
      {/* Selected Avatar Live Preview */}
      <div className="flex items-center gap-4 pb-5 border-b border-[#0A0A0A]/25">
        <div className="w-20 h-20 shrink-0 border-2 border-[#0A0A0A]">
          <PixelAvatarCanvas
            grid={grid}
            bg={bg}
            label={`Preview avatar for ${previewName}`}
            className="w-full h-full block"
          />
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-tight text-[#0A0A0A]">
            Your pixel avatar
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium">
            <span
              className="px-2 py-0.5 border border-[#0A0A0A] truncate max-w-[180px]"
              style={{ backgroundColor: previewAccentBg, color: previewAccentFg }}
            >
              {previewName}
            </span>
            <span className="text-[#0A0A0A]/70 tnum">
              {slapCount === 0
                ? '0 slaps'
                : `${slapCount}× slap · Lv ${slapIntensity}`}
            </span>
          </div>
        </div>
      </div>

      {/* Ready-Made Presets with Category Filter */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-medium text-[#0A0A0A]/75">
            Ready-made avatars · {visiblePresets.length}
          </div>
          <div className="flex flex-wrap items-center">
            {AVATAR_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="seg-btn"
                aria-pressed={presetCategory === cat.id}
                onClick={() => setPresetCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-[380px] overflow-y-auto p-1 -m-1">
          {visiblePresets.map((preset) => {
            const isSelected = preset.grid === grid && preset.bg === bg;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onChangeGrid(preset.grid);
                  onChangeBg(preset.bg);
                }}
                className="group flex flex-col items-stretch border border-[#0A0A0A] hover:outline hover:outline-2 hover:outline-[#0A0A0A] hover:outline-offset-1"
                style={{
                  outline: isSelected ? '2px solid #2370E8' : undefined,
                  outlineOffset: isSelected ? '1px' : undefined,
                }}
                title={`Use ${preset.label} preset`}
              >
                <PixelAvatarCanvas
                  grid={preset.grid}
                  bg={preset.bg}
                  label={preset.label}
                  className="w-full aspect-square block"
                />
                <span
                  className="text-[11px] font-medium py-0.5 text-center border-t border-[#0A0A0A] truncate"
                  style={{
                    backgroundColor: isSelected ? '#2370E8' : '#FFFFFF',
                    color: isSelected ? '#FFFFFF' : '#0A0A0A',
                  }}
                >
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Pixel Maker Toggle & Collapsible Editor (below ready-made avatars) */}
      <div className="flex flex-col gap-4 pt-4 border-t border-[#0A0A0A]/25">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[#0A0A0A]">
              Want something unique?
            </div>
            <p className="text-xs text-[#0A0A0A]/70">
              Draw your own 10×10 pixel avatar from scratch or tweak a preset.
            </p>
          </div>
          <button
            type="button"
            aria-expanded={showCustomEditor}
            onClick={() => setShowCustomEditor((v) => !v)}
            className={showCustomEditor ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
          >
            {showCustomEditor ? (
              <>
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
                <span>Hide editor</span>
              </>
            ) : (
              <>
                <Pencil className="w-4 h-4" aria-hidden="true" />
                <span>Create custom</span>
              </>
            )}
          </button>
        </div>

        {showCustomEditor && (
          <div className="border-2 border-[#0A0A0A] bg-[#FFFFFF] p-4 md:p-5 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold tracking-tight text-[#0A0A0A]">
                  Custom pixel maker
                </h4>
                <p className="text-xs text-[#0A0A0A]/70">
                  Click or drag on the 10×10 grid to paint your avatar.
                </p>
              </div>

              <div className="flex items-center">
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={mirrorX}
                  onClick={() => setMirrorX((v) => !v)}
                  title="Mirror strokes horizontally"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mirror</span>
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={isEraser}
                  onClick={() => setSelectedColor(isEraser ? '1' : '0')}
                  title="Erase pixels"
                >
                  <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Erase</span>
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  onClick={handleRandomize}
                  title="Generate random pixel avatar"
                >
                  <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Random</span>
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  onClick={handleClear}
                  title="Clear canvas"
                  aria-label="Clear canvas"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="w-full max-w-[340px]">
              <div
                className="grid grid-cols-10 w-full aspect-square border-2 border-[#0A0A0A]"
                style={{ backgroundColor: bg }}
                role="application"
                aria-label="10 by 10 pixel avatar editor"
              >
                {grid.split('').map((code, idx) => {
                  const hex = PALETTE_HEX_MAP[code];
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Row ${Math.floor(idx / AVATAR_SIZE) + 1} column ${(idx % AVATAR_SIZE) + 1}`}
                      className="avatar-grid-cell w-full h-full p-0 m-0 border-0 focus-visible:z-10"
                      style={{
                        backgroundColor: hex ?? 'transparent',
                        boxShadow: showGridLines
                          ? bg === '#0A0A0A'
                            ? 'inset 0 0 0 0.5px rgba(255,255,255,0.16)'
                            : 'inset 0 0 0 0.5px rgba(10,10,10,0.12)'
                          : undefined,
                      }}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        setIsDrawing(true);
                        paintCell(idx);
                      }}
                      onPointerEnter={() => {
                        if (isDrawing) {
                          paintCell(idx);
                        }
                      }}
                    />
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[#0A0A0A]/70">
                <span className="tnum">10 × 10 pixels</span>
                <button
                  type="button"
                  onClick={() => setShowGridLines((v) => !v)}
                  className="underline underline-offset-2 hover:text-[#0A0A0A]"
                >
                  {showGridLines ? 'Hide grid lines' : 'Show grid lines'}
                </button>
              </div>
            </div>

            {/* Paint Palette */}
            <div>
              <div className="text-xs font-medium text-[#0A0A0A]/75 mb-2">
                Pixel color · {AVATAR_PALETTE.find((c) => c.code === selectedColor)?.label ?? 'Ink'}
              </div>
              <div className="grid grid-cols-8 sm:grid-cols-16 gap-1.5">
                {AVATAR_PALETTE.map((swatch) => {
                  const active = selectedColor === swatch.code;
                  const isClear = swatch.hex === null;
                  return (
                    <button
                      key={swatch.code}
                      type="button"
                      aria-label={swatch.label}
                      aria-pressed={active}
                      title={swatch.label}
                      onClick={() => setSelectedColor(swatch.code)}
                      className="w-full aspect-square border border-[#0A0A0A] relative flex items-center justify-center transition-transform"
                      style={{
                        backgroundColor: isClear ? '#FFFFFF' : swatch.hex ?? '#0A0A0A',
                        outline: active ? '2px solid #0A0A0A' : 'none',
                        outlineOffset: active ? '2px' : '0',
                      }}
                    >
                      {isClear && (
                        <span
                          className="block w-full h-[1px] bg-[#FF5A5A] rotate-45"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background Color */}
            <div>
              <div className="text-xs font-medium text-[#0A0A0A]/75 mb-2">
                Background · {AVATAR_BG_OPTIONS.find((o) => o.hex === bg)?.label ?? 'Custom'}
              </div>
              <div className="flex flex-wrap gap-2">
                {AVATAR_BG_OPTIONS.map((opt) => {
                  const active = bg === opt.hex;
                  return (
                    <button
                      key={opt.hex}
                      type="button"
                      aria-label={`Background ${opt.label}`}
                      aria-pressed={active}
                      title={opt.label}
                      onClick={() => onChangeBg(opt.hex)}
                      className="w-8 h-8 border border-[#0A0A0A]"
                      style={{
                        backgroundColor: opt.hex,
                        outline: active ? '2px solid #0A0A0A' : 'none',
                        outlineOffset: active ? '2px' : '0',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
