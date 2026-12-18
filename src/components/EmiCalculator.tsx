import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, ChevronDown, ChevronUp, Percent, RotateCcw, Sigma } from 'lucide-react';
import { BalanceBar } from './BalanceBar';
import { formatINR } from '../utils/formatters';

type TenureUnit = 'years' | 'months';

const DEFAULT_LOAN = 1000000;
const DEFAULT_RATE = 8.75;
const DEFAULT_TENURE = 10;

interface YearlyRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  closingBalance: number;
}

interface EmiCalculatorProps {
  presetRate?: { rate: number; nonce: number } | null;
}

export const EmiCalculator: React.FC<EmiCalculatorProps> = ({ presetRate }) => {
  const [loanAmount, setLoanAmount] = useState<number>(DEFAULT_LOAN);
  const [annualRate, setAnnualRate] = useState<number>(DEFAULT_RATE);

  useEffect(() => {
    if (presetRate) {
      setAnnualRate(presetRate.rate);
    }
  }, [presetRate]);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>('years');
  const [tenureValue, setTenureValue] = useState<number>(DEFAULT_TENURE);
  const [showSchedule, setShowSchedule] = useState<boolean>(false);
  const [pulseKey, setPulseKey] = useState<number>(0);

  const P = Math.max(0, Number.isFinite(loanAmount) ? loanAmount : 0);
  const rate = Math.max(0, Number.isFinite(annualRate) ? annualRate : 0);
  const rawTenure = Math.max(1, Math.round(Number.isFinite(tenureValue) ? tenureValue : 1));
  const n = tenureUnit === 'years' ? rawTenure * 12 : rawTenure;
  const r = rate / 12 / 100;

  let emi = 0;
  if (r === 0) {
    emi = P / n;
  } else {
    const factor = Math.pow(1 + r, n);
    emi = (P * r * factor) / (factor - 1);
  }

  const totalPayable = emi * n;
  const totalInterest = Math.max(0, totalPayable - P);
  const interestPct = totalPayable > 0 ? (totalInterest / totalPayable) * 100 : 0;
  const principalPct = 100 - interestPct;

  const schedule = useMemo<YearlyRow[]>(() => {
    if (!showSchedule || P <= 0 || n <= 0) return [];
    const rows: YearlyRow[] = [];
    let balance = P;
    let yearPrincipal = 0;
    let yearInterest = 0;

    for (let m = 1; m <= n; m++) {
      const mInterest = balance * r;
      const mPrincipal = Math.min(balance, Math.max(0, emi - mInterest));
      balance = Math.max(0, balance - mPrincipal);
      yearPrincipal += mPrincipal;
      yearInterest += mInterest;

      if (m % 12 === 0 || m === n) {
        rows.push({
          year: Math.ceil(m / 12),
          principalPaid: yearPrincipal,
          interestPaid: yearInterest,
          totalPaid: yearPrincipal + yearInterest,
          closingBalance: balance,
        });
        yearPrincipal = 0;
        yearInterest = 0;
      }
    }
    return rows;
  }, [showSchedule, P, n, r, emi]);

  const handleUnitChange = (unit: TenureUnit) => {
    if (unit === tenureUnit) return;
    if (unit === 'years') {
      const yrs = Math.max(1, Math.round(rawTenure / 12));
      setTenureValue(yrs);
      setTenureUnit('years');
    } else {
      const mos = Math.max(1, rawTenure * 12);
      setTenureValue(mos);
      setTenureUnit('months');
    }
  };

  const handleReset = () => {
    setLoanAmount(DEFAULT_LOAN);
    setAnnualRate(DEFAULT_RATE);
    setTenureUnit('years');
    setTenureValue(DEFAULT_TENURE);
    setPulseKey((k) => k + 1);
  };

  return (
    <section aria-labelledby="emi-heading">
      <div className="mb-6">
        <h1
          id="emi-heading"
          className="font-display text-[32px] leading-[40px] font-semibold text-primary mb-1 text-balance"
        >
          Loan EMI Calculator
        </h1>
        <p className="text-base text-on-surface-variant text-pretty">
          Plan monthly loan repayments and total interest cost.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Inputs */}
        <div className="md:col-span-4 flex flex-col gap-6">
          {/* Loan Amount Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="emi-loan-amount"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Loan Amount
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
                id="emi-loan-amount"
                type="number"
                min={10000}
                step={10000}
                value={loanAmount}
                onChange={(e) => setLoanAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full pl-10 pr-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none"
              />
            </div>
            <input
              aria-label="Loan amount slider"
              type="range"
              min={50000}
              max={10000000}
              step={50000}
              value={Math.min(10000000, Math.max(50000, P))}
              onChange={(e) => setLoanAmount(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
            />
          </div>

          {/* Interest Rate Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="emi-rate-input"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Interest Rate (p.a.)
              </label>
              <span className="text-sm font-semibold text-secondary tabular-nums">
                {rate.toFixed(2).replace(/\.00$/, '')}%
              </span>
            </div>
            <div className="relative flex items-center mb-4">
              <input
                id="emi-rate-input"
                type="number"
                min={1}
                max={30}
                step={0.05}
                value={annualRate}
                onChange={(e) =>
                  setAnnualRate(Math.max(0, Math.min(30, parseFloat(e.target.value) || 0)))
                }
                className="w-full pr-8 pl-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none text-right"
              />
              <span className="absolute right-4 text-lg text-on-surface-variant select-none">%</span>
            </div>
            <input
              aria-label="Interest rate slider"
              type="range"
              min={4}
              max={24}
              step={0.05}
              value={Math.min(24, Math.max(4, rate))}
              onChange={(e) => setAnnualRate(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
            />
          </div>

          {/* Tenure Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <div className="flex justify-between items-center mb-3 gap-2">
              <label
                htmlFor="emi-tenure-input"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                Loan Tenure
              </label>
              <div className="inline-flex rounded-lg bg-surface-container p-1 gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleUnitChange('years')}
                  className={`px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap ${
                    tenureUnit === 'years'
                      ? 'bg-surface-container-lowest text-primary font-bold shadow-sm'
                      : 'text-on-surface-variant font-medium hover:text-primary'
                  }`}
                >
                  Years
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitChange('months')}
                  className={`px-3 py-1 rounded-md text-xs transition-colors whitespace-nowrap ${
                    tenureUnit === 'months'
                      ? 'bg-surface-container-lowest text-primary font-bold shadow-sm'
                      : 'text-on-surface-variant font-medium hover:text-primary'
                  }`}
                >
                  Months
                </button>
              </div>
            </div>
            <div className="relative flex items-center mb-4">
              <input
                id="emi-tenure-input"
                type="number"
                min={1}
                max={tenureUnit === 'years' ? 40 : 480}
                value={tenureValue}
                onChange={(e) => setTenureValue(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full pr-20 pl-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none"
              />
              <span className="absolute right-4 text-sm font-medium text-on-surface-variant select-none">
                {tenureUnit === 'years' ? 'Years' : 'Months'}
              </span>
            </div>
            <input
              aria-label="Loan tenure slider"
              type="range"
              min={1}
              max={tenureUnit === 'years' ? 30 : 360}
              step={1}
              value={Math.min(tenureUnit === 'years' ? 30 : 360, Math.max(1, rawTenure))}
              onChange={(e) => setTenureValue(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setPulseKey((k) => k + 1)}
              className="flex-1 bg-primary text-on-primary text-sm font-semibold py-3 px-4 rounded-lg hover:bg-primary-container transition-colors shadow-sm active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Calculate EMI
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset EMI calculator"
              className="px-5 border border-primary text-primary text-sm font-semibold py-3 rounded-lg hover:bg-surface-container transition-colors active:scale-[0.98] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Right Column: Results */}
        <div className="md:col-span-8 flex flex-col gap-6">
          {/* Main EMI Card */}
          <div
            key={pulseKey}
            className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border-t-4 border-t-secondary border-x border-b border-surface-variant p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden"
          >
            <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none">
              <Banknote className="w-48 h-48 text-primary" />
            </div>

            <div className="w-full md:w-1/2 flex flex-col gap-2 relative z-10">
              <span className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider">
                Monthly EMI
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-[32px] leading-[40px] md:text-[48px] md:leading-[56px] font-bold tracking-[-0.02em] text-primary tabular-nums">
                  {formatINR(emi)}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 bg-secondary-container/30 text-secondary px-2.5 py-1 rounded w-fit mt-1">
                <Percent className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium tabular-nums">
                  {interestPct.toFixed(1)}% total interest
                </span>
              </div>
            </div>

            <div className="w-full md:w-1/2 grid grid-cols-2 gap-4 border-t md:border-t-0 md:border-l border-outline-variant pt-4 md:pt-0 md:pl-6 relative z-10">
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Principal
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatINR(P)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Total Interest
                </span>
                <span className="text-sm font-semibold text-secondary tabular-nums">
                  {formatINR(totalInterest)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Total Payable
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatINR(totalPayable)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Tenure
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {n} Months
                </span>
              </div>
            </div>
          </div>

          {/* Formula & Visual Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-6 md:p-8 flex flex-col">
              <div className="flex items-center gap-2 mb-4 text-primary">
                <Sigma className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-semibold tracking-[0.01em]">
                  How it&apos;s calculated
                </h3>
              </div>
              <div className="bg-surface rounded-lg p-4 font-mono text-sm text-on-surface-variant mb-4 border border-surface-variant text-center">
                EMI = [P × r × (1+r)ⁿ] / [(1+r)ⁿ - 1]
              </div>
              <div className="flex-grow flex flex-col gap-2.5 text-sm md:text-base text-on-surface">
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">P (Loan Principal)</span>
                  <span className="tabular-nums font-medium">{formatINR(P)}</span>
                </div>
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">r (Monthly Rate)</span>
                  <span className="tabular-nums font-medium">{(r * 100).toFixed(3)}%</span>
                </div>
                <div className="flex justify-between border-b border-surface-variant pb-2">
                  <span className="text-on-surface-variant">n (Installments)</span>
                  <span className="tabular-nums font-medium">{n}</span>
                </div>
                <div className="flex justify-between font-semibold pt-1 text-primary">
                  <span>Monthly EMI</span>
                  <span className="tabular-nums">{formatINR(emi)}</span>
                </div>
              </div>
            </div>

            <BalanceBar
              title="Principal vs Interest Split"
              primaryLabel="Principal"
              primaryPct={principalPct}
              secondaryLabel="Interest"
              secondaryPct={interestPct}
              note="Reducing tenure or making part-prepayments lowers total interest outgo."
            />
          </div>

          {/* Collapsible Yearly Amortization Schedule */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSchedule((prev) => !prev)}
              className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-surface-container-low transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div>
                <span className="block text-sm font-semibold text-primary">
                  Yearly Amortization Schedule
                </span>
                <span className="text-xs text-on-surface-variant">
                  Year-by-year principal repayment and interest breakdown
                </span>
              </div>
              {showSchedule ? (
                <ChevronUp className="w-5 h-5 text-primary shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-primary shrink-0" />
              )}
            </button>

            {showSchedule && (
              <div className="border-t border-surface-variant overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-surface text-xs font-semibold text-on-surface-variant uppercase">
                    <tr>
                      <th className="py-3 px-6">Year</th>
                      <th className="py-3 px-4 text-right">Principal Paid</th>
                      <th className="py-3 px-4 text-right">Interest Paid</th>
                      <th className="py-3 px-4 text-right">Total Payment</th>
                      <th className="py-3 px-6 text-right">Closing Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-variant tabular-nums">
                    {schedule.map((row) => (
                      <tr key={row.year} className="hover:bg-surface-container-low/60">
                        <td className="py-2.5 px-6 font-medium text-on-surface">
                          Year {row.year}
                        </td>
                        <td className="py-2.5 px-4 text-right text-on-surface">
                          {formatINR(row.principalPaid)}
                        </td>
                        <td className="py-2.5 px-4 text-right text-secondary">
                          {formatINR(row.interestPaid)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-medium text-on-surface">
                          {formatINR(row.totalPaid)}
                        </td>
                        <td className="py-2.5 px-6 text-right text-on-surface-variant">
                          {formatINR(row.closingBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
