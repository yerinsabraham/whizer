Whizer Frontend (React Native) — Full Build Task List
🌐 PHASE 0 — Environment & Architecture Setup
🧰 Setup Tasks

Install Development Environment

Install Node.js (LTS)

Install Watchman

Install Android Studio + Xcode (for iOS)

Install React Native CLI or Expo (prefer Expo for MVP)

Install Git + setup GitHub repo

Initialize Project

npx create-expo-app whizer
cd whizer
npm install


Create folder structure:

/src
  /components
  /screens
  /assets
  /hooks
  /context
  /navigation
  /services
  /theme


Configure ESLint + Prettier + Husky

Enforce clean code and consistent style.

Setup pre-commit lint checks.

Install Core Dependencies

Navigation: @react-navigation/native, @react-navigation/stack

UI: react-native-paper, react-native-vector-icons

State management: zustand or recoil

Network: axios, react-query

Authentication: expo-secure-store, @react-native-firebase/auth

Voice Input: react-native-voice + expo-speech

File System: expo-file-system

Animations: react-native-reanimated, react-native-gesture-handler

Theming: styled-components or tailwind-rn

AI Layer API: openai or custom endpoint wrapper (for Whizer AI)

🖼️ PHASE 1 — Design System & Theming
🎨 Branding Setup

Define Whizer color palette:

Black: #0B0B0B

Grey: #2E2E2E

Metallic Grey: #9E9E9E

White: #FFFFFF

Typography:

Font: Inter, Space Grotesk, or Manrope

Minimal weight usage (400, 500, 600)

Letter spacing: subtle for luxury feel

Create Global Theme File

export const theme = {
  colors: {
    background: '#0B0B0B',
    surface: '#1C1C1C',
    text: '#FFFFFF',
    accent: '#9E9E9E',
    success: '#56E5A4',
    error: '#E73F27'
  },
  font: {
    family: 'Inter',
    size: { small: 12, medium: 16, large: 20 }
  },
};


Design Language:

Rounded corners (8–12px)

Motion-driven transitions

Neumorphic shadows for subtle 3D elegance

📱 PHASE 2 — Core UI Screens & Navigation
🧭 Navigation Structure

Auth Stack

Welcome Screen

Sign In / Sign Up

KYC Verification

Main App Stack

Home (Voice/Text Payment)

Pay Screen

Transactions

Card Management

Settings

Profile

1. Splash Screen

Animated Whizer logo fade-in

Dark background with slight metallic glow

Route → Onboarding if first launch, else Home

2. Onboarding Screens

Minimal copy, 3 pages max:

“Send money as easily as you speak.”

“Pay directly from any app.”

“Your AI-driven money assistant.”

CTA: “Get Started”

3. Sign In / Sign Up

Clean white text on black background

Email, password + “Continue with biometric”

Option: “Enable Face ID” or “Use PIN”

On success → navigate to Home

4. KYC / Verification

Upload NIN, selfie, ID card (via backend API)

Display progress indicator

Integrate with Dojah or Smile ID SDK

5. Home Screen

Minimal top bar with logo and balance display

Large mic button in center: “Hold to Speak”

Text box below: “Type or say a command...”

Examples of user prompts:

“Send ₦5,000 to Tobi.”

“Pay my airtime ₦1,000.”

Quick actions grid:

Send Money

Pay Bills

Card

Insights

History

UX Goal:
Whizer should feel like speaking to a private financial assistant.

6. Payment Flow

Step 1: User types/speaks → AI parses intent

Step 2: Display confirmation modal:
“GTBank — Tobi Adeyemi — ₦5,000”

Step 3: Confirm with biometric

Step 4: Animate success → update transaction list

7. Transactions Screen

Modern vertical timeline layout

Each transaction: icon, name, amount, AI-labeled tag (“Groceries”, “Bills”)

Smart search: “Show me transactions above ₦10,000”

8. Card Screen (for Whizer Card management)

