import React from 'react';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';

interface PrivacyPolicyPageProps {
  onBackToCalculators: () => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onBackToCalculators }) => {
  return (
    <section aria-labelledby="privacy-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            id="privacy-heading"
            className="font-display text-[32px] leading-[40px] font-semibold text-primary mb-1 text-balance"
          >
            Privacy Policy &amp; Ad Disclosure
          </h1>
          <p className="text-sm text-on-surface-variant">
            Last updated: December 2026 · FinCalc Financial Calculator Suite
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToCalculators}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-semibold text-primary hover:bg-surface-container transition-colors whitespace-nowrap shrink-0 w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Calculators</span>
        </button>
      </div>

      <article className="bg-surface-container-lowest border border-surface-variant rounded-xl shadow-[0px_4px_20px_rgba(26,43,60,0.04)] p-6 md:p-8 space-y-6 text-sm md:text-base text-on-surface leading-relaxed">
        <div className="flex items-start gap-3 pb-5 border-b border-surface-variant">
          <ShieldCheck className="w-5 h-5 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-on-surface-variant">
            FinCalc respects your financial privacy. All interest, EMI, Fixed Deposit, Bank Savings,
            and SIP calculations run directly inside your browser—FinCalc does not collect, sell,
            or store your personal financial figures on external calculation servers.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-primary">
            1. Google AdSense &amp; Third-Party Advertising Cookies
          </h2>
          <p className="text-on-surface-variant">
            FinCalc uses <strong>Google AdSense</strong> (Publisher ID:{' '}
            <code className="font-mono text-xs bg-surface px-1.5 py-0.5 rounded border border-surface-variant">
              ca-pub-3867268340363618
            </code>
            ) to serve advertisements and keep our financial calculators free for all users.
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-on-surface-variant">
            <li>
              Third-party vendors, including Google, use cookies to serve ads based on your prior
              visits to FinCalc or other websites.
            </li>
            <li>
              Google&apos;s use of advertising cookies enables it and its partners to serve ads to
              you based on your visit to FinCalc and/or other sites on the Internet.
            </li>
            <li>
              Users may opt out of personalized advertising at any time by visiting{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-secondary font-medium hover:underline inline-flex items-center gap-1"
              >
                <span>Google Ads Settings</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>{' '}
              or opt out of third-party vendor cookie use via{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-secondary font-medium hover:underline inline-flex items-center gap-1"
              >
                <span>AboutAds Choices</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              .
            </li>
            <li>
              You can review how Google uses information from sites that use its services at{' '}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                target="_blank"
                rel="noopener noreferrer"
                className="text-secondary font-medium hover:underline inline-flex items-center gap-1"
              >
                <span>Google Partner Sites Policy</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              .
            </li>
          </ul>
        </div>

        <div className="space-y-2 pt-4 border-t border-surface-variant">
          <h2 className="font-display text-lg font-semibold text-primary">
            2. Sponsored Financial Offers &amp; Rate Simulations
          </h2>
          <p className="text-on-surface-variant">
            Promotional partner cards displayed within sections labeled{' '}
            <strong>Advertisement · Sponsored Financial Partners</strong> represent illustrative
            financial rates and offers. Clicking &quot;Simulate&quot; pre-fills that advertised rate
            into the matching FinCalc calculator purely for comparison and does not transmit your
            inputs to any lender or financial institution.
          </p>
        </div>

        <div className="space-y-2 pt-4 border-t border-surface-variant">
          <h2 className="font-display text-lg font-semibold text-primary">
            3. Google Sign-In &amp; Google Drive Integration
          </h2>
          <p className="text-on-surface-variant">
            Connecting your Google account is strictly optional. When you sign in to use the{' '}
            <strong>Drive</strong> workspace or click <strong>Save to Google Drive</strong>, FinCalc
            requests OAuth permission solely to list, upload, download, rename, or delete PDF
            reports inside your own Google Drive at your explicit request. FinCalc adheres to the
            Google API Services User Data Policy, including Limited Use requirements.
          </p>
        </div>

        <div className="space-y-2 pt-4 border-t border-surface-variant">
          <h2 className="font-display text-lg font-semibold text-primary">
            4. Local Browser Storage &amp; Analytics
          </h2>
          <p className="text-on-surface-variant">
            FinCalc stores minimal non-personal preferences in your browser&apos;s{' '}
            <code className="font-mono text-xs bg-surface px-1.5 py-0.5 rounded border border-surface-variant">
              localStorage
            </code>{' '}
            (such as your last selected calculator tab) so you can resume where you left off. You
            may clear browser cookies and local storage anytime through your browser settings.
          </p>
        </div>

        <div className="space-y-2 pt-4 border-t border-surface-variant">
          <h2 className="font-display text-lg font-semibold text-primary">
            5. Contact &amp; Privacy Inquiries
          </h2>
          <p className="text-on-surface-variant">
            If you have questions about this Privacy Policy, advertising practices, or data
            handling on FinCalc, contact the site administrator at{' '}
            <a
              href="mailto:sahgyanendra45@gmail.com"
              className="text-primary font-semibold hover:underline"
            >
              sahgyanendra45@gmail.com
            </a>
            .
          </p>
        </div>
      </article>
    </section>
  );
};
