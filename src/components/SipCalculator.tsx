import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  HardDrive,
  RotateCcw,
  Sigma,
  TrendingUp,
} from 'lucide-react';
import { BalanceBar } from './BalanceBar';
import { formatINR, todayISODate } from '../utils/formatters';
import { downloadPdfReport, type PdfReportData } from '../utils/pdfReport';

type SipMode = 'sip' | 'lumpsum' | 'goal';

interface YearlyWealthRow {
  year: number;
  monthlySipThisYear: number;
  annualInvested: number;
  cumulativeInvested: number;
  yearEndValue: number;
  wealthGain: number;
  realValue: number;
}

interface SipCalculatorProps {
  onSaveToDrive?: (report: PdfReportData) => Promise<boolean>;
  presetRate?: { rate: number; nonce: number } | null;
}

const DEFAULT_MONTHLY_SIP = 10000;
const DEFAULT_LUMPSUM = 500000;
const DEFAULT_GOAL = 5000000;
const DEFAULT_RATE = 12;
const DEFAULT_YEARS = 10;
const DEFAULT_STEP_UP = 10;
const DEFAULT_INFLATION = 6;

function formatCompactINR(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '₹0';
  if (val >= 10000000) {
    return `₹${(val / 10000000).toFixed(val >= 100000000 ? 1 : 2)}Cr`;
  }
  if (val >= 100000) {
    return `₹${(val / 100000).toFixed(val >= 1000000 ? 1 : 2)}L`;
  }
  if (val >= 1000) {
    return `₹${Math.round(val / 1000)}K`;
  }
  return `₹${Math.round(val)}`;
}

function simulateSipSchedule(
  initialMonthlySip: number,
  annualRatePct: number,
  years: number,
  stepUpPct: number,
  inflationPct: number
): YearlyWealthRow[] {
  const monthlyRate = Math.max(0, annualRatePct) / 12 / 100;
  const stepFactor = 1 + Math.max(0, stepUpPct) / 100;
  const infFactor = 1 + Math.max(0, inflationPct) / 100;

  const rows: YearlyWealthRow[] = [];
  let balance = 0;
  let cumulativeInvested = 0;

  for (let y = 1; y <= years; y++) {
    const monthlySip = initialMonthlySip * Math.pow(stepFactor, y - 1);
    let annualInvested = 0;

    for (let m = 1; m <= 12; m++) {
      balance = (balance + monthlySip) * (1 + monthlyRate);
      annualInvested += monthlySip;
      cumulativeInvested += monthlySip;
    }

    rows.push({
      year: y,
      monthlySipThisYear: monthlySip,
      annualInvested,
      cumulativeInvested,
      yearEndValue: balance,
      wealthGain: Math.max(0, balance - cumulativeInvested),
      realValue: balance / Math.pow(infFactor, y),
    });
  }

  return rows;
}

