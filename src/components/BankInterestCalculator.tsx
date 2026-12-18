import React, { useEffect, useState } from 'react';
import { Landmark, RotateCcw, Sigma, TrendingUp } from 'lucide-react';
import { BalanceBar } from './BalanceBar';
import { formatINR } from '../utils/formatters';

type BankMode = 'savings' | 'rd';

interface BankInterestCalculatorProps {
  presetRate?: { rate: number; nonce: number } | null;
}

export const BankInterestCalculator: React.FC<BankInterestCalculatorProps> = ({
  presetRate,
}) => {
  const [bankMode, setBankMode] = useState<BankMode>('savings');
  const [amount, setAmount] = useState<number>(50000);
  const [annualRate, setAnnualRate] = useState<number>(3.5);

  useEffect(() => {
    if (presetRate) {
      setAnnualRate(presetRate.rate);
    }
  }, [presetRate]);
  const [months, setMonths] = useState<number>(12);
  const [pulseKey, setPulseKey] = useState<number>(0);

  const safeAmount = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const safeRate = Math.max(0, Number.isFinite(annualRate) ? annualRate : 0);
  const safeMonths = Math.max(1, Math.round(Number.isFinite(months) ? months : 1));
  const r = safeRate / 100;

  let totalDeposited = safeAmount;
  let totalBalance = safeAmount;
  let interestEarned = 0;

  if (bankMode === 'savings') {
    const years = safeMonths / 12;
    totalBalance = safeAmount * Math.pow(1 + r / 4, 4 * years);
    interestEarned = Math.max(0, totalBalance - safeAmount);
  } else {
    totalDeposited = safeAmount * safeMonths;
    const quarterlyRate = r / 4;
    let maturity = 0;
    for (let m = 0; m < safeMonths; m++) {
      const remainingQuarters = (safeMonths - m) / 3;
      maturity += safeAmount * Math.pow(1 + quarterlyRate, remainingQuarters);
    }
    totalBalance = maturity;
    interestEarned = Math.max(0, totalBalance - totalDeposited);
  }

  const principalPct = totalBalance > 0 ? (totalDeposited / totalBalance) * 100 : 100;
  const interestPct = 100 - principalPct;

  const handleModeSwitch = (mode: BankMode) => {
    if (mode === bankMode) return;
    setBankMode(mode);
    if (mode === 'savings') {
      setAmount(50000);
      setAnnualRate(3.5);
    } else {
      setAmount(5000);
      setAnnualRate(6.8);
    }
  };

  const handleReset = () => {
    setBankMode('savings');
    setAmount(50000);
    setAnnualRate(3.5);
    setMonths(12);
    setPulseKey((k) => k + 1);
  };

  const sliderMax = bankMode === 'savings' ? 1000000 : 100000;

  return (
    <section aria-labelledby="bank-heading">
      <div className="mb-6">
        <h1
          id="bank-heading"
          className="font-display text-[32px] leading-[40px] font-semibold text-primary mb-1 text-balance"
        >
          Bank Interest
        </h1>
        <p className="text-base text-on-surface-variant text-pretty">
          Calculate Savings Account quarterly interest or Recurring Deposit (RD) returns.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Inputs */}
        <div className="md:col-span-4 flex flex-col gap-6">
          {/* Account Mode Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <span className="block text-sm font-semibold tracking-[0.01em] text-on-surface mb-3">
              Account Type
            </span>
            <div className="grid grid-cols-2 gap-2 bg-surface-container p-1 rounded-lg">
              <button
                type="button"
                onClick={() => handleModeSwitch('savings')}
                className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
                  bankMode === 'savings'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                Savings
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('rd')}
                className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
                  bankMode === 'rd'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                RD Account
              </button>
            </div>
          </div>

          {/* Amount Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="bank-amount"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                {bankMode === 'savings' ? 'Average Balance' : 'Monthly Deposit'}
              </label>
              <span className="text-xs font-medium text-secondary tabular-nums">
                {formatINR(safeAmount)}
                {bankMode === 'rd' ? '/mo' : ''}
              </span>
            </div>
            <div className="relative flex items-center mb-4">
              <span className="absolute left-4 font-display text-2xl font-semibold text-on-surface-variant select-none">
                ₹
              </span>
              <input
                id="bank-amount"
                type="number"
                min={500}
                step={500}
                value={amount}
                onChange={(e) => setAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full pl-10 pr-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none"
              />
            </div>
            <input
              aria-label="Account amount slider"
              type="range"
              min={1000}
              max={sliderMax}
              step={1000}
              value={Math.min(sliderMax, Math.max(1000, safeAmount))}
              onChange={(e) => setAmount(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
            />
          </div>

          {/* Rate Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="bank-rate-input"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Bank Interest Rate (p.a.)
              </label>
              <span className="text-sm font-semibold text-secondary tabular-nums">
                {safeRate.toFixed(2)}%
              </span>
            </div>
            <div className="relative flex items-center mb-4">
              <input
                id="bank-rate-input"
                type="number"
                min={0.5}
                max={15}
                step={0.1}
                value={annualRate}
                onChange={(e) =>
                  setAnnualRate(Math.max(0, Math.min(15, parseFloat(e.target.value) || 0)))
                }
                className="w-full pr-8 pl-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none text-right"
              />
              <span className="absolute right-4 text-lg text-on-surface-variant select-none">%</span>
            </div>
            <input
              aria-label="Bank interest rate slider"
              type="range"
              min={1}
              max={10}
              step={0.1}
              value={Math.min(10, Math.max(1, safeRate))}
              onChange={(e) => setAnnualRate(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
            />
          </div>

          {/* Duration Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="bank-months"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Duration (Months)
              </label>
              <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                {safeMonths} {safeMonths === 1 ? 'Month' : 'Months'}
              </span>
            </div>
            <input
              id="bank-months"
              type="number"
              min={1}
              max={120}
              step={1}
              value={months}
              onChange={(e) => setMonths(Math.max(1, Math.min(120, parseInt(e.target.value, 10) || 1)))}
              className="w-full px-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none"
            />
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
              aria-label="Reset Bank Interest calculator"
              className="px-5 border border-primary text-primary text-sm font-semibold py-3 rounded-lg hover:bg-surface-container transition-colors active:scale-[0.98] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Right Column: Results */}
        <div className="md:col-span-8 flex flex-col gap-6">
          {/* Main Result Card */}
          <div
            key={pulseKey}
            className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border-t-4 border-t-secondary border-x border-b border-surface-variant p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden"
          >
            <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none">
              <Landmark className="w-48 h-48 text-primary" />
            </div>

            <div className="w-full md:w-1/2 flex flex-col gap-2 relative z-10">
              <span className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider">
                {bankMode === 'savings' ? 'Closing Balance' : 'RD Maturity Value'}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-[32px] leading-[40px] md:text-[48px] md:leading-[56px] font-bold tracking-[-0.02em] text-primary tabular-nums">
                  {formatINR(totalBalance)}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 bg-secondary-container/30 text-secondary px-2.5 py-1 rounded w-fit mt-1">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium tabular-nums">
                  + {formatINR(interestEarned)} Interest Earned
                </span>
              </div>
            </div>

            <div className="w-full md:w-1/2 grid grid-cols-2 gap-4 border-t md:border-t-0 md:border-l border-outline-variant pt-4 md:pt-0 md:pl-6 relative z-10">
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Total Deposited
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatINR(totalDeposited)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Interest Rate
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {safeRate.toFixed(2)}%
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Payout Cycle
                </span>
                <span className="text-sm font-semibold text-on-surface">
                  {bankMode === 'savings' ? 'Quarterly' : 'At Maturity'}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  {bankMode === 'savings' ? 'Quarterly Credit' : 'Monthly Deposit'}
                </span>
                <span className="text-sm font-semibold text-secondary tabular-nums">
                  {bankMode === 'savings'
                    ? formatINR(safeAmount * (r / 4))
                    : `${formatINR(safeAmount)}/mo`}
                </span>
              </div>
            </div>
          </div>

          {/* Formula & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-6 md:p-8 flex flex-col">
              <div className="flex items-center gap-2 mb-4 text-primary">
                <Sigma className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-semibold tracking-[0.01em]">
                  How banks compute this
                </h3>
              </div>
              <div className="bg-surface rounded-lg p-4 font-mono text-sm text-on-surface-variant mb-4 border border-surface-variant text-center">
                {bankMode === 'savings'
                  ? 'A = P × (1 + r / 4)^(4 × t)'
                  : 'M = Σ P × (1 + r / 4)^(n_q)'}
              </div>
              <p className="text-base text-on-surface-variant text-pretty leading-relaxed">
                {bankMode === 'savings'
                  ? 'Savings accounts accrue interest daily on closing balance and credit it quarterly.'
                  : 'Recurring Deposits compound each monthly installment quarterly until maturity.'}
              </p>
            </div>

            <BalanceBar
              title="Balance Composition"
              primaryLabel="Principal"
              primaryPct={principalPct}
              secondaryLabel="Interest"
              secondaryPct={interestPct}
              note={
                bankMode === 'savings'
                  ? 'Switch to RD Account on the left to model monthly recurring deposits.'
                  : 'Switch to Savings on the left to estimate quarterly savings account interest.'
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
};
