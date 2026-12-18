import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Download, HardDrive, Lightbulb, TrendingUp } from 'lucide-react';
import type { CompoundingFrequency } from '../types/calculator';
import { diffDatesYMD, formatINR, todayISODate } from '../utils/formatters';
import { downloadPdfReport, type PdfReportData } from '../utils/pdfReport';

const FREQUENCY_MAP: Record<CompoundingFrequency, { label: string; n: number }> = {
  yearly: { label: 'Yearly', n: 1 },
  'half-yearly': { label: 'Half-Yearly', n: 2 },
  quarterly: { label: 'Quarterly', n: 4 },
  monthly: { label: 'Monthly', n: 12 },
  daily: { label: 'Daily', n: 365 },
};

const DEFAULT_PRINCIPAL = 100000;
const DEFAULT_RATE = 8.5;
const DEFAULT_FREQUENCY: CompoundingFrequency = 'yearly';
const DEFAULT_START = '2023-10-01';
const DEFAULT_END = '2028-10-01';

interface CompoundInterestCalculatorProps {
  onSaveToDrive?: (report: PdfReportData) => Promise<boolean>;
  presetRate?: { rate: number; nonce: number } | null;
}

export const CompoundInterestCalculator: React.FC<CompoundInterestCalculatorProps> = ({
  onSaveToDrive,
  presetRate,
}) => {
  const [principal, setPrincipal] = useState<number>(DEFAULT_PRINCIPAL);
  const [rate, setRate] = useState<number>(DEFAULT_RATE);

  useEffect(() => {
    if (presetRate) {
      setRate(presetRate.rate);
    }
  }, [presetRate]);
  const [frequency, setFrequency] = useState<CompoundingFrequency>(DEFAULT_FREQUENCY);
  const [startDate, setStartDate] = useState<string>(DEFAULT_START);
  const [endDate, setEndDate] = useState<string>(DEFAULT_END);
  const [downloadedFeedback, setDownloadedFeedback] = useState<boolean>(false);
  const [savingToDrive, setSavingToDrive] = useState<boolean>(false);
  const [driveSavedFeedback, setDriveSavedFeedback] = useState<boolean>(false);
  const [pulseKey, setPulseKey] = useState<number>(0);

  const duration = useMemo(() => diffDatesYMD(startDate, endDate), [startDate, endDate]);

  const safePrincipal = Math.max(0, Number.isFinite(principal) ? principal : 0);
  const safeRate = Math.max(0, Number.isFinite(rate) ? rate : 0);
  const rDecimal = safeRate / 100;
  const freqInfo = FREQUENCY_MAP[frequency];
  const n = freqInfo.n;
  const t = duration.isValid ? duration.yearsDecimal : 0;

  const totalAmount = safePrincipal * Math.pow(1 + rDecimal / n, n * t);
  const totalInterest = Math.max(0, totalAmount - safePrincipal);

  const handleSetToday = () => {
    const today = todayISODate();
    if (startDate && today < startDate) {
      setStartDate(today);
    } else {
      setEndDate(today);
    }
  };

  const handleReset = () => {
    setPrincipal(DEFAULT_PRINCIPAL);
    setRate(DEFAULT_RATE);
    setFrequency(DEFAULT_FREQUENCY);
    setStartDate(DEFAULT_START);
    setEndDate(DEFAULT_END);
    setPulseKey((k) => k + 1);
  };

  const buildReportData = (): PdfReportData => ({
    title: 'Compound Interest Report',
    subtitle: `${freqInfo.label} Compounding (${startDate} to ${endDate})`,
    lines: [
      { label: 'Principal Amount (P)', value: formatINR(safePrincipal) },
      { label: 'Annual Interest Rate (r)', value: `${safeRate.toFixed(2)}%` },
      { label: 'Compounding Frequency (n)', value: `${n} (${freqInfo.label})` },
      {
        label: 'Duration (t)',
        value: `${duration.years} Y, ${duration.months} M, ${duration.days} D (${t.toFixed(2)} yrs)`,
      },
      { label: 'Total Interest Earned', value: formatINR(totalInterest) },
      { label: 'Maturity Value', value: formatINR(totalAmount) },
    ],
    formula: 'CI = P(1 + r/n)^(nt) - P',
    notes: [
      `Amount = ${Math.round(safePrincipal).toLocaleString('en-IN')} x (1 + ${rDecimal.toFixed(4)}/${n})^(${n} x ${t.toFixed(2)}) = ${formatINR(totalAmount)}`,
      `Interest = ${formatINR(totalAmount)} - ${formatINR(safePrincipal)} = ${formatINR(totalInterest)}`,
    ],
    filename: `FinCalc-Compound-Interest-${todayISODate()}.pdf`,
  });

  const handleDownloadPdf = () => {
    downloadPdfReport(buildReportData());
    setDownloadedFeedback(true);
    setTimeout(() => setDownloadedFeedback(false), 2500);
  };

  const handleSaveToDriveClick = async () => {
    if (!onSaveToDrive) return;
    setSavingToDrive(true);
    setDriveSavedFeedback(false);
    try {
      const saved = await onSaveToDrive(buildReportData());
      if (saved) {
        setDriveSavedFeedback(true);
        setTimeout(() => setDriveSavedFeedback(false), 3000);
      }
    } finally {
      setSavingToDrive(false);
    }
  };

  return (
    <section aria-labelledby="compound-heading">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Inputs (4 Columns on Desktop) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <h1
            id="compound-heading"
            className="font-display text-[32px] leading-[40px] font-semibold text-primary text-balance"
          >
            Compound Interest
          </h1>

          {/* Input Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border border-surface-variant">
            <form
              className="flex flex-col gap-6"
              onSubmit={(e) => {
                e.preventDefault();
                setPulseKey((k) => k + 1);
              }}
            >
              {/* Principal */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="ci-principal"
                  className="text-sm font-semibold tracking-[0.01em] text-on-surface-variant"
                >
                  Principal Amount
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant select-none">
                    ₹
                  </span>
                  <input
                    id="ci-principal"
                    name="principal"
                    type="number"
                    min={0}
                    step={1000}
                    value={principal}
                    onChange={(e) => setPrincipal(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full h-12 pl-10 pr-4 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-shadow text-on-surface tabular-nums"
                  />
                </div>
              </div>

              {/* Rate */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="ci-rate"
                  className="text-sm font-semibold tracking-[0.01em] text-on-surface-variant"
                >
                  Rate of Interest (p.a)
                </label>
                <div className="relative">
                  <input
                    id="ci-rate"
                    name="rate"
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    value={rate}
                    onChange={(e) =>
                      setRate(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))
                    }
                    className="w-full h-12 pl-4 pr-10 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-shadow text-on-surface tabular-nums"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant select-none">
                    %
                  </span>
                </div>
              </div>

              {/* Frequency */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="ci-frequency"
                  className="text-sm font-semibold tracking-[0.01em] text-on-surface-variant"
                >
                  Compounding Frequency
                </label>
                <div className="relative">
                  <select
                    id="ci-frequency"
                    name="frequency"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as CompoundingFrequency)}
                    className="w-full h-12 pl-4 pr-10 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-shadow text-on-surface appearance-none cursor-pointer"
                  >
                    <option value="yearly">Yearly</option>
                    <option value="half-yearly">Half-Yearly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="monthly">Monthly</option>
                    <option value="daily">Daily</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-on-surface-variant absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Time Period Section */}
              <div className="pt-4 border-t border-surface-variant flex flex-col gap-4">
                <h3 className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider">
                  Time Period
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="ci-start-date"
                      className="text-xs font-medium text-on-surface-variant"
                    >
                      Start Date
                    </label>
                    <input
                      id="ci-start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary text-sm outline-none tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="ci-end-date"
                      className="text-xs font-medium text-on-surface-variant"
                    >
                      End Date
                    </label>
                    <input
                      id="ci-end-date"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest focus:border-primary text-sm outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    duration.isValid
                      ? 'bg-surface-container-low'
                      : 'bg-error-container text-on-error-container'
                  }`}
                >
                  <span className="text-sm text-on-surface-variant">Duration</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {duration.isValid
                      ? `${duration.years} Y, ${duration.months} M, ${duration.days} D`
                      : 'Invalid Range'}
                  </span>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleSetToday}
                    className="text-xs font-medium text-primary border border-outline-variant px-3 py-1.5 rounded-md hover:bg-surface-container transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Today
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex-1 bg-surface-container hover:bg-surface-container-highest text-on-surface-variant h-12 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="flex-[2] bg-primary hover:bg-on-primary-fixed-variant text-on-primary h-12 rounded-lg text-sm font-semibold transition-colors shadow-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Calculate
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Results & Viz (8 Columns on Desktop) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Growth Card */}
          <div
            key={pulseKey}
            className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 md:p-8 border-t-4 border-t-secondary border-x border-b border-surface-variant relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <TrendingUp className="w-36 h-36 text-primary" />
            </div>

            <h2 className="font-display text-2xl font-semibold text-on-surface mb-6 relative z-10">
              Maturity Value
            </h2>

            <div className="flex flex-col md:flex-row gap-8 items-start md:items-end relative z-10">
              <div className="flex flex-col">
                <span className="text-xs font-medium text-on-surface-variant mb-1">
                  Total Amount
                </span>
                <span className="font-display text-[32px] leading-[40px] md:text-[48px] md:leading-[56px] font-bold tracking-[-0.02em] text-primary tabular-nums">
                  {formatINR(totalAmount)}
                </span>
              </div>

              <div className="hidden md:block w-px h-16 bg-surface-variant" />

              <div className="grid grid-cols-2 md:grid-cols-1 gap-6 w-full md:w-auto">
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-on-surface-variant mb-1">
                    Total Interest Earned
                  </span>
                  <span className="font-display text-2xl font-semibold text-secondary tabular-nums">
                    {formatINR(totalInterest)}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-on-surface-variant mb-1">
                    Principal Amount
                  </span>
                  <span className="text-lg text-on-surface tabular-nums">
                    {formatINR(safePrincipal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Explanation / Breakdown */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-5 h-5 text-primary shrink-0" />
              <h3 className="text-sm font-semibold tracking-[0.01em] text-primary">
                How is this calculated?
              </h3>
            </div>

            <div className="bg-surface p-6 rounded-lg font-mono text-sm overflow-x-auto text-on-surface-variant mb-6 border border-surface-variant">
              <p className="mb-2">
                <span className="text-on-surface font-semibold">CI = P(1 + r/n)^(nt) - P</span>
              </p>
              <ul className="space-y-1 tabular-nums">
                <li>
                  <span className="font-semibold">P (Principal):</span> {formatINR(safePrincipal)}
                </li>
                <li>
                  <span className="font-semibold">r (Rate):</span> {safeRate}% ({rDecimal.toFixed(4).replace(/0+$/, '').replace(/\.$/, '') || '0'})
                </li>
                <li>
                  <span className="font-semibold">n (Compounding):</span> {n} ({freqInfo.label})
                </li>
                <li>
                  <span className="font-semibold">t (Time):</span>{' '}
                  {Number.isInteger(t) ? `${t} Years` : `${t.toFixed(2)} Years`}
                </li>
              </ul>
              <div className="mt-4 pt-4 border-t border-outline-variant tabular-nums space-y-1">
                <p>
                  Amount = {Math.round(safePrincipal)} × (1 + {rDecimal.toFixed(4).replace(/0+$/, '').replace(/\.$/, '') || '0'}/{n})^({n} ×{' '}
                  {Number.isInteger(t) ? t : t.toFixed(2)})
                </p>
                <p>Amount = {formatINR(totalAmount)}</p>
                <p className="text-secondary font-medium">
                  Interest = {Math.round(totalAmount)} - {Math.round(safePrincipal)} ={' '}
                  {formatINR(totalInterest)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="flex items-center gap-2 text-primary text-sm font-semibold hover:text-on-primary-fixed-variant transition-colors py-2 px-3 -ml-3 rounded-md hover:bg-surface-container whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Download className="w-[18px] h-[18px]" />
                <span>Download PDF Report</span>
              </button>
              {onSaveToDrive && (
                <button
                  type="button"
                  onClick={() => void handleSaveToDriveClick()}
                  disabled={savingToDrive}
                  className="flex items-center gap-2 text-secondary text-sm font-semibold hover:text-on-secondary-container transition-colors py-2 px-3 rounded-md hover:bg-secondary-container/20 whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <HardDrive className="w-[18px] h-[18px]" />
                  <span>{savingToDrive ? 'Saving to Drive...' : 'Save to Google Drive'}</span>
                </button>
              )}
              {downloadedFeedback && (
                <span className="text-xs font-semibold text-secondary" role="status">
                  PDF downloaded
                </span>
              )}
              {driveSavedFeedback && (
                <span className="text-xs font-semibold text-secondary" role="status">
                  Saved to Google Drive
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
