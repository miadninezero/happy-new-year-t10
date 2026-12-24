import {
  clampIqEstimate,
  getIqMeta,
  IQ_LEVELS,
  MAX_IQ_ESTIMATE,
  MIN_IQ_ESTIMATE,
} from '../lib/notes';

interface IqScaleProps {
  recipientName: string;
  iqEstimate: number;
  onChange: (value: number) => void;
}

export function IqScale({ recipientName, iqEstimate, onChange }: IqScaleProps) {
  const safeVal = clampIqEstimate(iqEstimate);
  const meta = getIqMeta(safeVal);
  const pct = ((safeVal - MIN_IQ_ESTIMATE) / (MAX_IQ_ESTIMATE - MIN_IQ_ESTIMATE)) * 100;

  return (
    <div className="border-2 border-[#0A0A0A] bg-[#FFFFFF] p-4 md:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold tracking-tight text-[#0A0A0A]">
            IQ scale
          </h4>
          <p className="text-xs text-[#0A0A0A]/75 mt-0.5">
            Estimate {recipientName}’s brainpower right now.
          </p>
        </div>
        <div
          className="px-2.5 py-1 border border-[#0A0A0A] text-xs font-bold whitespace-nowrap"
          style={{
            backgroundColor: meta.color,
            color: '#0A0A0A',
          }}
        >
          {meta.label}
        </div>
      </div>

      {/* 4-point slider */}
      <div className="flex flex-col gap-2">
        <label htmlFor="iq-scale-slider" className="sr-only">
          Estimate {recipientName}’s IQ
        </label>
        <input
          id="iq-scale-slider"
          type="range"
          min={MIN_IQ_ESTIMATE}
          max={MAX_IQ_ESTIMATE}
          step={1}
          value={safeVal}
          onChange={(e) => onChange(Number(e.target.value))}
          className="slap-slider"
          style={{
            background: `linear-gradient(to right, ${meta.color} ${pct}%, #F4F4F5 ${pct}%)`,
          }}
        />

        {/* Clickable 4-stop labels */}
        <div className="grid grid-cols-4 gap-1.5">
          {IQ_LEVELS.map((level) => {
            const active = safeVal === level.value;
            return (
              <button
                key={level.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(level.value)}
                className="py-1.5 px-1 border border-[#0A0A0A] text-xs font-semibold text-center transition-colors"
                style={{
                  backgroundColor: active ? level.color : '#FFFFFF',
                  color: '#0A0A0A',
                  outline: active ? '2px solid #0A0A0A' : 'none',
                  outlineOffset: active ? '-2px' : '0',
                }}
              >
                {level.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
