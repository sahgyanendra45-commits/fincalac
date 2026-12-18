import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Info,
  X,
} from 'lucide-react';
import type { CalculatorOnlyTabId, CalculatorTabId } from '../types/calculator';

export interface SponsoredOffer {
  id: string;
  sponsor: string;
  category: string;
  headline: string;
  subcopy: string;
  highlightMetric: string;
  rateValue: number;
  targetTab: CalculatorOnlyTabId;
  targetLabel: string;
  promoCode: string;
  terms: string[];
}

const SPONSORED_OFFERS: SponsoredOffer[] = [
  {
    id: 'fd-nexus-vault',
    sponsor: 'Meridian Treasury Bank',
    category: 'Fixed Deposit',
    headline: 'Lock in up to 7.90% p.a. on 3-Year Fixed Deposits',
    subcopy:
      'DICGC insured up to ₹5 lakh with quarterly compounding and an extra 0.50% senior citizen boost.',
    highlightMetric: '7.90% p.a.',
    rateValue: 7.9,
    targetTab: 'fd',
    targetLabel: 'FD Calculator',
    promoCode: 'FINCALC79',
    terms: [
      'Minimum deposit of ₹10,000 for 12 to 60 months.',
      'Quarterly compounding payout option or cumulative maturity.',
      'Instant premature withdrawal facility after 7 days.',
    ],
  },
  {
    id: 'emi-home-refinance',
    sponsor: 'Horizon Home Finance',
    category: 'Home Loan',
    headline: 'Refinance your Home Loan starting at 8.25% p.a.',
    subcopy:
      'Zero processing fee on balance transfers above ₹15 lakh with flexible 15–30 year tenures.',
    highlightMetric: '8.25% p.a.',
    rateValue: 8.25,
    targetTab: 'emi',
    targetLabel: 'EMI Calculator',
    promoCode: 'ZEROFEES25',
    terms: [
      'Repo-linked floating rate starting at 8.25% for credit scores 760+.',
      'Zero prepayment or foreclosure penalty on floating-rate loans.',
      'Digital sanction letter within 48 hours of document upload.',
    ],
  },
  {
    id: 'savings-high-yield',
    sponsor: 'Crestline Digital Bank',
    category: 'Savings Account',
    headline: 'Earn 6.25% p.a. quarterly interest on Savings Balances',
    subcopy:
      'Zero-balance digital savings account with automated monthly sweep-in to higher-yield slabs.',
    highlightMetric: '6.25% p.a.',
    rateValue: 6.25,
    targetTab: 'bank',
    targetLabel: 'Bank Calculator',
    promoCode: 'CREST625',
    terms: [
      'Interest calculated daily on closing balance and credited quarterly.',
      'No minimum average monthly balance requirement.',
      'Free unlimited NEFT, RTGS, and UPI transfers.',
    ],
  },
  {
    id: 'compound-index-sip',
    sponsor: 'Vanguardia Direct Wealth',
    category: 'Wealth & SIP',
    headline: 'Build long-term wealth with 12.40% historical index compounding',
    subcopy:
      'Direct-plan Nifty & global equity index portfolios with 0% distributor commission.',
    highlightMetric: '12.40% p.a.',
    rateValue: 12.4,
    targetTab: 'sip',
    targetLabel: 'SIP Calculator',
    promoCode: 'DIRECT0',
    terms: [
      '0% commission direct mutual fund plans with automated rebalancing.',
      'Historical 10-year benchmark return shown for simulation only; market returns vary.',
      'Start with ₹500/month or lump sum investments.',
    ],
  },
  {
    id: 'simple-short-credit',
    sponsor: 'Atlas Commercial Credit',
    category: 'Short-Term Note',
    headline: 'Fixed-rate 9.10% p.a. short-term treasury & bridge notes',
    subcopy:
      'Predictable simple-interest payouts for 90-day to 18-month liquidity horizons.',
    highlightMetric: '9.10% p.a.',
    rateValue: 9.1,
    targetTab: 'simple',
    targetLabel: 'Simple Calculator',
    promoCode: 'ATLAS910',
    terms: [
      'Simple linear interest settled at maturity or on a 90-day cycle.',
      'Transparent flat pricing with zero hidden platform spreads.',
      'Ideal for short-term cash reserve allocation.',
    ],
  },
];

interface AdBannerProps {
  activeTab: CalculatorTabId;
  slotId?: string;
  format?: 'auto' | 'horizontal' | 'rectangle';
  className?: string;
  onSimulateRate?: (tab: CalculatorOnlyTabId, rate: number) => void;
  onOpenPrivacyPolicy?: () => void;
}

