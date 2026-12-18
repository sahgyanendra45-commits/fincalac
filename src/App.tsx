/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { SimpleInterestCalculator } from './components/SimpleInterestCalculator';
import { CompoundInterestCalculator } from './components/CompoundInterestCalculator';
import { EmiCalculator } from './components/EmiCalculator';
import { FdCalculator } from './components/FdCalculator';
import { BankInterestCalculator } from './components/BankInterestCalculator';
import { SipCalculator } from './components/SipCalculator';
import { GoogleDriveWorkspace } from './components/GoogleDriveWorkspace';
import { AdBanner } from './components/AdBanner';
import { InterestGuideSection } from './components/InterestGuideSection';
import { UrlAndSearchBar } from './components/UrlAndSearchBar';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { Footer } from './components/Footer';
import type { CalculatorOnlyTabId, CalculatorTabId } from './types/calculator';
import { clearAccessToken, googleSignIn, initAuth, logout } from './services/googleAuth';
import { DriveApiError, uploadFileToDrive } from './services/googleDrive';
import { createPdfBlob, type PdfReportData } from './utils/pdfReport';
import { applyTabSeo, getTabFromLocation, syncUrlForTab } from './utils/seo';

export default function App() {
  const [activeTab, setActiveTab] = useState<CalculatorTabId>(getTabFromLocation);

  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [driveBanner, setDriveBanner] = useState<string | null>(null);
  const [presetRates, setPresetRates] = useState<
    Partial<Record<CalculatorOnlyTabId, { rate: number; nonce: number }>>
  >({});

  useEffect(() => {
    syncUrlForTab(activeTab, true);
    applyTabSeo(activeTab);
  }, [activeTab]);

  useEffect(() => {
    const onRouteChange = () => {
      setActiveTab(getTabFromLocation());
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        setAuthNotice(null);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleSelectTab = useCallback((tab: CalculatorTabId) => {
    setActiveTab(tab);
    setDriveBanner(null);
    syncUrlForTab(tab, false);
    try {
      window.localStorage.setItem('fincalc_active_tab', tab);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const handleLogin = useCallback(async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
  }, []);

  const handleSessionExpired = useCallback(() => {
    clearAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice('Your Google Drive session expired. Please sign in again.');
  }, []);

  const handleSaveReportToDrive = useCallback(
    async (report: PdfReportData): Promise<boolean> => {
      if (!token || needsAuth) {
        setAuthNotice('Sign in with Google to save reports directly to Google Drive.');
        handleSelectTab('drive');
        return false;
      }

      try {
        const blob = createPdfBlob(report);
        const uploaded = await uploadFileToDrive(token, {
          name: report.filename,
          mimeType: 'application/pdf',
          content: blob,
          description: `${report.title} — ${report.subtitle}`,
          isFinCalcReport: true,
        });
        setDriveBanner(`Saved "${uploaded.name}" to your Google Drive.`);
        return true;
      } catch (err) {
        if (err instanceof DriveApiError && err.status === 401) {
          handleSessionExpired();
          handleSelectTab('drive');
        } else {
          setDriveBanner(
            err instanceof Error ? err.message : 'Unable to upload report to Google Drive.'
          );
        }
        return false;
      }
    },
    [token, needsAuth, handleSelectTab, handleSessionExpired]
  );

  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col pt-16 pb-24 md:pb-10 antialiased">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        needsAuth={needsAuth}
        isSigningIn={isLoggingIn}
        user={user}
        onSignIn={() => void handleLogin()}
        onSignOut={() => void handleLogout()}
      />

      <main className="flex-grow w-full max-w-[1200px] mx-auto px-4 md:px-10 py-6">
        <UrlAndSearchBar activeTab={activeTab} onSelectTab={handleSelectTab} />

        {driveBanner && activeTab !== 'drive' && (
          <div
            role="status"
            className="mb-6 px-4 py-3 rounded-lg bg-secondary-container/30 border border-secondary/20 text-sm font-medium text-primary flex items-center justify-between gap-4"
          >
            <span>{driveBanner}</span>
            <button
              type="button"
              onClick={() => handleSelectTab('drive')}
              className="text-xs font-semibold text-secondary hover:underline whitespace-nowrap shrink-0"
            >
              Open Drive
            </button>
          </div>
        )}

        {activeTab === 'simple' && (
          <SimpleInterestCalculator presetRate={presetRates.simple ?? null} />
        )}
        {activeTab === 'compound' && (
          <CompoundInterestCalculator
            onSaveToDrive={handleSaveReportToDrive}
            presetRate={presetRates.compound ?? null}
          />
        )}
        {activeTab === 'emi' && <EmiCalculator presetRate={presetRates.emi ?? null} />}
        {activeTab === 'fd' && <FdCalculator presetRate={presetRates.fd ?? null} />}
        {activeTab === 'bank' && (
          <BankInterestCalculator presetRate={presetRates.bank ?? null} />
        )}
        {activeTab === 'sip' && (
          <SipCalculator
            onSaveToDrive={handleSaveReportToDrive}
            presetRate={presetRates.sip ?? null}
          />
        )}
        {activeTab === 'drive' && (
          <GoogleDriveWorkspace
            isCheckingAuth={isCheckingAuth}
            needsAuth={needsAuth}
            user={user}
            accessToken={token}
            isSigningIn={isLoggingIn}
            authNotice={authNotice}
            onSignIn={() => void handleLogin()}
            onSignOut={() => void handleLogout()}
            onSessionExpired={handleSessionExpired}
          />
        )}

        {activeTab === 'privacy' && (
          <PrivacyPolicyPage
            onBackToCalculators={() => {
              handleSelectTab('simple');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab !== 'privacy' && (
          <>
            <AdBanner
              activeTab={activeTab}
              className="mt-8"
              format="horizontal"
              onOpenPrivacyPolicy={() => {
                handleSelectTab('privacy');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSimulateRate={(targetTab, rate) => {
                setPresetRates((prev) => ({
                  ...prev,
                  [targetTab]: { rate, nonce: Date.now() },
                }));
                handleSelectTab(targetTab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            <InterestGuideSection />
          </>
        )}

        <Footer onSelectTab={handleSelectTab} />
      </main>
    </div>
  );
}
