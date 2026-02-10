"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import AuthGuard from "@/components/auth/AuthGuard";
import AppShell from "@/components/layout/AppShell";

type ThemeMode = "light" | "dark";
type WakeWord = "hey-whizer" | "whizer" | "none";

const WAKE_WORD_OPTIONS: Array<{ id: WakeWord; label: string }> = [
  { id: "hey-whizer", label: "Hey Whizer" },
  { id: "whizer", label: "Whizer" },
  { id: "none", label: "None" },
];

function SettingsContent() {
  const router = useRouter();
  const [themeMode, setThemeMode] = useState<ThemeMode>("dark");
  const [wakeWord, setWakeWord] = useState<WakeWord>("hey-whizer");
  const [showToast, setShowToast] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);

  const handleToggleTheme = useCallback(() => {
    setThemeMode((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const handleWakeWordChange = useCallback((option: WakeWord) => {
    if (option === wakeWord) return;
    setWakeWord(option);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2200);
  }, [wakeWord]);

  const handleNavigatePrivacy = useCallback(() => {
    // TODO: Create privacy page
    router.push("/settings/privacy/");
  }, [router]);

  const openAbout = useCallback(() => {
    setShowAboutModal(true);
  }, []);

  const closeAbout = useCallback(() => {
    setShowAboutModal(false);
  }, []);

  return (
    <AppShell>
      <div className="flex-1 overflow-y-auto pb-16 lg:pb-0">
        <div className="max-w-3xl mx-auto px-4 py-8 md:px-6 md:py-12">
          {/* Header */}
          <div className="flex items-center justify-between mb-10">
            <button
              onClick={() => router.back()}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.08)] transition-colors"
            >
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-xl font-semibold text-white tracking-wide">Settings</h1>
            <div className="w-10" />
          </div>

          {/* Appearance Section */}
          <div className="bg-[rgba(255,255,255,0.04)] backdrop-blur-xl border border-[rgba(192,192,192,0.1)] rounded-2xl overflow-hidden animate-in slide-in-from-right duration-300">
            <div className="px-6 py-4 border-b border-[rgba(255,255,255,0.05)]">
              <h2 className="text-lg font-semibold text-white">Appearance</h2>
              <p className="text-sm text-[rgba(255,255,255,0.5)] mt-0.5">Customize your visual experience</p>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[rgba(255,255,255,0.06)] flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-base font-medium text-white">Dark Mode</p>
                    <p className="text-sm text-[rgba(255,255,255,0.5)]">
                      {themeMode === "dark"
                        ? "Whizer's signature dark theme"
                        : "Switch to light theme"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleToggleTheme}
                  className={`relative w-12 h-7 rounded-full transition-colors ${
                    themeMode === "dark"
                      ? "bg-[#56E5A4]"
                      : "bg-[rgba(255,255,255,0.15)]"
                  }`}
                >
                  <div
                    className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-transform ${
                      themeMode === "dark" ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Voice Settings Section */}
          <div className="bg-[rgba(255,255,255,0.04)] backdrop-blur-xl border border-[rgba(192,192,192,0.1)] rounded-2xl overflow-hidden animate-in slide-in-from-right delay-75 duration-300">
            <div className="px-6 py-4 border-b border-[rgba(255,255,255,0.05)]">
              <h2 className="text-lg font-semibold text-white">Voice Settings</h2>
              <p className="text-sm text-[rgba(255,255,255,0.5)] mt-0.5">Configure voice commands and wake words</p>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm font-medium text-white mb-3">Wake Word</p>
                <div className="relative bg-[rgba(255,255,255,0.06)] rounded-xl p-1 flex">
                  {/* Active Indicator */}
                  <div
                    className="absolute top-1 bottom-1 bg-[#56E5A4] rounded-lg transition-all duration-300"
                    style={{
                      width: `${100 / WAKE_WORD_OPTIONS.length}%`,
                      left: `${
                        (WAKE_WORD_OPTIONS.findIndex((opt) => opt.id === wakeWord) * 100) /
                        WAKE_WORD_OPTIONS.length
                      }%`,
                    }}
                  />
                  {WAKE_WORD_OPTIONS.map((option) => {
                    const isActive = option.id === wakeWord;
                    return (
                      <button
                        key={option.id}
                        onClick={() => handleWakeWordChange(option.id)}
                        className={`relative flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors z-10 ${
                          isActive ? "text-[#0C0C10]" : "text-[rgba(255,255,255,0.6)]"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Account & Privacy Section */}
          <div className="bg-[rgba(255,255,255,0.04)] backdrop-blur-xl border border-[rgba(192,192,192,0.1)] rounded-2xl overflow-hidden animate-in slide-in-from-right delay-150 duration-300">
            <div className="px-6 py-4 border-b border-[rgba(255,255,255,0.05)]">
              <h2 className="text-lg font-semibold text-white">Account & Privacy</h2>
              <p className="text-sm text-[rgba(255,255,255,0.5)] mt-0.5">Manage your account security and privacy</p>
            </div>
            <div className="divide-y divide-[rgba(255,255,255,0.05)]">
              {/* Contacts */}
              <button
                onClick={() => router.push('/contacts')}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[rgba(255,255,255,0.02)] transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-[rgba(255,255,255,0.06)] flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-base font-medium text-white">Contacts</p>
                  <p className="text-sm text-[rgba(255,255,255,0.5)] mt-0.5">
                    Manage your saved payment contacts
                  </p>
                </div>
                <svg className="w-5 h-5 text-[rgba(255,255,255,0.3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>

              {/* Privacy & Security */}
              <button
                onClick={handleNavigatePrivacy}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[rgba(255,255,255,0.02)] transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-[rgba(255,255,255,0.06)] flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-base font-medium text-white">Privacy & Security</p>
                  <p className="text-sm text-[rgba(255,255,255,0.5)] mt-0.5">
                    Biometrics, 2FA, and data management
                  </p>
                </div>
                <svg className="w-5 h-5 text-[rgba(255,255,255,0.3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>

              {/* About Whizer */}
              <button
                onClick={openAbout}
                className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[rgba(255,255,255,0.02)] transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-[rgba(255,255,255,0.06)] flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-base font-medium text-white">About Whizer</p>
                  <p className="text-sm text-[rgba(255,255,255,0.5)] mt-0.5">
                    Version 1.0.0 • Terms • Privacy Policy
                  </p>
                </div>
                <svg className="w-5 h-5 text-[rgba(255,255,255,0.3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-3 duration-200">
          <div className="bg-[rgba(12,12,16,0.95)] backdrop-blur-2xl border border-[rgba(86,229,164,0.25)] rounded-2xl px-5 py-3 flex items-center gap-3 shadow-2xl">
            <svg className="w-4 h-4 text-[#56E5A4]" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="text-sm text-white font-medium">Voice wake word updated.</span>
          </div>
        </div>
      )}

      {/* About Modal */}
      {showAboutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={closeAbout} />
          <div className="relative bg-[rgba(12,12,16,0.98)] backdrop-blur-2xl border border-[rgba(192,192,192,0.15)] rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-300">
            {/* Logo */}
            <div className="flex justify-center mb-4">
              <div className="w-14 h-14 rounded-2xl bg-[rgba(86,229,164,0.12)] border border-[rgba(86,229,164,0.25)] flex items-center justify-center">
                <svg className="w-8 h-8 text-[#56E5A4]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>

            {/* Version */}
            <p className="text-center text-sm text-[rgba(255,255,255,0.5)] mb-2">
              Version 1.0.0
            </p>

            {/* Tagline */}
            <p className="text-center text-base text-white font-medium mb-6">
              Whizer — The AI layer for money movement.
            </p>

            {/* Links */}
            <div className="flex items-center justify-center gap-4 mb-6 text-sm">
              <a
                href="https://whizer.money/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#56E5A4] hover:underline"
              >
                Terms
              </a>
              <span className="text-[rgba(255,255,255,0.2)]">|</span>
              <a
                href="https://whizer.money/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#56E5A4] hover:underline"
              >
                Privacy Policy
              </a>
              <span className="text-[rgba(255,255,255,0.2)]">|</span>
              <a
                href="https://whizer.money"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#56E5A4] hover:underline"
              >
                Website
              </a>
            </div>

            {/* Close Button */}
            <button
              onClick={closeAbout}
              className="w-full py-3 bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)] text-white rounded-xl font-medium transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function SettingsPage() {
  return (
    <AuthGuard>
      <SettingsContent />
    </AuthGuard>
  );
}
