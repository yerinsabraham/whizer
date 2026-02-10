/**
 * Application Constants
 */

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
export const PAYSTACK_PUBLIC_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || '';

/**
 * Storage Keys (localStorage/sessionStorage)
 */
export const STORAGE_KEYS = {
  CHAT_HISTORY: 'whizer-chat-history',
  SETTINGS: 'whizer-settings',
  AUTH_TOKEN: 'whizer-auth-token',
  ONBOARDING_COMPLETE: 'whizer-onboarding-complete',
} as const;

/**
 * Animation Durations (matches mobile app)
 */
export const MOTION = {
  instant: 150,
  standard: 280,
  leisurely: 450,
} as const;

/**
 * Easing Curves
 */
export const EASING = {
  standard: [0.4, 0, 0.2, 1] as const,
  decelerate: [0, 0, 0.2, 1] as const,
  accelerate: [0.4, 0, 1, 1] as const,
} as const;

/**
 * Breakpoints (matches Tailwind defaults)
 */
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;
