import React from 'react';
import { PieChart } from 'lucide-react';

interface BalanceBarProps {
  title: string;
  primaryLabel: string;
  primaryPct: number;
  secondaryLabel: string;
  secondaryPct: number;
  note: string;
}

export const BalanceBar: React.FC<BalanceBarProps> = ({
  title,
  primaryLabel,
  primaryPct,
  secondaryLabel,
  secondaryPct,
  note,
}) => {
  const clampedPrimary = Math.max(0, Math.min(100, primaryPct));
  const clampedSecondary = Math.max(0, Math.min(100, secondaryPct));

  return (
    <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-6 md:p-8 flex flex-col justify-between gap-4">
      <div className="flex items-center gap-2 text-primary">
        <PieChart className="w-5 h-5 shrink-0" />
        <h3 className="text-sm font-semibold tracking-[0.01em]">{title}</h3>
      </div>

      <div className="flex flex-col gap-3 my-auto">
        <div
          className="w-full h-4 rounded-full bg-surface-container overflow-hidden flex"
          role="img"
          aria-label={`${primaryLabel} ${clampedPrimary.toFixed(1)}%, ${secondaryLabel} ${clampedSecondary.toFixed(1)}%`}
        >
          <div
            className="bg-primary h-full transition-all duration-300"
            style={{ width: `${clampedPrimary.toFixed(1)}%` }}
          />
          <div
            className="bg-secondary h-full transition-all duration-300"
            style={{ width: `${clampedSecondary.toFixed(1)}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-xs font-medium">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-primary inline-block shrink-0" />
            <span className="text-on-surface-variant">
              {primaryLabel} (<span className="tabular-nums">{clampedPrimary.toFixed(1)}%</span>)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-secondary inline-block shrink-0" />
            <span className="text-on-surface-variant">
              {secondaryLabel} (<span className="tabular-nums">{clampedSecondary.toFixed(1)}%</span>)
            </span>
          </div>
        </div>
      </div>

      <p className="text-xs font-medium text-on-surface-variant leading-relaxed text-pretty">
        {note}
      </p>
    </div>
  );
};
