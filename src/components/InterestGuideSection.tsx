import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How does the FinCalc Simple Interest Calculator work?',
    answer:
      'Simple Interest calculates linear interest strictly on your original principal using SI = (P × R × T) / 100. You can select exact start and end calendar dates or switch to duration mode for years, months, and days.',
  },
  {
    question: 'When should I use Compound Interest instead of Simple Interest?',
    answer:
      'Compound Interest applies when earned interest is reinvested and earns additional interest over time—such as in Fixed Deposits, Recurring Deposits, mutual funds, and multi-year investments—using A = P × (1 + r/n)^(nt).',
  },
  {
    question: 'How do banks compute Savings Account and Fixed Deposit interest?',
    answer:
      'Banks calculate Savings Account interest on daily closing balances and credit it quarterly. Standard Fixed Deposits also compound quarterly by default, with an extra 0.50% p.a. benefit typically offered to senior citizens.',
  },
  {
    question: 'How can I reduce total interest on a Loan EMI?',
    answer:
      'Choosing a shorter repayment tenure or making periodic part-prepayments lowers your outstanding principal faster and significantly reduces the total interest paid over the life of the loan.',
  },
  {
    question: 'What is a Step-Up SIP and why adjust returns for inflation?',
    answer:
      'A Step-Up SIP automatically increases your monthly investment by a fixed percentage each year (for example, 10%) in line with salary growth, substantially boosting your long-term corpus. Enabling inflation adjustment shows your projected maturity value in today’s real purchasing power.',
  },
];

export const InterestGuideSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      aria-labelledby="interest-guide-heading"
      className="mt-8 bg-surface-container-lowest border border-surface-variant rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.04)] p-6 md:p-8"
    >
      <div className="mb-5">
        <h2
          id="interest-guide-heading"
          className="font-display text-xl font-semibold text-primary mb-1"
        >
          Interest Calculator Guide &amp; Frequently Asked Questions
        </h2>
        <p className="text-sm text-on-surface-variant">
          Clear formulas and practical notes for Simple Interest, Compound Interest, EMI, Fixed
          Deposits, and Bank Savings.
        </p>
      </div>

      <div className="divide-y divide-surface-variant border-t border-surface-variant">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full py-4 flex items-center justify-between gap-4 text-left hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
              >
                <h3 className="text-sm md:text-base font-semibold text-primary">
                  {item.question}
                </h3>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-on-surface-variant shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-on-surface-variant shrink-0" />
                )}
              </button>
              {isOpen && (
                <p className="pb-4 text-sm text-on-surface-variant leading-relaxed">
                  {item.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
