import type { DateDuration } from '../types/calculator';

export function formatINR(val: number): string {
  if (!Number.isFinite(val) || Number.isNaN(val)) {
    return '₹0';
  }
  return '₹' + Math.round(val).toLocaleString('en-IN');
}

export function formatNumberIN(val: number): string {
  if (!Number.isFinite(val) || Number.isNaN(val)) {
    return '0';
  }
  return Math.round(val).toLocaleString('en-IN');
}

export function todayISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDatesYMD(startStr: string, endStr: string): DateDuration {
  if (!startStr || !endStr) {
    return { years: 0, months: 0, days: 0, totalDays: 0, yearsDecimal: 0, isValid: false };
  }

  const start = new Date(startStr + 'T00:00:00');
  const end = new Date(endStr + 'T00:00:00');

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return { years: 0, months: 0, days: 0, totalDays: 0, yearsDecimal: 0, isValid: false };
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.round((end.getTime() - start.getTime()) / msPerDay);

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  // Exact fractional years using calendar breakdown when exact whole years/months apply,
  // falling back to 365-day basis for partial days so 1 Jan -> 1 Jan = 1.0000 year.
  const yearsDecimal = years + months / 12 + days / 365;

  return {
    years,
    months,
    days,
    totalDays,
    yearsDecimal,
    isValid: true,
  };
}
