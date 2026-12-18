import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Landmark,
  RotateCcw,
  Sigma,
  TrendingUp,
} from 'lucide-react';
import { BalanceBar } from './BalanceBar';
import { diffDatesYMD, formatINR } from '../utils/formatters';

type TimeInputMode = 'dates' | 'duration';

const DEFAULT_PRINCIPAL = '';
const DEFAULT_RATE = 8.5;
const DEFAULT_START = '2023-01-01';
const DEFAULT_END = '2024-01-01';

interface SimpleInterestCalculatorProps {
  presetRate?: { rate: number; nonce: number } | null;
}

export const SimpleInterestCalculator: React.FC<SimpleInterestCalculatorProps> = ({
  presetRate,
}) => {
  const [principal, setPrincipal] = useState<string>(DEFAULT_PRINCIPAL);
  const [rate, setRate] = useState<number>(DEFAULT_RATE);

  useEffect(() => {
    if (presetRate) {
      setRate(presetRate.rate);
    }
  }, [presetRate]);
  const [timeMode, setTimeMode] = useState<TimeInputMode>('dates');
  const [startDate, setStartDate] = useState<string>(DEFAULT_START);
  const [endDate, setEndDate] = useState<string>(DEFAULT_END);
  const [manualYears, setManualYears] = useState<number>(1);
  const [manualMonths, setManualMonths] = useState<number>(0);
  const [manualDays, setManualDays] = useState<number>(0);
  const [pulseKey, setPulseKey] = useState<number>(0);

  const duration = useMemo(() => {
    if (timeMode === 'dates') {
      return diffDatesYMD(startDate, endDate);
    }
    const y = Math.max(0, manualYears || 0);
    const m = Math.max(0, manualMonths || 0);
    const d = Math.max(0, manualDays || 0);
    const totalDays = Math.round(y * 365 + m * 30.4375 + d);
    const yearsDecimal = y + m / 12 + d / 365;
    return {
      years: y,
      months: m,
      days: d,
      totalDays,
      yearsDecimal,
      isValid: yearsDecimal > 0 || (y === 0 && m === 0 && d === 0),
    };
  }, [timeMode, startDate, endDate, manualYears, manualMonths, manualDays]);

  const parsedPrincipal = parseFloat(principal);
  const safePrincipal = Math.max(0, Number.isFinite(parsedPrincipal) ? parsedPrincipal : 0);
  const safeRate = Math.max(0, Number.isFinite(rate) ? rate : 0);
  const tYears = duration.isValid ? duration.yearsDecimal : 0;

  const interest = (safePrincipal * safeRate * tYears) / 100;
  const totalAmount = safePrincipal + interest;
  const principalPct = totalAmount > 0 ? (safePrincipal / totalAmount) * 100 : 100;
  const interestPct = 100 - principalPct;

  const timeSummaryLabel = useMemo(() => {
    if (!duration.isValid) return 'Invalid Range';
    const parts: string[] = [];
    if (duration.years > 0) {
      parts.push(`${duration.years} ${duration.years === 1 ? 'Year' : 'Years'}`);
    }
    if (duration.months > 0) {
      parts.push(`${duration.months} ${duration.months === 1 ? 'Month' : 'Months'}`);
    }
    if (duration.days > 0 || parts.length === 0) {
      parts.push(`${duration.days} ${duration.days === 1 ? 'Day' : 'Days'}`);
    }
    return parts.join(', ');
  }, [duration]);

  const handleToggleMode = () => {
    if (timeMode === 'dates') {
      if (duration.isValid) {
        setManualYears(duration.years);
        setManualMonths(duration.months);
        setManualDays(duration.days);
      }
      setTimeMode('duration');
    } else {
      setTimeMode('dates');
    }
  };

  const handleReset = () => {
    setPrincipal(DEFAULT_PRINCIPAL);
    setRate(DEFAULT_RATE);
    setTimeMode('dates');
    setStartDate(DEFAULT_START);
    setEndDate(DEFAULT_END);
    setManualYears(1);
    setManualMonths(0);
    setManualDays(0);
    setPulseKey((k) => k + 1);
  };

  return (
    <section aria-labelledby="simple-heading">
      <div className="mb-8">
        <h1
          id="simple-heading"
          className="font-display text-[32px] leading-[40px] font-semibold text-primary mb-2 text-balance"
        >
          Simple Interest
        </h1>
        <p className="text-base text-on-surface-variant text-pretty">
          Calculate linear returns over time.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Inputs (4 cols on desktop) */}
        <div className="md:col-span-4 space-y-6">
          {/* Principal Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="si-principal"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Principal Amount
              </label>
              <span className="text-xs font-medium text-secondary tabular-nums">
                {formatINR(safePrincipal)}
              </span>
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-display text-2xl font-semibold text-on-surface-variant select-none">
                ₹
              </span>
              <input
                id="si-principal"
                type="number"
                min={0}
                step={1000}
                placeholder=""
                value={principal}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || parseFloat(val) >= 0) {
                    setPrincipal(val);
                  }
                }}
                className="w-full pl-10 pr-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums transition-colors outline-none"
              />
            </div>
          </div>

          {/* Rate Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="si-rate-input"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Rate of Interest (p.a.)
              </label>
              <span className="text-sm font-semibold text-secondary tabular-nums">
                {safeRate.toFixed(1)}%
              </span>
            </div>
            <div className="relative flex items-center mb-4">
              <input
                id="si-rate-input"
                type="number"
                min={0}
                max={100}
                step={0.1}
                placeholder="0"
                value={rate}
                onChange={(e) => setRate(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                className="w-full pr-9 pl-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums transition-colors outline-none text-right"
              />
              <span className="absolute right-4 text-lg text-on-surface-variant select-none">%</span>
            </div>
            <input
              aria-label="Rate of interest slider"
              type="range"
              min={1}
              max={30}
              step={0.1}
              value={Math.min(30, Math.max(1, safeRate))}
              onChange={(e) => setRate(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
            />
          </div>

          {/* Time Period Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-4">
              <span className="block text-sm font-semibold tracking-[0.01em] text-on-surface">
                Time Period
              </span>
              <button
                type="button"
                onClick={handleToggleMode}
                className="text-secondary hover:text-on-secondary-container text-xs font-semibold flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-surface-container transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>{timeMode === 'dates' ? 'Use Duration' : 'Use Dates'}</span>
              </button>
            </div>

            {timeMode === 'dates' ? (
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label
                    htmlFor="si-start-date"
                    className="block text-xs font-medium text-on-surface-variant mb-1"
                  >
                    Start Date
                  </label>
                  <input
                    id="si-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-surface rounded-md border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-sm outline-none tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="si-end-date"
                    className="block text-xs font-medium text-on-surface-variant mb-1"
                  >
                    End Date
                  </label>
                  <input
                    id="si-end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-surface rounded-md border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-sm outline-none tabular-nums"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div>
                  <label
                    htmlFor="si-years"
                    className="block text-xs font-medium text-on-surface-variant mb-1"
                  >
                    Years
                  </label>
                  <input
                    id="si-years"
                    type="number"
                    min={0}
                    max={100}
                    value={manualYears}
                    onChange={(e) => setManualYears(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full px-3 py-2 bg-surface rounded-md border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-sm outline-none tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="si-months"
                    className="block text-xs font-medium text-on-surface-variant mb-1"
                  >
                    Months
                  </label>
                  <input
                    id="si-months"
                    type="number"
                    min={0}
                    max={11}
                    value={manualMonths}
                    onChange={(e) => setManualMonths(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full px-3 py-2 bg-surface rounded-md border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-sm outline-none tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="si-days"
                    className="block text-xs font-medium text-on-surface-variant mb-1"
                  >
                    Days
                  </label>
                  <input
                    id="si-days"
                    type="number"
                    min={0}
                    max={364}
                    value={manualDays}
                    onChange={(e) => setManualDays(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full px-3 py-2 bg-surface rounded-md border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-sm outline-none tabular-nums"
                  />
                </div>
              </div>
            )}

            <div
              className={`p-3 rounded-lg flex flex-col gap-1 text-center ${
                duration.isValid
                  ? 'bg-surface-container text-on-surface'
                  : 'bg-error-container text-on-error-container'
              }`}
            >
              {duration.isValid ? (
                <>
                  <span className="text-sm font-semibold tabular-nums">
                    {duration.years} {duration.years === 1 ? 'Year' : 'Years'} | {duration.months}{' '}
                    {duration.months === 1 ? 'Month' : 'Months'} | {duration.days}{' '}
                    {duration.days === 1 ? 'Day' : 'Days'}
                  </span>
                  <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                    Total: {duration.totalDays.toLocaleString('en-IN')} Days
                  </span>
                </>
              ) : (
                <span className="text-xs font-semibold">
                  End date must be on or after start date
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setPulseKey((k) => k + 1)}
              className="flex-1 bg-primary text-on-primary text-sm font-semibold py-3 px-4 rounded-lg hover:bg-primary-container transition-colors shadow-sm active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Calculate
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset Simple Interest calculator"
              className="px-5 border border-primary text-primary text-sm font-semibold py-3 rounded-lg hover:bg-surface-container transition-colors active:scale-[0.98] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Right Column: Results (8 cols on desktop) */}
        <div className="md:col-span-8 space-y-6">
          {/* Main Result Card */}
          <div
            key={pulseKey}
            className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border-t-4 border-t-secondary border-x border-b border-surface-variant p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden"
          >
            <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none">
              <Landmark className="w-48 h-48 text-primary" />
            </div>

            <div className="w-full md:w-1/2 flex flex-col gap-2 relative z-10">
              <span className="text-sm font-semibold text-on-surface-variant tracking-wider uppercase">
                Total Amount
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-[32px] leading-[40px] md:text-[48px] md:leading-[56px] font-bold tracking-[-0.02em] text-primary tabular-nums">
                  {formatINR(totalAmount)}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 bg-secondary-container/30 text-secondary px-2.5 py-1 rounded w-fit mt-1">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium tabular-nums">
                  + {formatINR(interest)} Interest
                </span>
              </div>
            </div>

            {/* Mini breakdown in main card */}
            <div className="w-full md:w-1/2 grid grid-cols-2 gap-4 border-t md:border-t-0 md:border-l border-outline-variant pt-4 md:pt-0 md:pl-6 relative z-10">
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Principal
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatINR(safePrincipal)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Rate
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {safeRate.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Time
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {timeSummaryLabel}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Interest
                </span>
                <span className="text-sm font-semibold text-secondary tabular-nums">
                  {formatINR(interest)}
                </span>
              </div>
            </div>
          </div>

          {/* Explanation & Visual Breakdown Bento Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-6 md:p-8 flex flex-col">
              <div className="flex items-center gap-2 mb-4 text-primary">
                <Sigma className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-semibold tracking-[0.01em]">
                  How it&apos;s calculated
                </h3>
              </div>
              <div className="bg-surface rounded-lg p-4 font-mono text-sm text-on-surface-variant mb-4 border border-surface-variant text-center">
                SI = (P × R × T) / 100
              </div>
              <div className="flex-grow flex flex-col gap-2.5 text-sm md:text-base text-on-surface">
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">P (Principal)</span>
                  <span className="tabular-nums font-medium">{formatINR(safePrincipal)}</span>
                </div>
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">R (Rate)</span>
                  <span className="tabular-nums font-medium">{safeRate.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">T (Time in Years)</span>
                  <span className="tabular-nums font-medium">
                    {Number.isInteger(tYears) ? tYears : tYears.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold pt-1 text-primary">
                  <span>Interest</span>
                  <span className="tabular-nums text-secondary">{formatINR(interest)}</span>
                </div>
              </div>
            </div>

            <BalanceBar
              title="Visual Breakdown"
              primaryLabel="Principal"
              primaryPct={principalPct}
              secondaryLabel="Interest"
              secondaryPct={interestPct}
              note="Simple interest grows linearly on the original principal without compounding."
            />
          </div>
        </div>
      </div>
    </section>
  );
};
