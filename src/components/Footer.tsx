import React from 'react';
import type { CalculatorTabId } from '../types/calculator';

interface FooterProps {
  onSelectTab: (tab: CalculatorTabId) => void;
}

const FOOTER_CALCULATORS: Array<{ id: CalculatorTabId; label: string; href: string }> = [
  { id: 'simple', label: 'Simple Interest', href: '/simple-interest-calculator' },
  { id: 'compound', label: 'Compound Interest', href: '/compound-interest-calculator' },
  { id: 'emi', label: 'Loan EMI', href: '/loan-emi-calculator' },
  { id: 'fd', label: 'Fixed Deposit', href: '/fixed-deposit-calculator' },
  { id: 'bank', label: 'Bank & RD', href: '/bank-interest-calculator' },
  { id: 'sip', label: 'SIP Planner', href: '/sip-wealth-calculator' },
];

export const Footer: React.FC<FooterProps> = ({ onSelectTab }) => {
  return (
    <footer className="mt-10 border-t border-surface-variant pt-6 pb-4 text-xs text-on-surface-variant">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-display font-bold text-primary text-sm">FinCalc</span>
          <span aria-hidden="true">·</span>
          <span>© {new Date().getFullYear()} FinCalc Financial Suite</span>
          <span aria-hidden="true">·</span>
          <a
            href="/privacy-policy"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('privacy');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-semibold text-primary hover:text-secondary hover:underline"
          >
            Privacy Policy &amp; Ad Disclosure
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="mailto:sahgyanendra45@gmail.com"
            className="hover:text-primary hover:underline"
          >
            sahgyanendra45@gmail.com
          </a>
        </div>

        <nav aria-label="Footer calculator links" className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {FOOTER_CALCULATORS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                onSelectTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-primary hover:underline whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
};
