/**
 * Transaction Types
 */

export type TransactionType = 'transfer' | 'airtime' | 'bill' | 'card' | 'wallet' | 'insights';
export type TransactionStatus = 'success' | 'failed' | 'pending';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  name: string;
  label: string;
  timestamp: string;
  status: TransactionStatus;
  metadata?: {
    bank?: string;
    accountNumber?: string;
    reference?: string;
  };
}

export interface Contact {
  id: string;
  name: string;
  bank: string;
  accountNumber: string;
  lastUsed?: string;
}