Show user’s virtual and physical cards.

Card mockup with subtle animation.

Buttons:

“Freeze Card”

“Show CVV”

“Manage Limits”

“Order Smart Card”

Balance display with shimmer effect.

9. Settings

Appearance toggle: Dark / Light

Voice Preferences: choose wake word (“Hey Whizer”)

Privacy & Security

About Whizer

🎤 PHASE 3 — AI + Voice + Interaction Layer

Voice Recognition Integration

Use react-native-voice for capturing user speech.

Convert voice → text → send to backend (FastAPI AI endpoint).

Text Intent Handling

Input bar accepts both free text and natural language.

e.g., “Send ₦2,000 to Bayo GTBank.”

Speech Response

App replies using expo-speech (TTS):
“Payment of ₦2,000 to Bayo confirmed.”

Smart Overlay

Implement native Android/iOS service to detect when account numbers are copied.

Trigger in-app popup: “Pay with Whizer?”

Realtime Feedback

Show typing animation when AI is processing request.

Micro animation for success confirmations.

🧠 PHASE 4 — State Management + API Layer

Create API Client

/src/services/api.js with Axios baseURL for backend.

Endpoints:

/auth/signup

/auth/login

/transaction/send

/card/activate

/ai/intent

Global Store with Zustand

useUserStore, useTransactionStore, useCardStore

Persist using AsyncStorage

Use React Query for Data Sync

Caching and offline mode for recent transactions

useQuery('transactions') for backend data

🧩 PHASE 5 — Design Polish + Animation Layer

Add Framer Motion or Reanimated 3 transitions for:

Page transitions

Button press micro-interactions

“Success” checkmark animation

Add blur/glassmorphism overlays for premium feel.

Implement skeleton loaders for smoother UI.

🔒 PHASE 6 — Security & Biometrics

Integrate Expo Local Authentication (Face ID, fingerprint)

Secure token storage with expo-secure-store

PIN fallback with encrypted keychain

Add inactivity auto-lock feature

🧭 PHASE 7 — Testing, QA, and Optimization

Unit Tests

Jest + React Native Testing Library

Test core UI components, stores, and API calls

E2E Tests

Detox / Appium automation for flows:

Login → Send → Confirm → Success

Performance Optimization

Bundle analyzer → optimize image and JS sizes

Preload critical fonts and icons

Accessibility Audit

Test for voiceover, contrast, and tap zones

🏁 PHASE 8 — Deployment & CI/CD

Setup CI/CD Pipeline

GitHub Actions or Expo EAS for auto-builds

Lint + test before deploy

Beta Testing

Publish to TestFlight (iOS) and Play Store Internal Testing

Gather feedback via Google Forms or built-in feedback screen

Production Deployment

Sign builds and publish

Use feature flags for controlled rollout

⚡ FRONTEND–BACKEND ALIGNMENT
Backend Layer	Frontend Component	Integration Notes
AI Intent API (FastAPI)	Voice/Text Handler	Converts speech → structured transaction
Paystack/Flutterwave API	Payment Service	Secure payment flow & verification
User Auth API	Sign In / Sign Up	JWT handling & session persistence
Transaction API	Transaction Screen	Real-time updates via WebSocket
Card API	Card Management	Manage virtual + physical cards
🖤 UI Aesthetic Guide

Theme: Matte black + steel grey + white text

Motion: Fluid, breathable animations

Tone: Quiet luxury — minimal, confident, futuristic

Microcopy Examples:

“Hey Whizer, send ₦2,500 to Ella.”

“Balance available: ₦45,210.”

“Done. You’re all set.”

✅ Final Deliverables (Frontend)

Full Whizer React Native app (Android + iOS)

AI-integrated voice/text payment UX

Modular UI design system

Secure auth + wallet + card integration

Fully themed minimalist luxury interface

Real-time overlay for “Pay with Whizer” actions

Connection ready for backend AI + PSP