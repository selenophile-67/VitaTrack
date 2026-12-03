import React from 'react';
import { motion } from 'motion/react';

interface CircularProgressProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  label?: string;
  sublabel?: string;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  value,
  max,
  size = 112,
  strokeWidth = 9,
  colorClass = 'stroke-emerald-500',
  label,
  sublabel,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const offset = circumference * (1 - pct);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className={colorClass}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1">
        {label && (
          <span className="text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100 leading-tight">
            {label}
          </span>
        )}
        {sublabel && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

interface WaterBottleVisualProps {
  currentMl: number;
  targetMl: number;
}

export const WaterBottleVisual: React.FC<WaterBottleVisualProps> = ({
  currentMl,
  targetMl,
}) => {
  const pct = targetMl > 0 ? Math.min(100, Math.round((currentMl / targetMl) * 100)) : 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-28 h-56 flex flex-col items-center">
        {/* Bottle Cap */}
        <div className="w-10 h-4 rounded-t-md bg-slate-300 dark:bg-slate-700 border border-slate-300 dark:border-slate-600" />
        {/* Bottle Neck */}
        <div className="w-12 h-3 bg-slate-200/80 dark:bg-slate-800 border-x border-slate-300 dark:border-slate-700" />
        {/* Bottle Body */}
        <div className="relative w-24 flex-1 rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/70 overflow-hidden">
          <motion.div
            initial={{ height: '0%' }}
            animate={{ height: `${pct}%` }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-sky-600 via-sky-500 to-cyan-400/90"
          />
          {/* Measurement ticks */}
          <div className="absolute inset-y-3 right-2 flex flex-col justify-between pointer-events-none">
            {[75, 50, 25].map((mark) => (
              <div key={mark} className="flex items-center gap-1">
                <span className="text-[9px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {mark}%
                </span>
                <span className="w-2 h-px bg-slate-400/60" />
              </div>
            ))}
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-mono font-semibold tabular-nums px-2 py-0.5 rounded bg-white/85 dark:bg-slate-950/80 text-slate-900 dark:text-slate-100">
              {pct}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