export const SipCalculator: React.FC<SipCalculatorProps> = ({ onSaveToDrive, presetRate }) => {
  const [mode, setMode] = useState<SipMode>('sip');
  const [monthlySip, setMonthlySip] = useState<number>(DEFAULT_MONTHLY_SIP);
  const [lumpsumAmount, setLumpsumAmount] = useState<number>(DEFAULT_LUMPSUM);
  const [targetGoal, setTargetGoal] = useState<number>(DEFAULT_GOAL);
  const [annualRate, setAnnualRate] = useState<number>(DEFAULT_RATE);
  const [years, setYears] = useState<number>(DEFAULT_YEARS);
  const [stepUpPct, setStepUpPct] = useState<number>(DEFAULT_STEP_UP);
  const [adjustInflation, setAdjustInflation] = useState<boolean>(false);
  const [inflationRate, setInflationRate] = useState<number>(DEFAULT_INFLATION);
  const [showSchedule, setShowSchedule] = useState<boolean>(false);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [downloadedFeedback, setDownloadedFeedback] = useState<boolean>(false);
  const [savingToDrive, setSavingToDrive] = useState<boolean>(false);
  const [driveSavedFeedback, setDriveSavedFeedback] = useState<boolean>(false);
  const [pulseKey, setPulseKey] = useState<number>(0);

  useEffect(() => {
    if (presetRate) {
      setAnnualRate(presetRate.rate);
    }
  }, [presetRate]);

  const safeYears = Math.max(1, Math.min(40, Math.round(Number.isFinite(years) ? years : 1)));
  const safeRate = Math.max(0, Math.min(40, Number.isFinite(annualRate) ? annualRate : 0));
  const safeStepUp = Math.max(0, Math.min(30, Number.isFinite(stepUpPct) ? stepUpPct : 0));
  const safeInflation = Math.max(0, Math.min(20, Number.isFinite(inflationRate) ? inflationRate : 0));

  const calculation = useMemo(() => {
    if (mode === 'lumpsum') {
      const principal = Math.max(0, Number.isFinite(lumpsumAmount) ? lumpsumAmount : 0);
      const r = safeRate / 100;
      const inf = safeInflation / 100;
      const rows: YearlyWealthRow[] = [];

      for (let y = 1; y <= safeYears; y++) {
        const value = principal * Math.pow(1 + r, y);
        rows.push({
          year: y,
          monthlySipThisYear: 0,
          annualInvested: y === 1 ? principal : 0,
          cumulativeInvested: principal,
          yearEndValue: value,
          wealthGain: Math.max(0, value - principal),
          realValue: value / Math.pow(1 + inf, y),
        });
      }

      const finalRow = rows[rows.length - 1];
      return {
        requiredMonthlySip: 0,
        totalInvested: principal,
        projectedValue: finalRow?.yearEndValue ?? principal,
        wealthGain: finalRow?.wealthGain ?? 0,
        realValue: finalRow?.realValue ?? principal,
        rows,
      };
    }

    if (mode === 'goal') {
      const goal = Math.max(0, Number.isFinite(targetGoal) ? targetGoal : 0);
      const unitRows = simulateSipSchedule(1, safeRate, safeYears, safeStepUp, safeInflation);
      const unitFinal = unitRows[unitRows.length - 1]?.yearEndValue || 1;
      const requiredStartSip = goal > 0 ? goal / unitFinal : 0;

      const rows: YearlyWealthRow[] = unitRows.map((row) => ({
        year: row.year,
        monthlySipThisYear: row.monthlySipThisYear * requiredStartSip,
        annualInvested: row.annualInvested * requiredStartSip,
        cumulativeInvested: row.cumulativeInvested * requiredStartSip,
        yearEndValue: row.yearEndValue * requiredStartSip,
        wealthGain: row.wealthGain * requiredStartSip,
        realValue: row.realValue * requiredStartSip,
      }));

      const finalRow = rows[rows.length - 1];
      return {
        requiredMonthlySip: requiredStartSip,
        totalInvested: finalRow?.cumulativeInvested ?? 0,
        projectedValue: finalRow?.yearEndValue ?? 0,
        wealthGain: finalRow?.wealthGain ?? 0,
        realValue: finalRow?.realValue ?? 0,
        rows,
      };
    }

    const startSip = Math.max(0, Number.isFinite(monthlySip) ? monthlySip : 0);
    const rows = simulateSipSchedule(startSip, safeRate, safeYears, safeStepUp, safeInflation);
    const finalRow = rows[rows.length - 1];

    return {
      requiredMonthlySip: startSip,
      totalInvested: finalRow?.cumulativeInvested ?? 0,
      projectedValue: finalRow?.yearEndValue ?? 0,
      wealthGain: finalRow?.wealthGain ?? 0,
      realValue: finalRow?.realValue ?? 0,
      rows,
    };
  }, [mode, monthlySip, lumpsumAmount, targetGoal, safeRate, safeYears, safeStepUp, safeInflation]);

  const { requiredMonthlySip, totalInvested, projectedValue, wealthGain, realValue, rows } =
    calculation;

  const displayCorpus = adjustInflation ? realValue : projectedValue;
  const displayGain = Math.max(0, displayCorpus - totalInvested);
  const investedPct =
    displayCorpus > 0 ? Math.min(100, (totalInvested / displayCorpus) * 100) : 100;
  const gainPct = Math.max(0, 100 - investedPct);
  const wealthMultiple = totalInvested > 0 ? projectedValue / totalInvested : 0;

  // Chart coordinates
  const chartData = useMemo(() => {
    const width = 640;
    const height = 220;
    const padLeft = 58;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 28;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const maxVal = Math.max(
      1,
      ...rows.map((r) => Math.max(r.yearEndValue, r.cumulativeInvested, r.realValue))
    );

    const getX = (idx: number) =>
      rows.length <= 1 ? padLeft + innerW : padLeft + (idx / (rows.length - 1)) * innerW;
    const getY = (val: number) => padTop + innerH - (val / maxVal) * innerH;

    const totalLine = rows
      .map((r, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(r.yearEndValue).toFixed(1)}`)
      .join(' ');

    const totalArea =
      rows.length > 0
        ? `${totalLine} L ${getX(rows.length - 1).toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
        : '';

    const investedLine = rows
      .map(
        (r, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(r.cumulativeInvested).toFixed(1)}`
      )
      .join(' ');

    const realLine = rows
      .map(
        (r, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(r.realValue).toFixed(1)}`
      )
      .join(' ');

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      value: maxVal * ratio,
      y: padTop + innerH - ratio * innerH,
    }));

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      innerW,
      innerH,
      maxVal,
      getX,
      getY,
      totalLine,
      totalArea,
      investedLine,
      realLine,
      yTicks,
    };
  }, [rows]);

  const activeRow = useMemo(() => {
    if (rows.length === 0) return null;
    if (hoveredYear !== null) {
      return rows.find((r) => r.year === hoveredYear) ?? rows[rows.length - 1];
    }
    return rows[rows.length - 1];
  }, [rows, hoveredYear]);

  const handleModeSwitch = (nextMode: SipMode) => {
    setMode(nextMode);
    setHoveredYear(null);
  };

  const handleReset = () => {
    setMode('sip');
    setMonthlySip(DEFAULT_MONTHLY_SIP);
    setLumpsumAmount(DEFAULT_LUMPSUM);
    setTargetGoal(DEFAULT_GOAL);
    setAnnualRate(DEFAULT_RATE);
    setYears(DEFAULT_YEARS);
    setStepUpPct(DEFAULT_STEP_UP);
    setAdjustInflation(false);
    setInflationRate(DEFAULT_INFLATION);
    setHoveredYear(null);
    setPulseKey((k) => k + 1);
  };

  const buildReportData = (): PdfReportData => {
    const modeTitle =
      mode === 'sip'
        ? 'Monthly SIP Wealth Report'
        : mode === 'lumpsum'
        ? 'Lumpsum Investment Report'
        : 'Goal SIP Planner Report';

    const lines: Array<{ label: string; value: string }> = [
      {
        label:
          mode === 'goal'
            ? 'Required Starting Monthly SIP'
            : mode === 'sip'
            ? 'Starting Monthly SIP'
            : 'Lumpsum Investment',
        value:
          mode === 'lumpsum'
            ? formatINR(lumpsumAmount)
            : `${formatINR(requiredMonthlySip)}/mo`,
      },
      { label: 'Expected Return (p.a.)', value: `${safeRate.toFixed(1)}%` },
      { label: 'Investment Horizon', value: `${safeYears} Years` },
    ];

    if (mode !== 'lumpsum') {
      lines.push({ label: 'Annual SIP Step-Up', value: `${safeStepUp.toFixed(1)}% p.a.` });
    }

    lines.push(
      { label: 'Total Capital Invested', value: formatINR(totalInvested) },
      { label: 'Estimated Wealth Gain', value: formatINR(wealthGain) },
      { label: 'Projected Maturity Value', value: formatINR(projectedValue) }
    );

    if (adjustInflation) {
      lines.push({
        label: `Today's Purchasing Power (${safeInflation.toFixed(1)}% inf.)`,
        value: formatINR(realValue),
      });
    }

    return {
      title: modeTitle,
      subtitle: `${safeYears}-Year Horizon at ${safeRate.toFixed(1)}% Expected Return`,
      lines,
      formula:
        mode === 'lumpsum'
          ? 'FV = P x (1 + r)^t'
          : 'FV = Sum_{y=1..T} Sum_{m=1..12} [SIP_y x (1 + r/12)^n]',
      notes: [
        `Wealth Multiple: ${wealthMultiple.toFixed(2)}x on invested capital of ${formatINR(totalInvested)}.`,
        adjustInflation
          ? `Real Value discounted at ${safeInflation.toFixed(1)}% annual inflation = ${formatINR(realValue)}.`
          : 'Enable Inflation Adjustment to view corpus in today’s purchasing power.',
      ],
      filename: `FinCalc-SIP-Wealth-${todayISODate()}.pdf`,
    };
  };

  const handleDownloadPdf = () => {
    downloadPdfReport(buildReportData());
    setDownloadedFeedback(true);
    window.setTimeout(() => setDownloadedFeedback(false), 2500);
  };

  const handleSaveToDriveClick = async () => {
    if (!onSaveToDrive) return;
    setSavingToDrive(true);
    setDriveSavedFeedback(false);
    try {
      const saved = await onSaveToDrive(buildReportData());
      if (saved) {
        setDriveSavedFeedback(true);
        window.setTimeout(() => setDriveSavedFeedback(false), 3000);
      }
    } finally {
      setSavingToDrive(false);
    }
  };

  return (
    <section aria-labelledby="sip-heading">
      <div className="mb-6">
        <h1
          id="sip-heading"
          className="font-display text-[32px] leading-[40px] font-semibold text-primary mb-1 text-balance"
        >
          SIP &amp; Wealth Planner
        </h1>
        <p className="text-base text-on-surface-variant text-pretty">
          Project Monthly SIP, Step-Up SIP, Lumpsum growth, and Target Wealth Goals with inflation
          adjustments.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Inputs */}
        <div className="md:col-span-4 flex flex-col gap-6">
          {/* Strategy Mode Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 border border-surface-variant">
            <span className="block text-sm font-semibold tracking-[0.01em] text-on-surface mb-3">
              Investment Mode
            </span>
            <div className="grid grid-cols-3 gap-1.5 bg-surface-container p-1 rounded-lg">
              {(
                [
                  { id: 'sip', label: 'Monthly SIP' },
                  { id: 'lumpsum', label: 'Lumpsum' },
                  { id: 'goal', label: 'Goal Plan' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModeSwitch(item.id)}
                  className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === item.id
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Amount Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 border border-surface-variant">
            <div className="flex justify-between items-center mb-2 gap-2">
              <label
                htmlFor="sip-primary-amount"
                className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
              >
                {mode === 'sip'
                  ? 'Monthly SIP Amount'
                  : mode === 'lumpsum'
                  ? 'Total Lumpsum Investment'
                  : 'Target Wealth Goal'}
              </label>
              <span className="text-xs font-medium text-secondary tabular-nums">
                {formatINR(
                  mode === 'sip' ? monthlySip : mode === 'lumpsum' ? lumpsumAmount : targetGoal
                )}
              </span>
            </div>
            <div className="relative flex items-center mb-4">
              <span className="absolute left-4 font-display text-2xl font-semibold text-on-surface-variant select-none">
                ₹
              </span>
              <input
                id="sip-primary-amount"
                type="number"
                min={500}
                step={mode === 'sip' ? 500 : 10000}
                value={mode === 'sip' ? monthlySip : mode === 'lumpsum' ? lumpsumAmount : targetGoal}
                onChange={(e) => {
                  const val = Math.max(0, parseFloat(e.target.value) || 0);
                  if (mode === 'sip') setMonthlySip(val);
                  else if (mode === 'lumpsum') setLumpsumAmount(val);
                  else setTargetGoal(val);
                }}
                className="w-full pl-10 pr-4 py-3 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-lg tabular-nums outline-none"
              />
            </div>
            <input
              aria-label="Investment amount slider"
              type="range"
              min={mode === 'sip' ? 500 : 50000}
              max={mode === 'sip' ? 200000 : mode === 'lumpsum' ? 5000000 : 50000000}
              step={mode === 'sip' ? 500 : mode === 'lumpsum' ? 25000 : 100000}
              value={Math.min(
                mode === 'sip' ? 200000 : mode === 'lumpsum' ? 5000000 : 50000000,
                Math.max(
                  mode === 'sip' ? 500 : 50000,
                  mode === 'sip' ? monthlySip : mode === 'lumpsum' ? lumpsumAmount : targetGoal
                )
              )}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                if (mode === 'sip') setMonthlySip(val);
                else if (mode === 'lumpsum') setLumpsumAmount(val);
                else setTargetGoal(val);
              }}
              className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
            />
          </div>

          {/* Expected Return Rate & Time Horizon Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 border border-surface-variant space-y-5">
            <div>
              <div className="flex justify-between items-center mb-2 gap-2">
                <label
                  htmlFor="sip-rate-input"
                  className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
                >
                  Expected Return (p.a.)
                </label>
                <span className="text-sm font-semibold text-secondary tabular-nums">
                  {safeRate.toFixed(1)}%
                </span>
              </div>
              <div className="relative flex items-center mb-3">
                <input
                  id="sip-rate-input"
                  type="number"
                  min={1}
                  max={35}
                  step={0.1}
                  value={annualRate}
                  onChange={(e) =>
                    setAnnualRate(Math.max(0, Math.min(40, parseFloat(e.target.value) || 0)))
                  }
                  className="w-full pr-8 pl-4 py-2.5 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-on-surface text-base tabular-nums outline-none text-right"
                />
                <span className="absolute right-3.5 text-base text-on-surface-variant select-none">
                  %
                </span>
              </div>
              <input
                aria-label="Expected annual return slider"
                type="range"
                min={2}
                max={25}
                step={0.5}
                value={Math.min(25, Math.max(2, safeRate))}
                onChange={(e) => setAnnualRate(parseFloat(e.target.value))}
                className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
              />
            </div>

            <div className="pt-4 border-t border-surface-variant">
              <div className="flex justify-between items-center mb-2 gap-2">
                <label
                  htmlFor="sip-years-input"
                  className="block text-sm font-semibold tracking-[0.01em] text-on-surface"
                >
                  Time Horizon
                </label>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {safeYears} {safeYears === 1 ? 'Year' : 'Years'}
                </span>
              </div>
              <input
                id="sip-years-input"
                type="range"
                min={1}
                max={35}
                step={1}
                value={Math.min(35, safeYears)}
                onChange={(e) => setYears(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
              />
            </div>
          </div>

          {/* Step-Up & Inflation Options Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] p-6 border border-surface-variant space-y-4">
            {mode !== 'lumpsum' && (
              <div>
                <div className="flex justify-between items-center mb-2 gap-2">
                  <label
                    htmlFor="sip-stepup-input"
                    className="block text-sm font-semibold text-on-surface"
                  >
                    Annual Step-Up
                  </label>
                  <span className="text-xs font-semibold text-secondary tabular-nums">
                    +{safeStepUp.toFixed(0)}% / yr
                  </span>
                </div>
                <input
                  id="sip-stepup-input"
                  type="range"
                  min={0}
                  max={25}
                  step={1}
                  value={Math.min(25, safeStepUp)}
                  onChange={(e) => setStepUpPct(parseFloat(e.target.value))}
                  className="w-full h-2 bg-surface-variant rounded-lg appearance-none cursor-pointer accent-secondary"
                />
                <p className="text-xs text-on-surface-variant mt-1.5">
                  Automatically increases monthly SIP every year as your income rises.
                </p>
              </div>
            )}

            <div className={mode !== 'lumpsum' ? 'pt-4 border-t border-surface-variant' : ''}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <label
                    htmlFor="sip-inflation-toggle"
                    className="block text-sm font-semibold text-on-surface cursor-pointer"
                  >
                    Adjust for Inflation
                  </label>
                  <span className="text-xs text-on-surface-variant">
                    Show corpus in today&apos;s purchasing power
                  </span>
                </div>
                <button
                  id="sip-inflation-toggle"
                  type="button"
                  role="switch"
                  aria-checked={adjustInflation}
                  onClick={() => setAdjustInflation((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    adjustInflation ? 'bg-secondary' : 'bg-surface-variant'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      adjustInflation ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {adjustInflation && (
                <div className="mt-3 pt-3 border-t border-surface-variant flex items-center justify-between gap-3">
                  <label
                    htmlFor="sip-inflation-rate"
                    className="text-xs font-medium text-on-surface-variant"
                  >
                    Assumed Annual Inflation
                  </label>
                  <div className="relative w-24">
                    <input
                      id="sip-inflation-rate"
                      type="number"
                      min={0}
                      max={20}
                      step={0.5}
                      value={inflationRate}
                      onChange={(e) =>
                        setInflationRate(
                          Math.max(0, Math.min(20, parseFloat(e.target.value) || 0))
                        )
                      }
                      className="w-full pr-6 pl-2.5 py-1.5 bg-surface rounded-md border border-outline-variant text-xs font-semibold text-on-surface text-right tabular-nums outline-none focus:border-primary"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-on-surface-variant">
                      %
                    </span>
                  </div>
                </div>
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
              Project Wealth
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset SIP calculator"
              className="px-5 border border-primary text-primary text-sm font-semibold py-3 rounded-lg hover:bg-surface-container transition-colors active:scale-[0.98] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Right Column: Results, Growth Chart & Schedule */}
        <div className="md:col-span-8 flex flex-col gap-6">
          {/* Hero Summary Card */}
          <div
            key={pulseKey}
            className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border-t-4 border-t-secondary border-x border-b border-surface-variant p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden"
          >
            <div className="absolute -bottom-10 -right-10 opacity-5 pointer-events-none">
              <TrendingUp className="w-48 h-48 text-primary" />
            </div>

            <div className="w-full md:w-1/2 flex flex-col gap-2 relative z-10">
              <span className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider">
                {mode === 'goal'
                  ? 'Required Starting Monthly SIP'
                  : adjustInflation
                  ? "Today's Purchasing Power"
                  : 'Projected Wealth Corpus'}
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-[32px] leading-[40px] md:text-[46px] md:leading-[54px] font-bold tracking-[-0.02em] text-primary tabular-nums">
                  {mode === 'goal'
                    ? formatINR(requiredMonthlySip)
                    : formatINR(adjustInflation ? realValue : projectedValue)}
                </span>
                {mode === 'goal' && (
                  <span className="text-sm font-semibold text-on-surface-variant">/mo</span>
                )}
              </div>
              <div className="inline-flex items-center gap-1.5 bg-secondary-container/30 text-secondary px-2.5 py-1 rounded w-fit mt-1">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium tabular-nums">
                  {mode === 'goal'
                    ? `Reaches ${formatINR(targetGoal)} in ${safeYears} yrs`
                    : `${wealthMultiple.toFixed(2)}x wealth multiple`}
                </span>
              </div>
            </div>

            <div className="w-full md:w-1/2 grid grid-cols-2 gap-4 border-t md:border-t-0 md:border-l border-outline-variant pt-4 md:pt-0 md:pl-6 relative z-10">
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Total Invested
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatINR(totalInvested)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  Est. Wealth Gain
                </span>
                <span className="text-sm font-semibold text-secondary tabular-nums">
                  {formatINR(wealthGain)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  {adjustInflation ? 'Nominal Corpus' : 'Final Maturity Value'}
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatINR(projectedValue)}
                </span>
              </div>
              <div>
                <span className="block text-xs font-medium text-on-surface-variant mb-1">
                  {mode !== 'lumpsum' && safeStepUp > 0 ? 'Final Year SIP' : 'Real Value (Today)'}
                </span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {mode !== 'lumpsum' && safeStepUp > 0
                    ? `${formatINR(rows[rows.length - 1]?.monthlySipThisYear ?? 0)}/mo`
                    : formatINR(realValue)}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Growth Trajectory Chart */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-primary">
                  Year-by-Year Wealth Trajectory
                </h2>
                {activeRow && (
                  <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                    Year {activeRow.year}: Invested{' '}
                    <span className="font-semibold text-primary">
                      {formatINR(activeRow.cumulativeInvested)}
                    </span>{' '}
                    · Value{' '}
                    <span className="font-semibold text-secondary">
                      {formatINR(activeRow.yearEndValue)}
                    </span>
                    {adjustInflation && (
                      <>
                        {' '}
                        · Real{' '}
                        <span className="font-semibold text-tertiary-container">
                          {formatINR(activeRow.realValue)}
                        </span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-4 text-xs text-on-surface-variant shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-secondary inline-block" />
                  <span>Corpus</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-primary inline-block" />
                  <span>Invested</span>
                </span>
                {adjustInflation && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-on-tertiary-container inline-block" />
                    <span>Real Value</span>
                  </span>
                )}
              </div>
            </div>

            <div className="w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                className="w-full h-auto select-none"
                role="img"
                aria-label="SIP wealth growth trajectory chart"
                onMouseLeave={() => setHoveredYear(null)}
              >
                <defs>
                  <linearGradient id="sipCorpusGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#006d37" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#006d37" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal Y Gridlines & Labels */}
                {chartData.yTicks.map((tick) => (
                  <g key={tick.value}>
                    <line
                      x1={chartData.padLeft}
                      y1={tick.y}
                      x2={chartData.width - chartData.padRight}
                      y2={tick.y}
                      stroke="#e1e3e4"
                      strokeWidth="1"
                      strokeDasharray={tick.value === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={chartData.padLeft - 8}
                      y={tick.y + 4}
                      textAnchor="end"
                      className="fill-on-surface-variant text-[10px] font-mono"
                    >
                      {formatCompactINR(tick.value)}
                    </text>
                  </g>
                ))}

                {/* Corpus Area */}
                {chartData.totalArea && (
                  <path d={chartData.totalArea} fill="url(#sipCorpusGradient)" />
                )}

                {/* Invested Capital Line */}
                {chartData.investedLine && (
                  <path
                    d={chartData.investedLine}
                    fill="none"
                    stroke="#041627"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                )}

                {/* Inflation-adjusted Real Line */}
                {adjustInflation && chartData.realLine && (
                  <path
                    d={chartData.realLine}
                    fill="none"
                    stroke="#3398da"
                    strokeWidth="2"
                  />
                )}

                {/* Total Corpus Line */}
                {chartData.totalLine && (
                  <path
                    d={chartData.totalLine}
                    fill="none"
                    stroke="#006d37"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Interactive Year Columns & X Labels */}
                {rows.map((row, idx) => {
                  const cx = chartData.getX(idx);
                  const cy = chartData.getY(row.yearEndValue);
                  const isHighlighted = activeRow?.year === row.year;
                  const showXLabel =
                    rows.length <= 12 ||
                    idx === 0 ||
                    idx === rows.length - 1 ||
                    (idx + 1) % Math.ceil(rows.length / 6) === 0;
                  const sliceWidth = Math.max(
                    12,
                    chartData.innerW / Math.max(1, rows.length)
                  );

                  return (
                    <g key={row.year}>
                      {isHighlighted && (
                        <>
                          <line
                            x1={cx}
                            y1={chartData.padTop}
                            x2={cx}
                            y2={chartData.padTop + chartData.innerH}
                            stroke="#041627"
                            strokeOpacity="0.18"
                            strokeWidth="1"
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r="4.5"
                            fill="#006d37"
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                        </>
                      )}

                      {showXLabel && (
                        <text
                          x={cx}
                          y={chartData.height - 6}
                          textAnchor="middle"
                          className="fill-on-surface-variant text-[10px] font-mono"
                        >
                          Y{row.year}
                        </text>
                      )}

                      <rect
                        x={cx - sliceWidth / 2}
                        y={chartData.padTop}
                        width={sliceWidth}
                        height={chartData.innerH}
                        fill="transparent"
                        className="cursor-crosshair"
                        onMouseEnter={() => setHoveredYear(row.year)}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Formula & Balance Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4 text-primary">
                  <Sigma className="w-5 h-5 shrink-0" />
                  <h3 className="text-sm font-semibold tracking-[0.01em]">
                    Plan Summary &amp; Export
                  </h3>
                </div>
                <div className="bg-surface rounded-lg p-3.5 font-mono text-xs text-on-surface-variant mb-4 border border-surface-variant text-center">
                  {mode === 'lumpsum'
                    ? 'FV = P × (1 + r)^t'
                    : 'FV = Σ [SIP_yr × (1 + r/12)^months]'}
                </div>
                <div className="space-y-2 text-sm text-on-surface tabular-nums">
                  <div className="flex justify-between border-b border-surface-variant pb-1.5">
                    <span className="text-on-surface-variant">Expected Return</span>
                    <span className="font-medium">{safeRate.toFixed(1)}% p.a.</span>
                  </div>
                  <div className="flex justify-between border-b border-surface-variant pb-1.5">
                    <span className="text-on-surface-variant">Total Invested</span>
                    <span className="font-medium">{formatINR(totalInvested)}</span>
                  </div>
                  <div className="flex justify-between font-semibold pt-1 text-primary">
                    <span>{adjustInflation ? 'Real Gain' : 'Wealth Gain'}</span>
                    <span className="text-secondary">{formatINR(displayGain)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 mt-4 border-t border-surface-variant">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 text-primary text-xs font-semibold hover:text-on-primary-fixed-variant transition-colors py-2 px-3 rounded-md bg-surface-container hover:bg-surface-container-highest whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </button>
                {onSaveToDrive && (
                  <button
                    type="button"
                    onClick={() => void handleSaveToDriveClick()}
                    disabled={savingToDrive}
                    className="inline-flex items-center gap-1.5 text-secondary text-xs font-semibold hover:text-on-secondary-container transition-colors py-2 px-3 rounded-md bg-secondary-container/25 hover:bg-secondary-container/40 whitespace-nowrap disabled:opacity-60"
                  >
                    <HardDrive className="w-4 h-4" />
                    <span>{savingToDrive ? 'Saving...' : 'Save to Drive'}</span>
                  </button>
                )}
                {downloadedFeedback && (
                  <span className="text-xs font-semibold text-secondary" role="status">
                    PDF downloaded
                  </span>
                )}
                {driveSavedFeedback && (
                  <span className="text-xs font-semibold text-secondary" role="status">
                    Saved to Drive
                  </span>
                )}
              </div>
            </div>

            <BalanceBar
              title={adjustInflation ? 'Invested vs Real Gain' : 'Invested vs Wealth Gain'}
              primaryLabel="Invested"
              primaryPct={investedPct}
              secondaryLabel="Wealth Gain"
              secondaryPct={gainPct}
              note={
                mode !== 'lumpsum' && safeStepUp > 0
                  ? `A ${safeStepUp}% annual step-up grows your monthly SIP from ${formatINR(
                      requiredMonthlySip
                    )} to ${formatINR(rows[rows.length - 1]?.monthlySipThisYear ?? 0)}.`
                  : 'Compounding accelerates sharply in the later years of a long-term horizon.'
              }
            />
          </div>

          {/* Collapsible Year-by-Year Wealth Schedule */}
          <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.05)] border border-surface-variant overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSchedule((prev) => !prev)}
              className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-surface-container-low transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div>
                <span className="block text-sm font-semibold text-primary">
                  Year-by-Year Wealth Schedule
                </span>
                <span className="text-xs text-on-surface-variant">
                  Annual contribution, compounding gain, and inflation-adjusted value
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
                      {mode !== 'lumpsum' && <th className="py-3 px-4 text-right">Monthly SIP</th>}
                      <th className="py-3 px-4 text-right">Cumulative Invested</th>
                      <th className="py-3 px-4 text-right">Wealth Gain</th>
                      <th className="py-3 px-4 text-right">Corpus Value</th>
                      <th className="py-3 px-6 text-right">Real Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-variant tabular-nums">
                    {rows.map((row) => (
                      <tr key={row.year} className="hover:bg-surface-container-low/60">
                        <td className="py-2.5 px-6 font-medium text-on-surface">
                          Year {row.year}
                        </td>
                        {mode !== 'lumpsum' && (
                          <td className="py-2.5 px-4 text-right text-on-surface-variant">
                            {formatINR(row.monthlySipThisYear)}
                          </td>
                        )}
                        <td className="py-2.5 px-4 text-right text-on-surface">
                          {formatINR(row.cumulativeInvested)}
                        </td>
                        <td className="py-2.5 px-4 text-right text-secondary">
                          {formatINR(row.wealthGain)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-primary">
                          {formatINR(row.yearEndValue)}
                        </td>
                        <td className="py-2.5 px-6 text-right text-on-surface-variant">
                          {formatINR(row.realValue)}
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
