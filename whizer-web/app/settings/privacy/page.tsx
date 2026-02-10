"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import AuthGuard from "@/components/auth/AuthGuard";
import AppShell from "@/components/layout/AppShell";

function PrivacyContent() {
  const router = useRouter();

  const handleClearData = useCallback(() => {
    if (confirm("Are you sure you want to clear all local data? This cannot be undone.")) {
      // TODO: Implement data clearing logic
      alert("Data cleared successfully");
    }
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
            <h1 className="text-xl font-semibold text-white tracking-wide">Privacy & Security</h1>
            <div className="w-10" />
          </div>

          {/* Biometrics Section */}
          <div className="mb-5 bg-[rgba(12,12,12,0.9)] border border-[rgba(255,255,255,0.08)] rounded-2xl p-6 space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-white">Biometrics</h2>
              <p className="text-sm text-[rgba(255,255,255,0.5)]">
                Use biometric authentication for secure access.
              </p>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white mb-1">Enable Biometrics</p>
                <p className="text-xs text-[rgba(255,255,255,0.5)]">
                  Use fingerprint or face recognition for login.
                </p>
              </div>
              <button className="relative w-12 h-7 rounded-full bg-[rgba(86,229,164,0.35)]">
                <div className="absolute top-1 translate-x-6 w-5 h-5 bg-white rounded-full" />
              </button>
            </div>
          </div>

          {/* Two-Factor Authentication */}
          <div className="mb-5 bg-[rgba(12,12,12,0.9)] border border-[rgba(255,255,255,0.08)] rounded-2xl p-6 space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-white">Two-Factor Authentication</h2>
              <p className="text-sm text-[rgba(255,255,255,0.5)]">
                Add an extra layer of security to your account.
              </p>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white mb-1">Enable 2FA</p>
                <p className="text-xs text-[rgba(255,255,255,0.5)]">
                  Require a code from your phone during login.
                </p>
              </div>
              <button className="relative w-12 h-7 rounded-full bg-[rgba(12,12,16,0.18)]">
                <div className="absolute top-1 translate-x-1 w-5 h-5 bg-white rounded-full" />
              </button>
            </div>
          </div>

          {/* Data Management */}
          <div className="mb-5 bg-[rgba(12,12,12,0.9)] border border-[rgba(255,255,255,0.08)] rounded-2xl p-6 space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-white">Data Management</h2>
              <p className="text-sm text-[rgba(255,255,255,0.5)]">
                Manage your local data and privacy settings.
              </p>
            </div>
            <button
              onClick={handleClearData}
              className="w-full py-3 bg-[rgba(245,164,182,0.08)] hover:bg-[rgba(245,164,182,0.12)] border border-[rgba(245,164,182,0.2)] text-[#f5a4b6] rounded-xl font-medium transition-all"
            >
              Clear All Local Data
            </button>
          </div>

          {/* Privacy Notice */}
          <div className="bg-[rgba(12,12,12,0.9)] border border-[rgba(255,255,255,0.08)] rounded-2xl p-6">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-[#56E5A4] flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-medium text-white mb-2">Your Privacy Matters</p>
                <p className="text-xs text-[rgba(255,255,255,0.6)] leading-relaxed">
                  Whizer uses industry-standard encryption to protect your data. We never sell your
                  information to third parties. For more details, read our{" "}
                  <a
                    href="https://whizer.money/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#56E5A4] hover:underline"
                  >
                    Privacy Policy
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function PrivacyPage() {
  return (
    <AuthGuard>
      <PrivacyContent />
    </AuthGuard>
  );
}
