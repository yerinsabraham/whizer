'use client';

import { auth } from '@/lib/firebase';

export interface TransferBeneficiary {
  name: string;
  accountNumber: string;
  bank: string;
  contactId?: string; // If transfer is to a saved contact
}

export interface TransferRequest {
  amount: number;
  beneficiary: TransferBeneficiary;
  description?: string;
}

export interface TransferResponse {
  success: boolean;
  message: string;
  data?: {
    transactionId: string;
    reference: string;
    amount: number;
    previousBalance: number;
    newBalance: number;
    beneficiary: {
      name: string;
      accountNumber: string;
      bank: string;
    };
    timestamp: string;
  };
  error?: string;
  currentBalance?: number;
  requiredAmount?: number;
}

/**
 * Initiate a money transfer to a bank account
 */
export async function initiateTransfer(
  request: TransferRequest
): Promise<TransferResponse> {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const token = await user.getIdToken();
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/whizer-3d6a5/us-central1/api';

    const response = await fetch(`${API_URL}/transferMoney`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(request),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Transfer failed');
    }

    return data;
  } catch (error) {
    console.error('Transfer error:', error);
    throw error;
  }
}

/**
 * Get user's current balance
 */
export async function getUserBalance(): Promise<number> {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    // This will be fetched from Firestore in the actual implementation
    // For now, we'll rely on the component to fetch it
    return 0;
  } catch (error) {
    console.error('Failed to get balance:', error);
    return 0;
  }
}
