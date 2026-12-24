import {
  getSlapIntensityMeta,
  MAX_SLAP_COUNT,
  MAX_SLAP_INTENSITY,
  MIN_SLAP_COUNT,
  MIN_SLAP_INTENSITY,
} from '../lib/notes';

interface SlapMeterProps {
  recipientName?: string;
  slapCount: number;
  slapIntensity: number;
  onChangeCount: (count: number) => void;
  onChangeIntensity: (level: number) => void;
}

function getCountCaption(count: number): string {
  if (count === 0) return 'Peaceful (spare them)';
  if (count === 1) return 'One warning slap';
  if (count <= 4) return 'Light reminder';
  if (count <= 9) return 'Seriously owed';
  if (count <= 14) return 'Double-digit trouble';
  return 'Maximum chaos';
}

export function SlapMeter({
  recipientName = 'Miad',
  slapCount,
  slapIntensity,
  onChangeCount,
  onChangeIntensity,
}: SlapMeterProps) {
  const intensityMeta = getSlapIntensityMeta(slapIntensity);
  const powerScore = slapCount * slapIntensity; // 0..200
  const filledBlocks = slapCount === 0 ? 0 : Math.min(10, Math.max(1, Math.ceil((powerScore / 200) * 10)));

  return (
    <div className="border-2 border-[#0A0A0A] bg-[#FFFFFF] p-4 md:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold tracking-tight text-[#0A0A0A]">
            Slap-o-meter
          </h4>
          <p className="text-xs text-[#0A0A0A]/75 mt-0.5">
            Decide how many times and how hard you want to slap {recipientName}.
          </p>
        </div>
        <div
          className="px-2.5 py-1 border border-[#0A0A0A] text-xs font-bold tnum whitespace-nowrap"
          style={{
            backgroundColor: slapCount === 0 ? '#FFFFFF' : intensityMeta.color,
            color: '#0A0A0A',
          }}
        >
          {slapCount === 0 ? '0 slaps' : `${slapCount}× · Lv ${slapIntensity}`}
        </div>
      </div>

      {/* Dual Sliders */}
      <div className="flex flex-col gap-4">
        {/* Slider 1: Slap Count */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0A0A0A]">
            <label htmlFor="slap-count-slider">Slap count</label>
            <span className="tnum">
              {slapCount} {slapCount === 1 ? 'slap' : 'slaps'} · {getCountCaption(slapCount)}
            </span>
          </div>
          <input
            id="slap-count-slider"
            type="range"
            min={MIN_SLAP_COUNT}
            max={MAX_SLAP_COUNT}
            step={1}
            value={slapCount}
            onChange={(e) => onChangeCount(Number(e.target.value))}
            className="slap-slider"
            style={{
              background: `linear-gradient(to right, #0A0A0A ${(slapCount / MAX_SLAP_COUNT) * 100}%, #FFFFFF ${(slapCount / MAX_SLAP_COUNT) * 100}%)`,
            }}
          />
          <div className="flex justify-between text-[11px] font-medium text-[#0A0A0A]/65 tnum">
            <span>0</span>
            <span>5</span>
            <span>10</span>
            <span>15</span>
            <span>20</span>
          </div>
        </div>

        {/* Slider 2: Aggression / Hardness */}
        <div className={`flex flex-col gap-1.5 transition-opacity ${slapCount === 0 ? 'opacity-60' : 'opacity-100'}`}>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0A0A0A]">
            <label htmlFor="slap-intensity-slider">Aggression (how hard)</label>
            <span className="tnum">
              {slapIntensity} / {MAX_SLAP_INTENSITY} · {intensityMeta.label}
            </span>
          </div>
          <input
            id="slap-intensity-slider"
            type="range"
            min={MIN_SLAP_INTENSITY}
            max={MAX_SLAP_INTENSITY}
            step={1}
            value={slapIntensity}
            onChange={(e) => onChangeIntensity(Number(e.target.value))}
            className="slap-slider"
            style={{
              background: `linear-gradient(to right, ${intensityMeta.color} ${((slapIntensity - 1) / (MAX_SLAP_INTENSITY - 1)) * 100}%, #FFFFFF ${((slapIntensity - 1) / (MAX_SLAP_INTENSITY - 1)) * 100}%)`,
            }}
          />
          <div className="flex justify-between text-[11px] font-medium text-[#0A0A0A]/65">
            <span>Gentle</span>
            <span>Cheeky</span>
            <span>Smack</span>
            <span>Hard</span>
            <span>Max</span>
          </div>
        </div>
      </div>

      {/* Visual Power Gauge */}
      <div className="flex flex-col gap-1.5 pt-1 border-t border-[#0A0A0A]/25">
        <div className="flex items-center justify-between text-[11px] font-semibold text-[#0A0A0A]/80">
          <span>Impact meter</span>
          <span className="tnum">{powerScore} / 200</span>
        </div>
        <div className="grid grid-cols-10 gap-1" aria-hidden="true">
          {Array.from({ length: 10 }, (_, idx) => {
            const active = idx < filledBlocks;
            return (
              <div
                key={idx}
                className="h-3.5 border border-[#0A0A0A] transition-colors"
                style={{
                  backgroundColor: active ? intensityMeta.color : '#FFFFFF',
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
