"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { getUserWallet, formatCurrency, formatTimeAgo, WalletData } from "@/services/wallet";

export default function BalanceCard() {
  const { user } = useAuth();
  const router = useRouter();
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadWallet() {
      if (!user?.uid) {
        setLoading(false);
        return;
      }

      try {
        const wallet = await getUserWallet(user.uid);
        if (wallet) {
          setWalletData(wallet);
        } else {
          // Default values if no wallet data exists yet
          setWalletData({
            balance: 0,
            currency: 'NGN',
            monthlySpending: 0,
            updatedAt: new Date().toISOString()
          });
        }
        setError(null);
      } catch (err) {
        console.error('Failed to load wallet:', err);
        setError('Failed to load balance');
        // Fallback to demo data
        setWalletData({
          balance: 24869,
          currency: 'NGN',
          monthlySpending: 45200,
          lastTransaction: {
            amount: 5000,
            type: 'credit',
            date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            description: 'Demo wallet funding'
          },
          updatedAt: new Date().toISOString()
        });
      } finally {
        setLoading(false);
      }
    }

    loadWallet();

    // Listen for balance updates from transfers
    const handleBalanceUpdate = () => {
      loadWallet();
    };

    window.addEventListener('balanceUpdate', handleBalanceUpdate);

    return () => {
      window.removeEventListener('balanceUpdate', handleBalanceUpdate);
    };
  }, [user?.uid]);


  if (loading) {
    return (
      <div className="bg-gradient-to-br from-[rgba(255,255,255,0.08)] to-[rgba(0,0,0,0.4)] border border-[rgba(86,229,164,0.25)] rounded-xl md:rounded-2xl p-4 md:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[rgba(255,255,255,0.5)] font-semibold mb-2">
              Available Balance
            </p>
            <div className="h-8 w-32 bg-[rgba(255,255,255,0.1)] rounded animate-pulse"></div>
          </div>
          <div className="w-10 h-10 rounded-full bg-[rgba(255,255,255,0.1)] animate-pulse"></div>
        </div>
        <div className="mt-4 md:mt-6 pt-3 md:pt-4 border-t border-[rgba(255,255,255,0.08)]">
          <div className="flex gap-4 md:gap-6">
            <div className="w-20 h-8 bg-[rgba(255,255,255,0.1)] rounded animate-pulse"></div>
            <div className="w-20 h-8 bg-[rgba(255,255,255,0.1)] rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gradient-to-br from-[rgba(255,255,255,0.08)] to-[rgba(0,0,0,0.4)] border border-[rgba(239,68,68,0.25)] rounded-xl md:rounded-2xl p-4 md:p-6">
        <div className="flex items-center gap-3">
          <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!walletData) {
    return null;
  }

  const currencySymbol = walletData.currency === 'NGN' ? '₦' : walletData.currency;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-gradient-to-br from-[rgba(255,255,255,0.08)] to-[rgba(0,0,0,0.4)] border border-[rgba(86,229,164,0.25)] rounded-xl md:rounded-2xl p-4 md:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-xl"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-[rgba(255,255,255,0.5)] font-semibold mb-2">
            Available Balance
          </p>
          <motion.h2 
            key={walletData.balance}
            initial={{ scale: 1.05 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.2 }}
            className="text-2xl md:text-3xl lg:text-4xl font-bold text-white"
          >
            {formatCurrency(walletData.balance, walletData.currency)}
            <span className="text-xs md:text-sm text-[rgba(255,255,255,0.4)] ml-1">.00</span>
          </motion.h2>
          {walletData.balance > 0 && (
            <p className="text-xs text-[rgba(86,229,164,1)] mt-1 flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              KYC Verified - Demo Balance Active
            </p>
          )}
        </div>
        
        {/* Top Up Button */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => router.push('/topup')}
            className="px-4 py-2 bg-gradient-to-r from-[#56E5A4] to-[#3BC47D] text-[#0C0C10] text-sm font-semibold rounded-lg hover:from-[#3BC47D] hover:to-[#2BA968] transition-all shadow-lg flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Top Up
          </button>
          
          {/* Balance icon */}
          <div className="w-10 h-10 rounded-full bg-[rgba(86,229,164,0.12)] border border-[rgba(86,229,164,0.2)] flex items-center justify-center mx-auto">
            <svg className="w-5 h-5 text-[#56E5A4]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
            </svg>
          </div>
        </div>
      </div>

      {/* Quick stats */}
      <div className="mt-4 md:mt-6 pt-3 md:pt-4 border-t border-[rgba(255,255,255,0.08)] flex gap-4 md:gap-6">
        <div>
          <p className="text-xs text-[rgba(255,255,255,0.4)]">This month</p>
          <p className="text-sm font-semibold text-white mt-0.5">
            {formatCurrency(walletData.monthlySpending, walletData.currency)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[rgba(255,255,255,0.4)]">Last transfer</p>
          <p className="text-sm font-semibold text-white mt-0.5">
            {walletData.lastTransaction 
              ? formatTimeAgo(walletData.lastTransaction.date)
              : 'No transactions yet'
            }
          </p>
        </div>
      </div>


    </motion.div>
  );
}
