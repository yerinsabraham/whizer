'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { 
  initializePaystackPayment, 
  PaystackResponse, 
  validatePaymentAmount, 
  generateClientReference 
} from '@/services/paystack-client';
import { updateUserBalance, getUserWallet, formatCurrency, WalletData } from '@/services/wallet';

const QUICK_AMOUNTS = [1000, 2500, 5000, 10000, 25000, 50000];

export default function TopUpPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [amount, setAmount] = useState<string>('');
  const [customAmount, setCustomAmount] = useState<string>('');
  const [selectedQuickAmount, setSelectedQuickAmount] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string>('');
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);

  const paystackPublicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;

  // Load wallet data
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
      } catch (err) {
        console.error('Failed to load wallet:', err);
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
  }, [user?.uid]);

  const handleQuickAmountSelect = useCallback((quickAmount: number) => {
    setSelectedQuickAmount(quickAmount);
    setAmount(quickAmount.toString());
    setCustomAmount('');
    setError('');
  }, []);

  const handleCustomAmountChange = useCallback((value: string) => {
    setCustomAmount(value);
    setAmount(value);
    setSelectedQuickAmount(null);
    setError('');
  }, []);

  const handlePayment = useCallback(async () => {
    if (!user || !paystackPublicKey || !walletData) {
      setError('Payment configuration error');
      return;
    }

    const amountValue = parseFloat(amount);
    const validation = validatePaymentAmount(amountValue);
    
    if (!validation.valid) {
      setError(validation.message || 'Invalid amount');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const reference = generateClientReference('topup');
      const amountInKobo = Math.round(amountValue * 100);

      const success = await initializePaystackPayment({
        key: paystackPublicKey,
        email: user.email || '',
        amount: amountInKobo,
        reference: reference,
        metadata: {
          userId: user.uid,
          description: `Wallet top-up: ₦${amountValue.toLocaleString()}`,
          type: 'wallet_topup'
        },
        onSuccess: async (response: PaystackResponse) => {
          console.log('Payment successful:', response);
          try {
            // Update wallet balance in Firestore
            const newBalance = walletData.balance + amountValue;
            await updateUserBalance(user.uid, newBalance, {
              amount: amountValue,
              type: 'credit',
              date: new Date().toISOString(),
              description: `Wallet top-up via Paystack`
            });

            // Navigate back to home with success message
            router.push('/home?payment=success');
          } catch (updateError) {
            console.error('Failed to update balance:', updateError);
            setError('Payment successful but failed to update balance. Please contact support.');
          } finally {
            setIsProcessing(false);
          }
        },
        onCancel: () => {
          setIsProcessing(false);
        },
        onClose: () => {
          setIsProcessing(false);
        }
      });

      if (!success) {
        throw new Error('Failed to initialize payment');
      }
    } catch (err: unknown) {
      console.error('Payment error:', err);
      setError(err instanceof Error ? err.message : 'Payment initialization failed');
      setIsProcessing(false);
    }
  }, [user, amount, paystackPublicKey, walletData, router]);

  const isAmountValid = amount && parseFloat(amount) >= 1 && parseFloat(amount) <= 5000000;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0C0C10] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#56E5A4] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!walletData) {
    return (
      <div className="min-h-screen bg-[#0C0C10] flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 mb-4">Failed to load wallet data</div>
          <button
            onClick={() => router.push('/home')}
            className="text-[#56E5A4] hover:underline"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0C0C10] text-white">
      {/* Header */}
      <div className="sticky top-0 bg-[#0C0C10] border-b border-[rgba(255,255,255,0.1)] px-4 py-4 z-10">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/home')}
            disabled={isProcessing}
            className="w-10 h-10 rounded-full bg-[rgba(255,255,255,0.1)] flex items-center justify-center hover:bg-[rgba(255,255,255,0.15)] transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-bold">Top Up Wallet</h1>
        </div>
      </div>

      <div className="p-6 max-w-md mx-auto">
        {/* Current Balance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-6 bg-gradient-to-r from-[rgba(86,229,164,0.1)] to-[rgba(59,196,125,0.1)] border border-[rgba(86,229,164,0.2)] rounded-2xl"
        >
          <div className="text-center">
            <p className="text-sm text-[rgba(255,255,255,0.6)] mb-2">Current Balance</p>
            <p className="text-3xl font-bold text-[#56E5A4]">
              {formatCurrency(walletData.balance, walletData.currency)}
            </p>
          </div>
        </motion.div>

        {/* Quick Amount Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Quick Select</h3>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_AMOUNTS.map((quickAmount) => (
              <button
                key={quickAmount}
                onClick={() => {
                  if (!isProcessing) {
                    handleQuickAmountSelect(quickAmount);
                  }
                }}
                disabled={isProcessing}
                className={`py-4 px-4 text-base font-medium rounded-xl transition-all disabled:opacity-50 ${
                  selectedQuickAmount === quickAmount
                    ? 'bg-[#56E5A4] text-[#0C0C10] shadow-lg scale-105'
                    : 'bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)] text-white hover:bg-[rgba(255,255,255,0.12)] hover:border-[rgba(255,255,255,0.2)]'
                }`}
              >
                ₦{quickAmount.toLocaleString()}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Custom Amount Input */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Or Enter Custom Amount</h3>
          <div className="relative">
            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[rgba(255,255,255,0.6)] text-lg">₦</span>
            <input
              type="number"
              value={customAmount}
              onChange={(e) => handleCustomAmountChange(e.target.value)}
              placeholder="0.00"
              disabled={isProcessing}
              className="w-full pl-10 pr-4 py-4 bg-[rgba(255,255,255,0.08)] border border-[rgba(255,255,255,0.1)] rounded-xl text-white placeholder-[rgba(255,255,255,0.4)] focus:border-[#56E5A4] focus:outline-none disabled:opacity-50 text-lg"
              min="1"
              max="5000000"
              step="0.01"
            />
          </div>
          <p className="text-sm text-[rgba(255,255,255,0.4)] mt-3">
            Minimum: ₦1 • Maximum: ₦5,000,000
          </p>
        </motion.div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl"
          >
            <p className="text-red-400">{error}</p>
          </motion.div>
        )}

        {/* Payment Preview */}
        {isAmountValid && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mb-8 p-6 bg-[rgba(86,229,164,0.1)] border border-[rgba(86,229,164,0.2)] rounded-xl"
          >
            <div className="flex justify-between items-center mb-3">
              <span className="text-[rgba(255,255,255,0.6)]">Amount to Pay</span>
              <span className="text-xl font-bold text-[#56E5A4]">
                ₦{parseFloat(amount).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[rgba(255,255,255,0.6)]">New Balance</span>
              <span className="text-lg font-semibold text-white">
                ₦{(walletData.balance + parseFloat(amount)).toLocaleString()}
              </span>
            </div>
          </motion.div>
        )}

        {/* Payment Button */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          onClick={handlePayment}
          disabled={!isAmountValid || isProcessing}
          className="w-full py-4 bg-gradient-to-r from-[#56E5A4] to-[#3BC47D] text-[#0C0C10] font-bold text-lg rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:from-[#3BC47D] hover:to-[#2BA968] transition-all flex items-center justify-center gap-3 shadow-lg"
        >
          {isProcessing ? (
            <>
              <div className="w-5 h-5 border-2 border-[#0C0C10] border-t-transparent rounded-full animate-spin"></div>
              Processing...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              Pay with Paystack
            </>
          )}
        </motion.button>

        {/* Payment Methods */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 pt-6 border-t border-[rgba(255,255,255,0.1)] text-center"
        >
          <p className="text-sm text-[rgba(255,255,255,0.4)] mb-3">Secure payment powered by</p>
          <div className="flex justify-center items-center gap-2">
            <span className="text-lg font-bold text-[#56E5A4]">Paystack</span>
          </div>
          <div className="flex justify-center items-center gap-4 mt-2 text-xs text-[rgba(255,255,255,0.4)]">
            <span>• Card</span>
            <span>• Bank Transfer</span>
            <span>• USSD</span>
            <span>• QR Code</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}