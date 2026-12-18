export type CalculatorTabId =
  | 'simple'
  | 'compound'
  | 'emi'
  | 'fd'
  | 'bank'
  | 'sip'
  | 'drive'
  | 'privacy';

export type CalculatorOnlyTabId = Exclude<CalculatorTabId, 'drive' | 'privacy'>;

export type CompoundingFrequency = 'yearly' | 'half-yearly' | 'quarterly' | 'monthly' | 'daily';

export interface DateDuration {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  yearsDecimal: number;
  isValid: boolean;
}
