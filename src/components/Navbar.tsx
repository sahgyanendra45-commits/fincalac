import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Banknote,
  Calculator,
  HardDrive,
  Landmark,
  LineChart,
  LogOut,
  PiggyBank,
  TrendingUp,
} from 'lucide-react';
import type { CalculatorTabId } from '../types/calculator';
import { GoogleSignInButton } from './GoogleSignInButton';

interface NavbarProps {
  activeTab: CalculatorTabId;
  onSelectTab: (tab: CalculatorTabId) => void;
  needsAuth: boolean;
  isSigningIn: boolean;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{
  id: CalculatorTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'simple', label: 'Simple', icon: Calculator },
  { id: 'compound', label: 'Compound', icon: TrendingUp },
  { id: 'emi', label: 'EMI', icon: Banknote },
  { id: 'fd', label: 'FD', icon: PiggyBank },
  { id: 'bank', label: 'Bank', icon: Landmark },
  { id: 'sip', label: 'SIP', icon: LineChart },
  { id: 'drive', label: 'Drive', icon: HardDrive },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  needsAuth,
  isSigningIn,
  user,
  onSignIn,
  onSignOut,
}) => {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <>
      {/* Desktop & Mobile TopAppBar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-sm shadow-sm border-b border-surface-variant/60">
        <div className="flex items-center justify-between gap-4 md:gap-8 px-4 md:px-10 h-16 w-full max-w-[1200px] mx-auto">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('simple')}
            className="flex items-center gap-3 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md py-1"
          >
            {!logoFailed ? (
              <img
                src="/src/assets/images/fincalc_logo_1797446159066.jpg"
                alt="FinCalc Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-8 w-8 object-contain rounded-md border border-surface-variant/60"
              />
            ) : (
              <span className="h-8 w-8 rounded-md bg-primary text-on-primary flex items-center justify-center font-bold text-sm">
                FC
              </span>
            )}
            <span className="font-display text-2xl font-bold text-primary tracking-tight whitespace-nowrap shrink-0">
              FinCalc
            </span>
          </button>

          {/* Zone 2: Desktop Nav */}
          <nav aria-label="Calculator navigation" className="hidden md:flex items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'text-primary bg-surface-container font-bold'
                      : 'text-on-surface-variant hover:text-primary hover:bg-surface-container/70'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Google Drive Auth Action */}
          <div className="flex items-center gap-2 shrink-0">
            {needsAuth ? (
              <GoogleSignInButton compact onClick={onSignIn} disabled={isSigningIn} />
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${user?.email || 'Google user'} — Sign out`}
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full border border-outline-variant bg-white text-xs font-semibold text-primary hover:bg-surface-container transition-colors whitespace-nowrap shrink-0"
              >
                <span className="truncate max-w-[120px] hidden sm:inline">
                  {user?.displayName || user?.email || 'Connected'}
                </span>
                <LogOut className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* BottomNavBar (Mobile Only) */}
      <nav
        aria-label="Mobile calculator navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface border-t border-outline-variant shadow-[0px_-4px_20px_rgba(26,43,60,0.05)] pb-safe"
      >
        <div className="flex justify-around items-center h-16 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                  className={`flex flex-col items-center justify-center px-2 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isActive
                    ? 'bg-secondary-container text-on-secondary-container font-bold px-2.5'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className={`text-[10px] leading-3.5 ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