const DEFAULT_ADSENSE_CLIENT = 'ca-pub-3867268340363618';

export const AdBanner: React.FC<AdBannerProps> = ({
  activeTab,
  slotId,
  format = 'auto',
  className = '',
  onSimulateRate,
  onOpenPrivacyPolicy,
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef<boolean>(false);
  const [adStatus, setAdStatus] = useState<'pending' | 'filled' | 'unfilled'>('pending');
  const [activeOfferIdx, setActiveOfferIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [selectedOffer, setSelectedOffer] = useState<SponsoredOffer | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const adClient = import.meta.env.VITE_ADSENSE_CLIENT || DEFAULT_ADSENSE_CLIENT;
  const resolvedSlot = (slotId || import.meta.env.VITE_ADSENSE_SLOT_LEADERBOARD || '').trim();
  const hasManualSlot = resolvedSlot.length > 0;

  // Match initial featured offer to the user's active calculator tab
  useEffect(() => {
    const matchIdx = SPONSORED_OFFERS.findIndex((o) => o.targetTab === activeTab);
    if (matchIdx >= 0) {
      setActiveOfferIdx(matchIdx);
    }
  }, [activeTab]);

  // Rotate featured ad automatically unless hovered or modal open
  useEffect(() => {
    if (isPaused || selectedOffer || adStatus === 'filled') return;
    const timer = window.setInterval(() => {
      setActiveOfferIdx((prev) => (prev + 1) % SPONSORED_OFFERS.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [isPaused, selectedOffer, adStatus]);

  useEffect(() => {
    const insEl = insRef.current;
    if (!hasManualSlot || !insEl) {
      setAdStatus('unfilled');
      return;
    }

    const observer = new MutationObserver(() => {
      const status = insEl.getAttribute('data-ad-status');
      if (status === 'filled') {
        setAdStatus('filled');
      } else if (status === 'unfilled') {
        setAdStatus('unfilled');
      }
    });

    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ['data-ad-status'],
    });

    if (!pushedRef.current) {
      pushedRef.current = true;
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        setAdStatus('unfilled');
      }
    }

    const fallbackTimer = window.setTimeout(() => {
      if (insEl.getAttribute('data-ad-status') !== 'filled') {
        setAdStatus((prev) => (prev === 'filled' ? 'filled' : 'unfilled'));
      }
    }, 2500);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [adClient, resolvedSlot, hasManualSlot]);

  const featuredOffer = SPONSORED_OFFERS[activeOfferIdx];
  const secondaryOffers = [
    SPONSORED_OFFERS[(activeOfferIdx + 1) % SPONSORED_OFFERS.length],
    SPONSORED_OFFERS[(activeOfferIdx + 2) % SPONSORED_OFFERS.length],
  ];

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Primary Leaderboard Ad Unit (Google AdSense + Sponsored Financial Showcase) */}
      <aside
        aria-label="Advertisement"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="bg-surface-container-lowest border border-surface-variant rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.04)] overflow-hidden"
      >
        <div className="px-4 py-2 bg-surface-container-low border-b border-surface-variant flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-[11px] font-medium text-on-surface-variant">
            <span className="uppercase tracking-wider">Advertisement</span>
            <span aria-hidden="true">·</span>
            <span>Sponsored Financial Partners</span>
            <span aria-hidden="true">·</span>
            <a
              href="/privacy-policy"
              onClick={(e) => {
                if (onOpenPrivacyPolicy) {
                  e.preventDefault();
                  onOpenPrivacyPolicy();
                }
              }}
              className="text-primary font-semibold hover:text-secondary hover:underline whitespace-nowrap"
            >
              Privacy Policy &amp; Ad Choices
            </a>
          </div>

          {adStatus !== 'filled' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setActiveOfferIdx(
                    (prev) => (prev - 1 + SPONSORED_OFFERS.length) % SPONSORED_OFFERS.length
                  )
                }
                aria-label="Previous sponsored offer"
                className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] text-on-surface-variant tabular-nums px-1">
                {activeOfferIdx + 1} / {SPONSORED_OFFERS.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setActiveOfferIdx((prev) => (prev + 1) % SPONSORED_OFFERS.length)
                }
                aria-label="Next sponsored offer"
                className="p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          {hasManualSlot && (
            <ins
              ref={insRef}
              className="adsbygoogle block w-full"
              style={{ display: adStatus === 'filled' ? 'block' : 'none', minHeight: '90px' }}
              data-ad-client={adClient}
              data-ad-slot={resolvedSlot}
              data-ad-format={format}
              data-full-width-responsive="true"
            />
          )}

          {adStatus !== 'filled' && (
            <div className="p-5 md:px-6 md:py-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-on-surface-variant mb-1">
                  <span className="font-semibold text-secondary">{featuredOffer.sponsor}</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredOffer.category}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-primary text-balance">
                  {featuredOffer.headline}
                </h3>
                <p className="text-sm text-on-surface-variant mt-1 text-pretty">
                  {featuredOffer.subcopy}
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-surface-variant">
                <div className="text-left md:text-right mr-1">
                  <span className="block text-[11px] font-medium text-on-surface-variant">
                    Featured Rate
                  </span>
                  <span className="font-display text-xl font-bold text-secondary tabular-nums">
                    {featuredOffer.highlightMetric}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCopiedCode(false);
                      setSelectedOffer(featuredOffer);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container transition-colors whitespace-nowrap"
                  >
                    View Offer
                  </button>
                  {onSimulateRate && (
                    <button
                      type="button"
                      onClick={() =>
                        onSimulateRate(featuredOffer.targetTab, featuredOffer.rateValue)
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors whitespace-nowrap"
                    >
                      <span>Simulate {featuredOffer.highlightMetric}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Secondary 2-Column Partner Ad Cards */}
      {adStatus !== 'filled' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {secondaryOffers.map((offer) => (
            <aside
              key={offer.id}
              aria-label={`Sponsored offer from ${offer.sponsor}`}
              className="bg-surface-container-lowest border border-surface-variant rounded-xl p-5 shadow-[0px_4px_20px_rgba(26,43,60,0.03)] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant mb-1.5">
                  <span>
                    <span className="font-semibold text-primary">{offer.sponsor}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{offer.category}</span>
                  </span>
                  <span className="text-[11px] uppercase tracking-wide text-outline">Ad</span>
                </div>
                <h4 className="font-display text-base font-semibold text-primary leading-snug mb-1">
                  {offer.headline}
                </h4>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {offer.subcopy}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-surface-variant">
                <span className="text-sm font-bold text-secondary tabular-nums">
                  {offer.highlightMetric}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCopiedCode(false);
                      setSelectedOffer(offer);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-on-surface-variant hover:text-primary px-2.5 py-1.5 rounded-md hover:bg-surface-container transition-colors whitespace-nowrap"
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>Details</span>
                  </button>
                  {onSimulateRate && (
                    <button
                      type="button"
                      onClick={() => onSimulateRate(offer.targetTab, offer.rateValue)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary bg-surface-container hover:bg-surface-container-highest px-3 py-1.5 rounded-md transition-colors whitespace-nowrap"
                    >
                      <span>Try in {offer.targetLabel.replace(' Calculator', '')}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </aside>
          ))}
        </div>
      )}

      {/* Sponsored Offer Details Modal */}
      {selectedOffer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-modal-title"
        >
          <div className="bg-surface-container-lowest rounded-xl shadow-xl border border-surface-variant w-full max-w-lg p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-xs text-on-surface-variant mb-1">
                  Sponsored Partner · {selectedOffer.category}
                </p>
                <h2
                  id="offer-modal-title"
                  className="font-display text-xl font-semibold text-primary"
                >
                  {selectedOffer.sponsor}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                aria-label="Close offer details"
                className="p-1.5 rounded-md text-on-surface-variant hover:bg-surface-container transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-surface rounded-lg border border-surface-variant p-4 mb-4 flex items-center justify-between gap-4">
              <div>
                <span className="block text-xs text-on-surface-variant">Advertised Rate</span>
                <span className="font-display text-2xl font-bold text-secondary tabular-nums">
                  {selectedOffer.highlightMetric}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyCode(selectedOffer.promoCode)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-outline-variant bg-white text-xs font-mono font-semibold text-primary hover:bg-surface-container transition-colors whitespace-nowrap"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-secondary" />
                    <span>Copied {selectedOffer.promoCode}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-on-surface-variant" />
                    <span>Code: {selectedOffer.promoCode}</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-sm text-on-surface mb-4 leading-relaxed">
              {selectedOffer.headline} — {selectedOffer.subcopy}
            </p>

            <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-2">
              Key Terms &amp; Highlights
            </h3>
            <ul className="space-y-2 text-xs text-on-surface-variant mb-6">
              {selectedOffer.terms.map((term) => (
                <li key={term} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-1.5 shrink-0" />
                  <span>{term}</span>
                </li>
              ))}
            </ul>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                className="px-4 py-2.5 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container transition-colors"
              >
                Close
              </button>
              {onSimulateRate && (
                <button
                  type="button"
                  onClick={() => {
                    onSimulateRate(selectedOffer.targetTab, selectedOffer.rateValue);
                    setSelectedOffer(null);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
                >
                  <span>Simulate in {selectedOffer.targetLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
