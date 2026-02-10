import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface WalletData {
  balance: number;
  currency: string;
  lastTransaction?: {
    amount: number;
    type: 'credit' | 'debit';
    date: string;
    description: string;
  };
  monthlySpending: number;
  updatedAt: string;
}

/**
 * Get user wallet data from Firestore
 */
export async function getUserWallet(userId: string): Promise<WalletData | null> {
  try {
    const walletDoc = await getDoc(doc(db, 'users', userId));
    if (walletDoc.exists()) {
      const userData = walletDoc.data();
      return {
        balance: userData.balance || 0,
        currency: userData.currency || 'NGN',
        lastTransaction: userData.lastTransaction,
        monthlySpending: userData.monthlySpending || 0,
        updatedAt: userData.updatedAt || new Date().toISOString()
      };
    }
    return null;
  } catch (error) {
    console.error('Failed to get wallet data:', error);
    return null;
  }
}

/**
 * Update user wallet balance
 */
export async function updateUserBalance(
  userId: string, 
  newBalance: number, 
  transaction?: WalletData['lastTransaction']
): Promise<void> {
  try {
    const updateData: Partial<WalletData> = {
      balance: newBalance,
      updatedAt: new Date().toISOString()
    };

    if (transaction) {
      updateData.lastTransaction = transaction;
    }

    await setDoc(doc(db, 'users', userId), updateData, { merge: true });
  } catch (error) {
    console.error('Failed to update wallet balance:', error);
    throw new Error('Failed to update wallet balance');
  }
}

/**
 * Initialize wallet with demo balance for new KYC approved users
 */
export async function initializeDemoWallet(userId: string): Promise<void> {
  try {
    const demoWalletData: Partial<WalletData> = {
      balance: 24869, // Demo balance
      currency: 'NGN',
      monthlySpending: 45200,
      lastTransaction: {
        amount: 5000,
        type: 'credit',
        date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        description: 'Demo wallet funding'
      },
      updatedAt: new Date().toISOString()
    };

    await setDoc(doc(db, 'users', userId), demoWalletData, { merge: true });
  } catch (error) {
    console.error('Failed to initialize demo wallet:', error);
    throw new Error('Failed to initialize wallet');
  }
}

/**
 * Format currency amount
 */
export function formatCurrency(amount: number, currency: string = 'NGN'): string {
  const symbol = currency === 'NGN' ? '₦' : currency;
  return `${symbol}${amount.toLocaleString()}`;
}

/**
 * Format time ago
 */
export function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) {
    const diffMins = Math.floor(diffMs / (1000 * 60));
    return `${diffMins} min${diffMins !== 1 ? 's' : ''} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  } else {
    return date.toLocaleDateString();
  }
}