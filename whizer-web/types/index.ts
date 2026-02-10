/**
 * Shared Types
 */

export interface User {
  uid: string;
  email: string;
  name: string;
  country: string;
  createdAt: string;
  kycStatus: 'pending' | 'in-progress' | 'verified';
  settings: {
    theme: 'dark' | 'light';
    wakeWord: 'Hey Whizer' | 'Whizer' | 'None';
  };
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
}

/**
 * Chat & Intent Types (matching backend schemas.py)
 */

export type ActionType = 'transfer' | 'airtime' | 'bill' | 'unknown';

export interface Beneficiary {
  name?: string | null;
  bank?: string | null;
  account_number?: string | null;
  contact_id?: string | null;
}

export interface ValidationResult {
  status: 'passed' | 'failed' | 'unverified';
  verified_name?: string | null;
  match_score?: number | null;
  reason?: string | null;
  follow_up_question?: string | null;
}

export interface Action {
  type: ActionType;
  amount?: number | null;
  currency: string;
  beneficiary: Beneficiary;
  missing_fields: string[];
  validation?: ValidationResult | null;
}

export interface IntentResponse {
  text: string;
  actions: Action[];
  follow_up_question?: string | null;
  confidence: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  intent?: IntentResponse;
}

export interface ChatState {
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
}
