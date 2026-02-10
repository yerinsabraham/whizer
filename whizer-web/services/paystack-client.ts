'use client';

// Client-side Paystack payment integration
declare global {
  interface Window {
    PaystackPop?: {
      setup: (config: PaystackConfig) => { openIframe: () => void };
    };
  }
}

export interface PaystackConfig {
  key: string;
  email: string;
  amount: number; // Amount in kobo
  reference: string;
  currency?: string;
  metadata: {
    userId: string;
    description?: string;
    [key: string]: string | number | boolean | undefined;
  };
  channels?: string[];
  onSuccess: (response: PaystackResponse) => void;
  onCancel: () => void;
  onClose?: () => void;
}

export interface PaystackResponse {
  reference: string;
  status: string;
  message: string;
  transaction: string;
  trxref: string;
  redirecturl?: string;
}

/**
 * Load Paystack inline script dynamically
 */
export function loadPaystackScript(): Promise<boolean> {
  return new Promise((resolve) => {
    // Check if Paystack is already loaded
    if (window.PaystackPop) {
      resolve(true);
      return;
    }

    // Check if script is already in the DOM
    const existingScript = document.getElementById('paystack-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true));
      existingScript.addEventListener('error', () => resolve(false));
      return;
    }

    // Create and load the script
    const script = document.createElement('script');
    script.id = 'paystack-script';
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    
    document.head.appendChild(script);
  });
}

/**
 * Initialize Paystack payment popup
 */
export async function initializePaystackPayment(config: PaystackConfig): Promise<boolean> {
  try {
    const isLoaded = await loadPaystackScript();
    if (!isLoaded) {
      throw new Error('Failed to load Paystack script');
    }

    if (!window.PaystackPop) {
      throw new Error('Paystack SDK not loaded');
    }

    const handler = window.PaystackPop.setup({
      key: config.key,
      email: config.email,
      amount: config.amount,
      currency: config.currency || 'NGN',
      reference: config.reference,
      metadata: config.metadata,
      channels: config.channels || ['card', 'bank', 'ussd', 'qr', 'bank_transfer'],
      onSuccess: config.onSuccess,
      onCancel: config.onCancel,
      onClose: config.onClose || (() => {})
    });
    handler.openIframe();
    
    return true;
  } catch (error) {
    console.error('Paystack initialization error:', error);
    return false;
  }
}

/**
 * Format amount display for Nigerian Naira
 */
export function formatAmount(amount: number, includeSymbol: boolean = true): string {
  const naira = amount / 100; // Convert from kobo to naira
  const formatted = naira.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  
  return includeSymbol ? `₦${formatted}` : formatted;
}

/**
 * Validate payment amount (minimum ₦1, maximum ₦5,000,000)
 */
export function validatePaymentAmount(nairaAmount: number): { valid: boolean; message?: string } {
  if (nairaAmount < 1) {
    return { valid: false, message: 'Minimum amount is ₦1' };
  }
  
  if (nairaAmount > 5000000) {
    return { valid: false, message: 'Maximum amount is ₦5,000,000' };
  }
  
  return { valid: true };
}

/**
 * Generate payment reference for client-side
 */
export function generateClientReference(prefix: string = 'pay'): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${timestamp}_${random}`;
}