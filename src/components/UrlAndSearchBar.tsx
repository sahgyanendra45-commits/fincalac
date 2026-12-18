import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Globe, Search } from 'lucide-react';
import type { CalculatorTabId } from '../types/calculator';
import { ALL_TAB_SEO, TAB_SEO } from '../utils/seo';

interface UrlAndSearchBarProps {
  activeTab: CalculatorTabId;
  onSelectTab: (tab: CalculatorTabId) => void;
}

export const UrlAndSearchBar: React.FC<UrlAndSearchBarProps> = ({ activeTab, onSelectTab }) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  const currentMeta = TAB_SEO[activeTab] || TAB_SEO.simple;
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://ais-pre-7aid44x3gptdealttwsisx-1042929044234.asia-east1.run.app';
  const fullUrl = `${origin}${currentMeta.slug}`;

  const matches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_TAB_SEO;
    return ALL_TAB_SEO.filter(
      (item) =>
        item.shortLabel.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q))
    );
  }, [searchQuery]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matches.length > 0) {
      onSelectTab(matches[0].id);
      setSearchQuery('');
      setIsFocused(false);
    }
  };

  return (
    <section
      aria-label="Page URL and calculator search"
      className="mb-6 bg-surface-container-lowest border border-surface-variant rounded-xl px-4 py-3 shadow-[0px_4px_20px_rgba(26,43,60,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
    >
      {/* Left: Visible Shareable Canonical URL */}
      <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0 bg-surface rounded-lg border border-surface-variant px-3 py-1.5 flex-1 lg:max-w-[540px]">
          <Globe className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1 flex items-center gap-1.5 text-xs font-mono truncate">
            <span className="text-on-surface-variant truncate hidden sm:inline">{origin}</span>
            <span className="text-primary font-semibold truncate">{currentMeta.slug}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCopyUrl()}
          aria-label="Copy strong page URL"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-primary hover:bg-surface-container transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {copiedUrl ? (
            <>
              <Check className="w-3.5 h-3.5 text-secondary" />
              <span>Copied URL</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-on-surface-variant" />
              <span>Copy URL</span>
            </>
          )}
        </button>
      </div>

      {/* Right: Quick Calculator Search */}
      <form
        onSubmit={handleSearchSubmit}
        className="relative w-full lg:w-72 shrink-0"
        role="search"
      >
        <label htmlFor="fincalc-top-search" className="sr-only">
          Search calculators
        </label>
        <Search
          className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id="fincalc-top-search"
          type="search"
          value={searchQuery}
          onFocus={() => setIsFocused(true)}
          onBlur={() => window.setTimeout(() => setIsFocused(false), 160)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsFocused(true);
          }}
          placeholder="Search calculators (EMI, FD, SIP...)"
          className="w-full pl-9 pr-3 py-1.5 bg-surface rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary text-xs text-on-surface placeholder:text-on-surface-variant outline-none transition-colors"
        />

        {isFocused && (
          <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-surface-container-lowest border border-surface-variant rounded-xl shadow-lg overflow-hidden">
            {matches.length > 0 ? (
              <ul className="divide-y divide-surface-variant max-h-64 overflow-y-auto">
                {matches.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onSelectTab(item.id);
                        setSearchQuery('');
                        setIsFocused(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-surface-container-low flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-primary truncate">
                          {item.shortLabel}
                        </span>
                        <span className="block text-[11px] font-mono text-on-surface-variant truncate">
                          {item.slug}
                        </span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-secondary shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-3.5 py-3 text-xs text-on-surface-variant">
                No matching calculator found. Try &quot;Simple&quot;, &quot;EMI&quot;, or
                &quot;SIP&quot;.
              </div>
            )}
          </div>
        )}
      </form>
    </section>
  );
};
