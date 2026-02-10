/**
 * Intent & Payment Types (mirrors backend schemas.py)
 */

export type ActionType = 'transfer' | 'airtime' | 'bill' | 'unknown';

export interface Beneficiary {
  name: string;
  bank?: string;
  account_number?: string;
  contact_id?: string;
}

export interface ValidationResult {
  status: 'passed' | 'failed' | 'unverified';
  verified_name?: string;
  match_score?: number;
  reason?: string;
  follow_up_question?: string;
}

export interface IntentAction {
  type: ActionType;
  amount?: number;
  currency?: string;
  beneficiary?: Beneficiary;
  missing_fields?: string[];
  validation?: ValidationResult;
}

export interface IntentResponse {
  text: string;
  actions: IntentAction[];
  follow_up_question?: string;
  confidence?: number;
}
