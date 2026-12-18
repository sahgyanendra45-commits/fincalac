import type { CalculatorTabId } from '../types/calculator';

export interface TabSeoMeta {
  id: CalculatorTabId;
  slug: string;
  shortLabel: string;
  title: string;
  description: string;
  keywords: string[];
}

export const TAB_SEO: Record<CalculatorTabId, TabSeoMeta> = {
  simple: {
    id: 'simple',
    slug: '/simple-interest-calculator',
    shortLabel: 'Simple Interest Calculator',
    title: 'Simple Interest Calculator — FinCalc Interest Suite',
    description:
      'Calculate simple interest between any two dates or duration instantly with formula breakdowns and visual principal vs interest split.',
    keywords: ['simple', 'si', 'interest', 'date', 'linear', 'principal'],
  },
  compound: {
    id: 'compound',
    slug: '/compound-interest-calculator',
    shortLabel: 'Compound Interest Calculator',
    title: 'Compound Interest Calculator — FinCalc Interest Suite',
    description:
      'Calculate compound interest with yearly, half-yearly, quarterly, monthly, or daily compounding and download PDF reports.',
    keywords: ['compound', 'ci', 'compounding', 'quarterly', 'monthly', 'daily'],
  },
  emi: {
    id: 'emi',
    slug: '/loan-emi-calculator',
    shortLabel: 'Loan EMI Calculator',
    title: 'Loan EMI Calculator & Schedule — FinCalc',
    description:
      'Plan monthly home, car, or personal loan EMIs, inspect total interest cost, and review year-by-year amortization schedules.',
    keywords: ['emi', 'loan', 'home loan', 'car loan', 'mortgage', 'amortization', 'repayment'],
  },
  fd: {
    id: 'fd',
    slug: '/fixed-deposit-calculator',
    shortLabel: 'Fixed Deposit (FD) Calculator',
    title: 'Fixed Deposit (FD) Calculator — FinCalc',
    description:
      'Estimate Fixed Deposit maturity value and quarterly compounded interest returns, including senior citizen rate bonuses.',
    keywords: ['fd', 'fixed deposit', 'senior citizen', 'term deposit', 'maturity'],
  },
  bank: {
    id: 'bank',
    slug: '/bank-interest-calculator',
    shortLabel: 'Bank Savings & RD Calculator',
    title: 'Bank Savings & RD Interest Calculator — FinCalc',
    description:
      'Calculate quarterly savings account interest and Recurring Deposit (RD) maturity value accurately with FinCalc.',
    keywords: ['bank', 'savings', 'rd', 'recurring deposit', 'quarterly interest'],
  },
  sip: {
    id: 'sip',
    slug: '/sip-wealth-calculator',
    shortLabel: 'SIP & Step-Up Wealth Planner',
    title: 'SIP & Step-Up Wealth Calculator — FinCalc',
    description:
      'Project Monthly SIP, Step-Up SIP, Lumpsum, and Goal-based mutual fund returns with inflation adjustment and year-by-year growth schedules.',
    keywords: ['sip', 'mutual fund', 'step-up', 'lumpsum', 'goal', 'wealth', 'inflation'],
  },
  drive: {
    id: 'drive',
    slug: '/drive-reports',
    shortLabel: 'Google Drive Reports',
    title: 'Google Drive Financial Reports — FinCalc',
    description:
      'Save and manage your FinCalc PDF calculation reports securely in Google Drive.',
    keywords: ['drive', 'google drive', 'pdf', 'reports', 'saved', 'export'],
  },
  privacy: {
    id: 'privacy',
    slug: '/privacy-policy',
    shortLabel: 'Privacy Policy & Ad Disclosure',
    title: 'Privacy Policy & Google AdSense Disclosure — FinCalc',
    description:
      'Read FinCalc Privacy Policy, Google AdSense advertising cookie disclosures, opt-out links, and Google Drive data practices.',
    keywords: ['privacy', 'policy', 'adsense', 'cookies', 'advertising', 'disclosure', 'terms'],
  },
};

export const ALL_TAB_SEO: TabSeoMeta[] = Object.values(TAB_SEO);

export function getSlugForTab(tab: CalculatorTabId): string {
  return (TAB_SEO[tab] || TAB_SEO.simple).slug;
}

export function resolveTabFromQuery(query: string): CalculatorTabId | null {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;

  for (const item of ALL_TAB_SEO) {
    if (
      item.id === normalized ||
      item.slug.toLowerCase().includes(normalized) ||
      item.shortLabel.toLowerCase().includes(normalized) ||
      item.keywords.some((kw) => kw.includes(normalized) || normalized.includes(kw))
    ) {
      return item.id;
    }
  }
  return null;
}

export function getTabFromLocation(): CalculatorTabId {
  if (typeof window === 'undefined') return 'simple';

  const params = new URLSearchParams(window.location.search);
  const queryMatch = resolveTabFromQuery(params.get('q') || params.get('calc') || '');
  if (queryMatch) return queryMatch;

  const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const pathMatch = ALL_TAB_SEO.find((item) => item.slug === pathname);
  if (pathMatch) return pathMatch.id;

  const hash = window.location.hash.replace('#', '').toLowerCase() as CalculatorTabId;
  if (hash && hash in TAB_SEO) return hash;

  try {
    const saved = window.localStorage.getItem('fincalc_active_tab') as CalculatorTabId | null;
    if (saved && saved in TAB_SEO) return saved;
  } catch {
    // Ignore storage errors
  }

  return 'simple';
}

export function syncUrlForTab(tab: CalculatorTabId, replace = false): string {
  if (typeof window === 'undefined') return getSlugForTab(tab);
  const slug = getSlugForTab(tab);
  const currentPath = window.location.pathname.replace(/\/+$/, '');
  if (currentPath !== slug || window.location.hash || window.location.search) {
    if (replace) {
      window.history.replaceState({ tab }, '', slug);
    } else {
      window.history.pushState({ tab }, '', slug);
    }
  }
  return `${window.location.origin}${slug}`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyTabSeo(tab: CalculatorTabId): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const meta = TAB_SEO[tab] || TAB_SEO.simple;
  const canonicalUrl = `${window.location.origin}${meta.slug}`;

  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);
}
