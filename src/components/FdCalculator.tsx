import React, { useEffect, useState } from 'react';
import { ChevronDown, PiggyBank, RotateCcw, Sigma, TrendingUp } from 'lucide-react';
import { BalanceBar } from './BalanceBar';
import { formatINR } from '../utils/formatters';

const DEFAULT_PRINCIPAL = 200000;
const DEFAULT_RATE = 7.1;
const DEFAULT_TENURE = 3;
const DEFAULT_COMPOUNDING = 4;

const FREQ_LABELS: Record<number, string> = {
  4: '4 (Quarterly)',
  12: '12 (Monthly)',
  2: '2 (Half-Yearly)',
  1: '1 (Yearly)',
};

interface FdCalculatorProps {
  presetRate?: { rate: number; nonce: number } | null;
}

export const FdCalculator: React.FC<FdCalculatorProps> = ({ presetRate }) => {
  const [principal, setPrincipal] = useState<number>(DEFAULT_PRINCIPAL);
  const [baseRate, setBaseRate] = useState<number>(DEFAULT_RATE);

  useEffect(() => {
    if (presetRate) {
      setBaseRate(presetRate.rate);
    }
  }, [presetRate]);
  const [seniorCitizen, setSeniorCitizen] = useState<boolean>(false);
  const [tenureYears, setTenureYears] = useState<number>(DEFAULT_TENURE);
  const [compoundingN, setCompoundingN] = useState<number>(DEFAULT_COMPOUNDING);
  const [pulseKey, setPulseKey] = useState<number>(0);

  const P = Math.max(0, Number.isFinite(principal) ? principal : 0);
  const safeBaseRate = Math.max(0, Number.isFinite(baseRate) ? baseRate : 0);
  const effectiveRate = safeBaseRate + (seniorCitizen ? 0.5 : 0);
  const r = effectiveRate / 100;
  const t = Math.max(0.25, Number.isFinite(tenureYears) ? tenureYears : 1);
  const n = compoundingN || 4;

  const maturity = P * Math.pow(1 + r / n, n * t);
  const interest = Math.max(0, maturity - P);
  const principalPct = maturity > 0 ? (P / maturity) * 100 : 100;
  const interestPct = 100 - principalPct;

  const tenureLabel = `${t} ${t === 1 ? 'Year' : 'Years'}`;

  const handleReset = () => {
    setPrincipal(DEFAULT_PRINCIPAL);
    setBaseRate(DEFAULT_RATE);
    setSeniorCitizen(false);
    setTenureYears(DEFAULT_TENURE);
    setCompoundingN(DEFAULT_COMPOUNDING);
    setPulseKey((k) => k + 1);
  };

  return (
    <section aria-labelledby="fd-heading">
      <div className="mb-6">
        <h1
          id="fd-heading"
          className="font-display text-[32px] leading-[40px] font-semibold text-primary mb-1 text-balance"
        >
          Fixed Deposit (FD)
        </h1>
        <p className="text-base text-on-surface-variant text-pretty">
          Estimate maturity value and quarterly compounded returns.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Inputs */}
        <div className="md:col-span-4 flex flex-col gap-6">
          {/* Deposit Amount Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="fd-principal"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Deposit Amount
              </label>
              <span className="text-xs font-medium text-secondary tabular-nums">
                {formatINR(P)}
              </span>
            </div>
            <div className="relative flex items-center mb-4">
              <span className="absolute left-4 font-display text-2xl font-semibold text-on-surface-variant select-none">
                ₹
              </span>
              <input
                id="fd-principal"
                type="number"
                min={1000}
                step={5000}
                value={principal}
                onChange={(e) => setPrincipal(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full pl-10 pr-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none"
              />
            </div>
            <input
              aria-label="Deposit amount slider"
              type="range"
              min={10000}
              max={2500000}
              step={10000}
              value={Math.min(2500000, Math.max(10000, P))}
              onChange={(e) => setPrincipal(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
            />
          </div>

          {/* Interest Rate & Senior Citizen Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="fd-rate-input"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Interest Rate (p.a.)
              </label>
              <span className="text-sm font-semibold text-secondary tabular-nums">
                {effectiveRate.toFixed(2)}%
              </span>
            </div>
            <div className="relative flex items-center mb-4">
              <input
                id="fd-rate-input"
                type="number"
                min={1}
                max={15}
                step={0.05}
                value={baseRate}
                onChange={(e) =>
                  setBaseRate(Math.max(0, Math.min(15, parseFloat(e.target.value) || 0)))
                }
                className="w-full pr-8 pl-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none text-right"
              />
              <span className="absolute right-4 text-lg text-on-surface-variant select-none">%</span>
            </div>
            <input
              aria-label="Interest rate slider"
              type="range"
              min={3}
              max={12}
              step={0.05}
              value={Math.min(12, Math.max(3, safeBaseRate))}
              onChange={(e) => setBaseRate(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary mb-4"
            />
            <label className="flex items-center justify-between pt-3 border-t border-surface-variant cursor-pointer">
              <span className="text-xs font-medium text-on-surface-variant">
                Senior Citizen (+0.50% p.a.)
              </span>
              <input
                type="checkbox"
                checked={seniorCitizen}
                onChange={(e) => setSeniorCitizen(e.target.checked)}
                className="w-4 h-4 rounded border-outline-variant text-secondary accent-secondary focus:ring-secondary cursor-pointer"
              />
            </label>
          </div>

          {/* Tenure & Compounding Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant flex flex-col gap-4">
            <div>
              <div className="flex justify-between items-center mb-2 gap-2">
                <label
                  htmlFor="fd-tenure-years"
                  className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
                >
                  Tenure (Years)
                </label>
                <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                  {tenureLabel}
                </span>
              </div>
              <input
                id="fd-tenure-years"
                type="number"
                min={0.5}
                max={20}
                step={0.5}
                value={tenureYears}
                onChange={(e) => setTenureYears(Math.max(0.25, parseFloat(e.target.value) || 0.5))}
                className="w-full px-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="fd-compounding"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface mb-2"
              >
                Compounding Frequency
              </label>
              <div className="relative">
                <select
                  id="fd-compounding"
                  value={compoundingN}
                  onChange={(e) => setCompoundingN(parseInt(e.target.value, 10))}
                  className="w-full px-4 py-3 pr-10 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-base outline-none appearance-none cursor-pointer"
                >
                  <option value={4}>Quarterly (Standard Bank FD)</option>
                  <option value={12}>Monthly</option>
                  <option value={2}>Half-Yearly</option>
                  <option value={1}>Yearly</option>
                </select>
                <ChevronDown className="w-4 h-4 text-on-surface-variant absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setPulseKey((k) => k + 1)}
              className="flex-1 bg-primary text-on-primary text-sm font-semibold py-3 px-4 rounded-lg hover:bg-primary-container transition-colors shadow-sm active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Calculate Maturity
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset Fixed Deposit calculator"
              className="px-5 border border-primary text-primary text-sm font-semibold py-3 rounded-lg hover:bg-surface-container transition-colors active:scale-[0.98] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Right Column: Results */}
        <div className="md:col-span-8 flex flex-col gap-6">
          {/* Main Maturity Card */}
          <div
            key={pulseKey}
            className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border-t-4 border-t-secondary border-x border-b border-surface-variant p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden"
          >
            <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none">
              <PiggyBank className="w-48 h-48 text-primary" />
            </div>

            <div className="w-full md:w-1/2 flex flex-col gap-2 relative z-10">
              <span className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider">
                Maturity Value
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-[32px] leading-[40px] md:text-[48px] md:leading-[56px] font-bold tracking-[-0.02em] text-primary tabular-nums">
                  {formatINR(maturity)}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 bg-secondary-container/30 text-secondary px-2.5 py-1 rounded w-fit mt-1">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium tabular-nums">
                  + {formatINR(interest)} Interest
                </span>
              </div>
            </div>

            <div className="w-full md:w-1/2 grid grid-cols-2 gap-4 border-t md:border-t-0 md:border-l border-outline-variant pt-4 md:pt-0 md:pl-6 relative z-10">
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Deposited
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatINR(P)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Effective Rate
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {effectiveRate.toFixed(2)}%
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Tenure
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {tenureLabel}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Total Interest
                </span>
                <span className="text-sm font-semibold text-secondary tabular-nums">
                  {formatINR(interest)}
                </span>
              </div>
            </div>
          </div>

          {/* Formula & Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-6 md:p-8 flex flex-col">
              <div className="flex items-center gap-2 mb-4 text-primary">
                <Sigma className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-semibold tracking-[0.01em]">
                  How it&apos;s calculated
                </h3>
              </div>
              <div className="bg-surface rounded-lg p-4 font-mono text-sm text-on-surface-variant mb-4 border border-surface-variant text-center">
                A = P × (1 + r / n)^(n × t)
              </div>
              <div className="flex-grow flex flex-col gap-2.5 text-sm md:text-base text-on-surface">
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">P (Deposit)</span>
                  <span className="tabular-nums font-medium">{formatINR(P)}</span>
                </div>
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">r (Annual Rate)</span>
                  <span className="tabular-nums font-medium">{effectiveRate.toFixed(2)}%</span>
                </div>
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">n (Compounds / yr)</span>
                  <span className="tabular-nums font-medium">{FREQ_LABELS[n] || n}</span>
                </div>
                <div className="flex justify-between font-semibold pt-1 text-primary">
                  <span>Maturity Value</span>
                  <span className="tabular-nums">{formatINR(maturity)}</span>
                </div>
              </div>
            </div>

            <BalanceBar
              title="Deposit vs Interest"
              primaryLabel="Deposit"
              primaryPct={principalPct}
              secondaryLabel="Interest"
              secondaryPct={interestPct}
              note="Bank FDs compound quarterly by default. Interest above ₹40,000/yr may attract TDS."
            />
          </div>
        </div>
      </div>
    </section>
  );
};
