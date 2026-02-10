# Whizer Web App — Implementation Plan v2

**Date:** February 8, 2026
**Project:** Whizer — AI-Powered Payment Platform
**Firebase Project ID:** whizer-3d6a5 · Project Number 227629176404

---

## 1 · Objective

Ship a production-grade **Next.js web application** that lets users sign up, authenticate, and interact with Whizer's AI payment assistant — the same conversational experience available on the mobile app — deployed to Firebase Hosting at `https://whizer-3d6a5.web.app`.

---

## 2 · Current State

| Layer | Stack | Location | Status |
|---|---|---|---|
| Mobile App | React Native / Expo 54, TypeScript, Zustand, Expo Router | `/whizer` | Active |
| Backend API | FastAPI, OpenAI GPT-4o-mini, Paystack Payments, Whisper STT | `/backend` | Active |
| Landing Page | Static HTML/CSS/JS (waitlist form via Loops) | `/landing` | Deployed |
| Firebase Hosting | Static preview page | `whizer-3d6a5.web.app` | Deployed |
| Payment Provider | Paystack (verified business account) | API Integration | Active |

### Key Design Tokens (from `global-theme.ts`)

```
Font Family:         Space Grotesk (400 / 500 / 600 / 700)
Background:          #050505 (dark) · #F6F6FA (light)
Surface:             #101012 (dark) · #FFFFFF (light)
Text:                #FFFFFF (dark) · #101018 (light)
Accent:              #9E9E9E (dark) · #60606A (light)
Success:             #56E5A4 (dark) · #2ECC8F (light)
Error:               #E73F27 (dark) · #D63C2F (light)
Border Radius:       8 / 10 / 12 / 18 px
Motion (standard):   280ms · cubic-bezier(0.4, 0, 0.2, 1)
```

### Backend API Endpoints (currently used by mobile)

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/ai/intent` | Parse natural-language command → structured `IntentResponse` |
| `POST` | `/ai/voice-intent` | Accept base64 audio → Whisper STT → intent parse |
| `POST` | `/ai/screenshot-intent` | OCR screenshot → intent parse |
| `POST` | `/ai/prompt` | Generic prompt proxy to GPT |
| `POST` | `/transaction/send` | Execute confirmed payment actions via Paystack |
| `POST` | `/payments/confirm` | Confirm intent + update contact memory |
| `POST` | `/kyc/verify-bvn` | Verify user BVN via Paystack |
| `GET`  | `/health` | Service health check |

---

## 3 · Architecture Decision: Firebase-First with Migration Path

### Why Firebase (for now)

Firebase gives us **authentication, real-time database, and hosting** under one roof — perfect for an MVP shipping fast. However, the codebase will be **structured so Firebase is an implementation detail**, not a core dependency.

### Migration-Ready Architecture

```
src/
  services/
    api/
      index.ts          ← Re-exports, never import Firebase directly in components
      auth.ts           ← Wraps Firebase Auth behind AuthService interface
      database.ts       ← Wraps Firestore behind DatabaseService interface
      payments.ts       ← Calls FastAPI backend (no Firebase dependency)
      voice.ts          ← Web Speech API (no Firebase dependency)
```

**How this enables migration:**

1. Every Firebase call goes through a **service interface**
2. Components import from `@/services/api`, never from `firebase/*`
3. To migrate auth to your own backend later: rewrite only `auth.ts`
4. To migrate database to PostgreSQL: rewrite only `database.ts`
5. Business logic in stores and hooks remains untouched

```typescript
// Example: AuthService interface (components depend on this, not Firebase)
export interface AuthService {
  signUp(email: string, password: string, name: string): Promise<User>;
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  onAuthStateChanged(callback: (user: User | null) => void): () => void;
  getCurrentUser(): User | null;
}

// Firebase implementation (swap this file to migrate)
export const authService: AuthService = {
  signUp: (email, password, name) => { /* Firebase Auth call */ },
  signIn: (email, password) => { /* Firebase Auth call */ },
  // ...
};
```

### Firebase Services Used

| Service | Purpose | Migration Target |
|---------|---------|-----------------|
| **Firebase Auth** | Email/password sign-up, sign-in, session management | Custom JWT auth via your NestJS/FastAPI backend |
| **Cloud Firestore** | User profiles, transaction history, contact memory | PostgreSQL (RDS/Supabase) |
| **Firebase Hosting** | Static site deployment | AWS CloudFront + S3 or Vercel |
| **Firebase Analytics** (optional) | Usage tracking | Mixpanel / PostHog |
### Payment Architecture: Paystack Integration

**Why Paystack over Flutterwave:**
- ✅ Already verified business account (saves 2-4 weeks setup time)
- ✅ Cleaner API design, better documentation
- ✅ All required features: transfers, charges, account verification, BVN validation
- ✅ Fast integration with existing backend structure

**Payment Flow:**
1. **User Onboarding**: Collect BVN during KYC → verify via Paystack API → store verification status
2. **Card Tokenization**: User adds debit card → Paystack tokenizes → reusable for future charges
3. **Contact Management**: User adds "John" → GTBank 0123456789 → stored in Firestore
4. **Voice Command**: "Send 5K to John" → AI parses → looks up John's bank details
5. **Transaction Execution**:
   - Charge user's card ₦5,000 via Paystack Charge API
   - Funds land in Whizer Paystack balance
   - Transfer ₦5,000 to John's account via Paystack Transfer API
   - Store transaction record in Firestore

**What Firestore Stores (non-sensitive):**
- User profile: name, email, country, BVN verification status (not the BVN itself)
- Transaction records: reference IDs, amounts, timestamps, recipient names
- Contact list: name → bank + account number mappings

**What Paystack Stores (PCI-compliant):**
- Tokenized card details (never touches our servers)
- BVN data (queried via API, verified, status returned)
- Transfer recipient codes
---

## 4 · Technology Stack

| Concern | Choice | Rationale |
|---------|--------|-----------|
| Framework | **Next.js 15 (App Router, static export)** | File-based routing mirrors Expo Router; static export works with Firebase Hosting |
| Language | **TypeScript (strict)** | Matches mobile codebase |
| Styling | **Tailwind CSS v4** | Utility-first; custom theme maps to existing design tokens |
| Font | **Space Grotesk** (Google Fonts) | Exact same font as mobile app |
| State | **Zustand** | Same library as mobile; stores can share type definitions |
| Server Cache | **@tanstack/react-query v5** | Handles API caching, retries, optimistic updates |
| Auth | **Firebase Auth (Web SDK v10)** | Quick to ship; abstracted behind interface |
| Database | **Cloud Firestore** | Quick to ship; abstracted behind interface |
| API Client | **Axios** | Matches mobile usage |
| Payments | **Paystack API** | Nigerian payment processing (transfers, charges, verification) |
| Voice | **Web Speech API** | Native browser speech recognition; no SDK needed |
| Animations | **Framer Motion** | Closest web equivalent to Reanimated |
| Forms | **React Hook Form + Zod** | Type-safe validation matching backend Pydantic schemas |
| Icons | **Heroicons + Ionicons (web)** | Ionicons for parity with mobile; Heroicons for web-native patterns |
| Deployment | **Firebase Hosting** | Already configured |

---

## 5 · Project Structure

```
whizer-web/
├── public/
│   ├── favicon.ico
│   ├── og-image.png                # Open Graph share image
│   └── images/
│       ├── whizer-logo.png
│       └── whizer-icon.png
│
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── layout.tsx              # Root layout (font, theme provider, auth guard)
│   │   ├── page.tsx                # Landing page (public)
│   │   │
│   │   ├── (auth)/                 # Auth route group (public)
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── signup/
│   │   │       └── page.tsx
│   │   │
│   │   └── (app)/                  # Protected route group
│   │       ├── layout.tsx          # App shell (sidebar/header)
│   │       ├── home/
│   │       │   └── page.tsx        # AI chat + balance + quick actions
│   │       ├── transactions/
│   │       │   └── page.tsx        # Transaction history + search
│   │       ├── kyc/
│   │       │   └── page.tsx        # Identity verification
│   │       └── settings/
│   │           └── page.tsx        # Appearance, voice, privacy
│   │
│   ├── components/
│   │   ├── ui/                     # Design-system primitives
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx           # Floating-label input (matches mobile)
│   │   │   ├── Card.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   └── Toast.tsx
│   │   │
│   │   ├── layout/
│   │   │   ├── AppShell.tsx        # Sidebar + header chrome
│   │   │   ├── Sidebar.tsx         # Navigation sidebar (desktop)
│   │   │   ├── MobileNav.tsx       # Bottom navigation (mobile web)
│   │   │   └── Header.tsx          # Top bar with branding + avatar
│   │   │
│   │   ├── landing/
│   │   │   ├── Hero.tsx            # Landing hero section
│   │   │   ├── Features.tsx        # Feature cards grid
│   │   │   ├── HowItWorks.tsx      # 3-step process
│   │   │   ├── AppPreview.tsx      # Interactive device mockup
│   │   │   └── Footer.tsx
│   │   │
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   ├── SignupForm.tsx
│   │   │   └── AuthGuard.tsx       # Redirect unauthenticated users
│   │   │
│   │   ├── chat/
│   │   │   ├── ChatContainer.tsx   # Scrollable message list
│   │   │   ├── ChatBubble.tsx      # User / assistant bubbles
│   │   │   ├── ChatComposer.tsx    # Text input + send + mic
│   │   │   ├── VoiceButton.tsx     # Mic with ripple animation
│   │   │   └── QuickActions.tsx    # Horizontal pill buttons
│   │   │
│   │   ├── transactions/
│   │   │   ├── TransactionList.tsx
│   │   │   ├── TransactionCard.tsx
│   │   │   ├── TransactionSearch.tsx
│   │   │   └── TransactionDetail.tsx
│   │   │
│   │   └── settings/
│   │       ├── ThemeToggle.tsx
│   │       ├── WakeWordPicker.tsx
│   │       └── AboutModal.tsx
│   │
│   ├── services/
│   │   ├── api/
│   │   │   ├── index.ts           # Barrel re-exports
│   │   │   ├── client.ts          # Axios instance with interceptors
│   │   │   ├── auth.ts            # AuthService interface + Firebase implementation
│   │   │   ├── database.ts        # DatabaseService interface + Firestore implementation
│   │   │   ├── intents.ts         # parseIntent(), voiceIntent() → FastAPI
│   │   │   ├── payments.ts        # chargeCard(), transferFunds(), verifyAccount() → Paystack
│   │   │   └── types.ts           # Shared API response types
│   │   │
│   │   └── voice.ts               # Web Speech API wrapper
│   │
│   ├── stores/
│   │   ├── auth-store.ts          # User session state
│   │   ├── chat-store.ts          # Chat sessions (mirrors mobile store structure)
│   │   └── settings-store.ts      # Theme, wake word (mirrors mobile store)
│   │
│   ├── hooks/
│   │   ├── use-auth.ts            # Auth state + helpers
│   │   ├── use-voice-input.ts     # Web Speech API hook
│   │   ├── use-intent.ts          # AI intent parsing mutation
│   │   ├── use-theme.ts           # Theme accessor
│   │   └── use-media-query.ts     # Responsive breakpoint hook
│   │
│   ├── lib/
│   │   ├── firebase.ts            # Firebase app init (ONLY file that imports firebase/)
│   │   ├── constants.ts           # API URLs, storage keys
│   │   └── utils.ts               # formatCurrency, formatDate, cn() helper
│   │
│   └── types/
│       ├── index.ts               # Shared types
│       ├── intent.ts              # IntentResponse, Action, Beneficiary (mirrors backend schemas.py)
│       └── transaction.ts         # Transaction types
│
├── .env.local                      # Firebase keys + API URL
├── .env.example                    # Template for team
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── postcss.config.js
└── package.json
```

---

## 6 · Screen-by-Screen UI Specification

Every screen below mirrors the mobile app's design language: **dark background (#050505), Space Grotesk type, metallic gradients, subtle glow effects, green (#56E5A4) success accents.**

---

### 6.1 · Landing Page (`/`)

**Purpose:** Replace the current waitlist page. First thing users see. Must communicate what Whizer does and funnel to Sign Up / Login.

```
┌─────────────────────────────────────────────────────┐
│  [Logo]                            [Login] [Sign Up] │  ← sticky header
├─────────────────────────────────────────────────────┤
│                                                      │
│        Send money as naturally                       │
│           as speaking.                               │  ← h1, Space Grotesk 700, 56px
│                                                      │
│  AI-powered payments. Voice or text.                 │  ← subtitle, #9E9E9E, 20px
│  Instant. Secure. Nigerian banks.                    │
│                                                      │
│  [Get Started →]        [Watch Demo]                 │  ← primary (metallic gradient) + ghost
│                                                      │
│  ┌──────────────────────────────────┐                │
│  │  Interactive App Preview         │                │  ← mirroring landing/index.html
│  │  showing chat bubbles            │                │     device frame with live typing
│  │  "Send ₦5K to Tobi at GTBank"   │                │     animation cycling through
│  │  → "Done. Transfer complete."    │                │     demo commands
│  └──────────────────────────────────┘                │
│                                                      │
├─────────────────────────────────────────────────────┤
│  AN AI-NATIVE PAYMENT COMPANION                      │  ← section header
│                                                      │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐                │
│  │ 💬      │ │ ⚡      │ │ 🔒      │                │  ← 3 feature cards
│  │ Voice   │ │ Instant │ │ Secure  │                │     dark surface, 1px border
│  │ or Text │ │ Transfers│ │ & Smart │                │     hover: border → #9E9E9E
│  └─────────┘ └─────────┘ └─────────┘                │
│                                                      │
├─────────────────────────────────────────────────────┤
│  HOW IT WORKS                                        │
│                                                      │
│  ① Speak or type         "Send ₦5K to Tobi"         │
│  ② Whizer understands    AI parses → confirms        │
│  ③ Money sent             Instant via Flutterwave    │
│                                                      │
├─────────────────────────────────────────────────────┤
│  Ready to redefine payments?                         │
│  [Create Account]          [Login]                   │
│                                                      │
├─────────────────────────────────────────────────────┤
│  Footer: © 2026 Whizer · Privacy · Terms · Contact   │
└─────────────────────────────────────────────────────┘
```

**Key Details:**
- Header is sticky, glass-morphism background (`backdrop-blur-xl bg-black/60`)
- "Get Started" button uses metallic gradient: `linear-gradient(135deg, #C5C5C5, #8E8F96, #B7B8BD)` with dark text
- App Preview is an animated device frame showing cycling demo conversations (auto-typing effect)
- Feature cards use `bg-[#101012]` with `border border-white/10` and hover lift (`translateY(-4px)`)
- All sections use `scroll-margin-top` for smooth anchor navigation
- Responsive: single column on mobile, side-by-side hero + preview on desktop

---

### 6.2 · Sign Up (`/signup`)

**Purpose:** Create account. Mirrors the mobile `welcome.tsx` screen.

```
┌─────────────────────────────────────────────────────┐
│                                                      │
│  Background: linear-gradient(#050505 → #0B0B0B       │
│              → #15181C) with centered radial glow     │
│                                                      │
│  Welcome to Whizer –                                 │  ← h1, 32px, SpaceGrotesk-SemiBold
│  Payments, Redefined.                                │
│                                                      │
│  Set the pace for seamless transfers                 │  ← subtitle, rgba(255,255,255,0.68)
│  with a quick sign-up.                               │
│                                                      │
│  ┌──────────────────┐ ┌──────────────────┐           │
│  │ Create Account ▓▓│ │    Log In        │           │  ← metallic gradient / ghost button
│  └──────────────────┘ └──────────────────┘           │
│                                                      │
│  SIGN UP                                             │  ← section label, uppercase, spaced
│                                                      │
│  ┌──────────────────────────────────────┐            │
│  │  Full Name                           │            │  ← floating label input
│  └──────────────────────────────────────┘            │     bg: rgba(28,28,28,0.92)
│  ┌──────────────────────────────────────┐            │     border glow on focus:
│  │  Email                               │            │     rgba(86,229,164,0.9)
│  └──────────────────────────────────────┘            │
│  ┌──────────────────────────────────────┐            │
│  │  Password                            │            │
│  └──────────────────────────────────────┘            │
│  ┌──────────────────────────────────────┐            │
│  │  Country                             │            │
│  └──────────────────────────────────────┘            │
│                                                      │
│  By continuing, you agree to our Terms.              │  ← rgba(255,255,255,0.4), 12px
│                                                      │
│  Already have an account? Log In                     │  ← link to /login
│                                                      │
└─────────────────────────────────────────────────────┘
```

**Floating Label Input Behavior** (from `welcome.tsx`):
- Label starts at placeholder position (16px, rgba(255,255,255,0.68) opacity)
- On focus: label animates up (-14px), shrinks to 12px, opacity → 0.9
- Focus glow: border transitions from `rgba(158,158,158,0.3)` → `rgba(86,229,164,0.9)`
- Input container gets subtle `box-shadow: 0 14px 26px rgba(255,255,255,0.16)`

---

### 6.3 · Login (`/login`)

Same layout as Sign Up but with only Email + Password fields, plus:
- "Forgot password?" link below password field
- "Don't have an account? Sign Up" at the bottom
- Same floating label inputs and gradient background

---

### 6.4 · Home / AI Chat (`/home`)

**Purpose:** Primary app screen. AI-powered chat interface for payments and queries. This is the core of the app.

```
┌─────────────────────────────────────────────────────┐
│  SIDEBAR (desktop)  │  MAIN CONTENT                  │
│                     │                                │
│  [Logo] Whizer      │  ┌──────────────────────────┐  │
│  ─────────────      │  │ [Icon] Whizer            │  │ ← top bar
│  🏠 Home (active)  │  │ Payments with personality │  │   brand + history + transactions
│  📊 Transactions   │  │           [History] [📊]  │  │
│  ⚙️ Settings       │  └──────────────────────────┘  │
│                     │                                │
│  ─────────────      │  ┌──────────────────────────┐  │
│  Chat History       │  │  Available Balance        │  │ ← balance card
│  • Send 5K to Tobi  │  │  ₦125,500            [→] │  │   border: rgba(86,229,164,0.25)
│  • Buy Airtime      │  │  Updated moments ago      │  │   bg: rgba(255,255,255,0.03)
│  • New Conversation │  └──────────────────────────┘  │
│                     │                                │
│                     │  [Send 5K to Tobi] [Buy Airtime] [Insights]  │
│                     │                                │ ← quick action pills
│                     │  ┌──────────────────────────┐  │   gradient: rgba(86,229,164,0.2→0.05)
│                     │  │                          │  │
│                     │  │   Chat Messages Area     │  │ ← scrollable, auto-scroll to bottom
│                     │  │                          │  │
│                     │  │  [AI] Here's what I      │  │   assistant: left-aligned, avatar
│                     │  │       understood...       │  │   user: right-aligned, #56E5A4 bg
│                     │  │                          │  │
│                     │  │          [User] Send 5K  │  │
│                     │  │                 to Tobi  │  │
│                     │  │                          │  │
│                     │  └──────────────────────────┘  │
│                     │                                │
│                     │  ┌──────────────────────────┐  │
│                     │  │ Say or type what you need │  │ ← composer bar
│                     │  │              [Send] [🎤] │  │   mic: green gradient circle
│                     │  └──────────────────────────┘  │
│                     │  Tap the mic or type to chat.   │ ← hint text
│                     │                                │
└─────────────────────────────────────────────────────┘

Mobile layout: sidebar collapses, bottom tab bar appears instead.
```

**Chat Bubble Styling:**
- User messages: right-aligned, `bg-[#56E5A4]/15` with green-tinted border, white text
- Assistant messages: left-aligned, `bg-white/5`, with Whizer logo avatar (40×40, rounded-full)
- Timestamp below each bubble: `text-xs text-white/40`
- Typing indicator: three pulsing dots in assistant bubble

**Microphone Button:**
- Circular, 48×48px, gradient fill `rgba(86,229,164,0.9) → rgba(86,229,164,0.65)`
- Recording state: pulsing ripple ring animation (scale 1 → 1.7, opacity 0.4 → 0)
- Uploading state: replace mic icon with spinner, grey gradient
- Uses Web Speech API on web (real-time transcription instead of audio upload)

**Quick Actions:**
- Horizontal scrolling row of pill buttons
- Background gradient: `rgba(86,229,164,0.2) → rgba(86,229,164,0.05)`
- Border radius: 18px (xLarge)
- Clicking auto-submits the predefined command text

**Balance Card:**
- `bg-white/3`, `border border-[#56E5A4]/25`
- Amount: `₦125,500` – Space Grotesk Bold, 28px, white
- Label: "Available Balance" – 12px, `rgba(255,255,255,0.5)`
- Subtitle: "Updated moments ago" – 11px, `rgba(255,255,255,0.35)`

---

### 6.5 · Transactions (`/transactions`)

**Purpose:** Full transaction history with search, mirroring `transactions.tsx`.

```
┌─────────────────────────────────────────────────────┐
│  SIDEBAR │  Transactions                    [🔍] [👤]│
│          │                                           │
│          │  ┌─ Search bar (animated slide-down) ──┐  │
│          │  │  Search transactions...              │  │
│          │  └─────────────────────────────────────┘  │
│          │                                           │
│          │  ┌──────────────────────────────────────┐ │
│          │  │ ↑ GTBank – Tobi Adeyemi    -₦5,000  │ │ ← category icon left
│          │  │   Groceries · Today 10:24 AM         │ │   amount right (red=debit, green=credit)
│          │  ├──────────────────────────────────────┤ │   hover: surface-light bg
│          │  │ ⚡ Smile Communications    -₦12,500  │ │
│          │  │   Bills · Today 8:02 AM              │ │
│          │  ├──────────────────────────────────────┤ │
│          │  │ 💳 Whizer Card · Apple    -₦34,500  │ │
│          │  │   Tech & Lifestyle · Yesterday       │ │
│          │  ├──────────────────────────────────────┤ │
│          │  │ 💰 Wallet Funding         +₦80,000  │ │ ← green text for credits
│          │  │   Account Top-up · Yesterday         │ │
│          │  └──────────────────────────────────────┘ │
│          │                                           │
│          │  ┌─ Profile Sheet (bottom drawer) ─────┐  │
│          │  │  [Avatar] User Name                  │  │ ← opens on avatar click
│          │  │  ⚙ Settings                         │  │
│          │  │  🔗 Linked Accounts                 │  │
│          │  │  🚪 Log out                         │  │
│          │  └─────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

**Category Icons & Colors** (from `transactions.tsx`):
- Transfer: `arrow-up-outline`, accent `#56E5A4`, bg `rgba(86,229,164,0.14)`
- Bills: `flash-outline`, accent `rgba(123,209,255,0.9)`, bg `rgba(255,255,255,0.1)`
- Card: `card-outline`, accent `rgba(255,255,255,0.75)`, bg `rgba(255,255,255,0.08)`
- Insights: `sparkles-outline`, accent `rgba(147,138,255,0.9)`, bg `rgba(111,94,255,0.16)`
- Wallet: `wallet-outline`, accent `#56E5A4`, bg `rgba(255,255,255,0.12)`

**Amount Formatting:** `Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })`

**Search Animation:** 0 → 58px height slide, 200ms ease-out, with opacity fade.

**Profile Sheet:** Bottom drawer on mobile with backdrop blur, slides up 320px with spring animation. On desktop, a dropdown menu from the avatar.

---

### 6.6 · KYC Verification (`/kyc`)

**Purpose:** Three-step identity verification before full access, mirroring `kyc.tsx`.

```
┌─────────────────────────────────────────────────────┐
│  Verify Your Identity                                │
│  Complete verification to unlock full access.        │
│                                                      │
│  ┌─ Verification Progress ─── Step 0/3 ───────────┐ │
│  │  [░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]   │ │ ← progress bar (green fill)
│  └─────────────────────────────────────────────────┘ │
│                                                      │
│  ┌─ 📄 NIN Upload ──────────────────── Pending ──┐  │
│  │  Provide your National Identity Number slip.   │  │
│  │  [Upload Document]                             │  │ ← dark surface card
│  └────────────────────────────────────────────────┘  │   status badge: Pending/Done/Retry
│                                                      │
│  ┌─ 📸 Selfie Capture ─────────────── Pending ──┐  │
│  │  Take a clear selfie for likeness check.      │  │
│  │  [Open Camera]                                │  │
│  └────────────────────────────────────────────────┘  │
│                                                      │
│  ┌─ 💳 ID Card Upload ─────────────── Pending ──┐  │
│  │  Upload front of your government-issued ID.   │  │
│  │  [Upload Document]                            │  │
│  └────────────────────────────────────────────────┘  │
│                                                      │
│  ← Back                        [Continue →]          │ ← disabled until 3/3 done
└─────────────────────────────────────────────────────┘
```

**Step Cards:**
- `bg-[#101012]`, `border border-white/10`, rounded-xl (12px)
- Icon in `bg-white/8` circle, 36×36px
- Status badge: Pending (grey), Done (green `#56E5A4`), Retry (red `#E73F27`)
- Upload button: full-width, `border border-white/20`, hover: border glow

**Progress Bar:**
- Track: `bg-white/10`, height 6px, rounded-full
- Fill: `bg-[#56E5A4]`, animated width transition 400ms

---

### 6.7 · Settings (`/settings`)

**Purpose:** User preferences, mirroring `settings/index.tsx`.

```
┌─────────────────────────────────────────────────────┐
│  ← Settings                                         │
│                                                      │
│  APPEARANCE                                          │
│  Choose your theme.                                  │
│  ┌──────────────────────────────────────────────┐    │
│  │  Dark Mode                     [Toggle ●○]   │    │ ← Switch component
│  │  Whizer signature aesthetic.                  │    │
│  └──────────────────────────────────────────────┘    │
│                                                      │
│  VOICE SETTINGS                                      │
│  Choose your wake word.                              │
│  ┌──────────────────────────────────────────────┐    │
│  │  [Hey Whizer]  [Whizer]  [None]              │    │ ← segmented control
│  └──────────────────────────────────────────────┘    │   animated indicator slides
│                                                      │
│  DATA & PRIVACY                                      │
│  ┌──────────────────────────────────────────────┐    │
│  │  Privacy & Data                          [→] │    │
│  └──────────────────────────────────────────────┘    │
│                                                      │
│  ABOUT                                               │
│  ┌──────────────────────────────────────────────┐    │
│  │  About Whizer                            [→] │    │ ← opens modal
│  │  whizer.io · v1.0.0 · sarah@whizer.io       │    │
│  └──────────────────────────────────────────────┘    │
│                                                      │
│  [Log Out]                                           │
└─────────────────────────────────────────────────────┘
```

**Segmented Control Animation:**
- Background indicator slides with 260ms ease-out
- Active segment: `bg-white/15`, text white, font-weight 600
- Inactive: text `rgba(255,255,255,0.5)`, font-weight 400

**Toggle Switch:**
- Track: `bg-white/15` (off) → `bg-[#56E5A4]` (on)
- Thumb: 22×22px white circle, slides 20px
- Animated: 200ms spring transition

---

## 7 · Implementation Phases

### Phase 1: Project Scaffold + Design System (2 hours)

**Tasks:**
1. Create Next.js 15 project with TypeScript, Tailwind, App Router
2. Configure `tailwind.config.ts` with exact Whizer design tokens
3. Add Space Grotesk font via `next/font/google`
4. Build UI primitives: `Button`, `Input` (floating label), `Card`, `Modal`, `Badge`, `Skeleton`, `Toast`
5. Setup Framer Motion defaults matching mobile motion tokens (280ms, cubic-bezier)
6. Create `.env.local` with Firebase config + API URL

**Deliverable:** Empty app with working theme, all UI primitives render in a test page.

---

### Phase 2: Firebase Setup + Auth System (3 hours)

**Tasks:**
1. Initialize Firebase SDK in `lib/firebase.ts`
2. Enable Firebase Auth (email/password) in Firebase Console
3. Enable Cloud Firestore in Firebase Console
4. Build `AuthService` interface in `services/api/auth.ts`
5. Build `DatabaseService` interface in `services/api/database.ts`
6. Build `auth-store.ts` (Zustand) with user state, loading, error
7. Build `AuthGuard.tsx` component for protected routes
8. Build `LoginForm.tsx` and `SignupForm.tsx` with floating-label inputs
9. Build login and signup pages
10. Setup Firestore security rules for user data
11. Create user profile document on signup (name, email, country, createdAt)

**Deliverable:** Users can sign up, log in, and reach a protected home page. Session persists on refresh.

---

### Phase 3: Landing Page (2 hours)

**Tasks:**
1. Build `Hero.tsx` with headline, subtitle, CTA buttons, animated typing effect
2. Build `Features.tsx` with 3 feature cards (voice, instant, secure)
3. Build `HowItWorks.tsx` with 3-step visual flow
4. Build `AppPreview.tsx` with animated device frame showing cycling commands
5. Build `Footer.tsx` with links and copyright
6. Implement sticky header with glass-morphism effect
7. Add scroll-triggered Framer Motion entrance animations
8. Ensure mobile responsiveness (single column layout, stacked CTAs)

**Deliverable:** Landing page looks professional and funnels users to signup/login.

---

### Phase 4: Home / AI Chat Screen (4 hours)

**Tasks:**
1. Build `AppShell.tsx` layout with sidebar (desktop) and bottom nav (mobile)
2. Build balance card with green-tinted border and amount display
3. Build `QuickActions.tsx` horizontal scroll pills
4. Build `ChatContainer.tsx` with scrollable message list + auto-scroll
5. Build `ChatBubble.tsx` for user (right, green) and assistant (left, avatar)
6. Build `ChatComposer.tsx` with textarea, send button, mic button
7. Connect `chat-store.ts` (Zustand, persisted to localStorage)
8. Integrate `/ai/intent` API call for text commands via `services/api/intents.ts`
9. Render `IntentResponse` as formatted assistant message (amount, beneficiary, actions)
10. Build conversation history sidebar/modal

**Deliverable:** Users can send text commands, get AI-parsed responses, and see chat history.

---

### Phase 5: Voice Input + AI Polish (2 hours)

**Tasks:**
1. Build `voice.ts` service wrapping Web Speech API
2. Build `VoiceButton.tsx` with recording ripple animation (Framer Motion)
3. Handle browser compatibility (Chrome, Edge, Safari) with fallback notice
4. Connect voice transcript → text command → intent API
5. Add loading/processing states matching mobile (spinner, "Analyzing your request...")
6. Format intent responses with numbered actions, amounts, missing fields
7. Handle follow-up questions from the AI

**Deliverable:** Users can speak commands and get the same AI responses as mobile.

---

### Phase 6: Transactions Screen (2 hours)

**Tasks:**
1. Build `TransactionList.tsx` with category icons and color coding
2. Build `TransactionCard.tsx` matching mobile design (icon, name, amount, label, timestamp)
3. Build `TransactionSearch.tsx` with animated slide-down search bar
4. Build profile sheet (bottom drawer on mobile, dropdown on desktop)
5. Wire up Firestore reads for transaction data (or mock data initially)
6. Add filter/search logic (name, amount, category)

**Deliverable:** Full transaction history view with search and category colors.

---

### Phase 7: KYC + Settings (2 hours)

**Tasks:**
1. Build KYC screen with three-step progress bar and upload cards
2. Build Settings screen with theme toggle, wake word segmented control, about modal
3. Wire settings to `settings-store.ts` (persisted to localStorage)
4. Implement file upload via `<input type="file">` for KYC documents
5. Implement camera capture via `getUserMedia` for selfie step
6. Theme changes apply immediately across entire app

**Deliverable:** KYC flow and settings page fully functional.

---

### Phase 8: Polish, Testing, Deploy (2 hours)

**Tasks:**
1. Review all responsive breakpoints (mobile 375px, tablet 768px, desktop 1280px)
2. Add SEO metadata (`title`, `description`, Open Graph image)
3. Add `robots.txt` and `sitemap.xml`
4. Test auth flow end-to-end (signup → login → logout → protected routes)
5. Test voice input across Chrome, Edge, Safari
6. Run Lighthouse audit (target: 90+ across all categories)
7. Configure Next.js static export (`output: 'export'`)
8. Update `firebase.json` to point to `whizer-web/out`
9. Run `firebase deploy --only hosting`
10. Verify live deployment

**Deliverable:** Live app at `https://whizer-3d6a5.web.app`.

---

## 8 · Responsive Breakpoints

| Breakpoint | Width | Layout Changes |
|-----------|-------|----------------|
| **Mobile** | < 768px | Single column, bottom tab navigation, full-width cards, hamburger menu, composer sticks to bottom |
| **Tablet** | 768–1024px | Two-column grid where appropriate, collapsed sidebar (icon-only), floating chat |
| **Desktop** | > 1024px | Persistent sidebar (240px), spacious home layout, expanded transaction rows, chat container centered max-width 720px |

---

## 9 · Firestore Data Model

```
users/{uid}
  ├── name: string
  ├── email: string
  ├── country: string
  ├── createdAt: timestamp
  ├── kycStatus: "pending" | "in-progress" | "verified"
  └── settings: { theme: "dark" | "light", wakeWord: string }

users/{uid}/transactions/{txId}
  ├── type: "transfer" | "airtime" | "bill" | "wallet"
  ├── amount: number
  ├── currency: "NGN"
  ├── name: string
  ├── label: string
  ├── timestamp: timestamp
  ├── status: "success" | "failed" | "pending"
  └── metadata: { bank?, accountNumber?, reference? }

users/{uid}/chatSessions/{sessionId}
  ├── title: string
  ├── createdAt: timestamp
  ├── updatedAt: timestamp
  └── messages: [{ id, role, content, createdAt, meta? }]

users/{uid}/contacts/{contactId}
  ├── name: string
  ├── bank: string
  ├── accountNumber: string
  └── lastUsed: timestamp
```

**Security Rules:**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

**Migration note:** This schema maps cleanly to PostgreSQL tables when you move to your own backend. Each subcollection becomes a table with a foreign key to `users.id`. The `DatabaseService` interface abstracts these reads/writes so the migration is a single-file change.

---

## 10 · Environment Variables

```env
# .env.local
NEXT_PUBLIC_API_URL=https://your-backend-api.com
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=whizer-3d6a5.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=whizer-3d6a5
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=whizer-3d6a5.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=227629176404
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_test_xxx

# Backend .env (not in web app)
PAYSTACK_SECRET_KEY=sk_test_xxx
OPENAI_API_KEY=sk-xxx
```

---

## 11 · Deployment Configuration

### `next.config.ts`
```typescript
const nextConfig = {
  output: 'export',              // Static export for Firebase Hosting
  images: { unoptimized: true }, // Required for static export
  trailingSlash: true,           // Firebase expects trailing slashes
};
export default nextConfig;
```

### `firebase.json`
```json
{
  "hosting": {
    "public": "whizer-web/out",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      { "source": "**", "destination": "/index.html" }
    ],
    "headers": [
      {
        "source": "**/*.@(js|css|woff2)",
        "headers": [
          { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
        ]
      },
      {
        "source": "**",
        "headers": [
          { "key": "X-Frame-Options", "value": "DENY" },
          { "key": "X-Content-Type-Options", "value": "nosniff" },
          { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
        ]
      }
    ]
  }
}
```

---

## 12 · Performance Targets

| Metric | Target |
|--------|--------|
| First Contentful Paint | < 1.2s |
| Largest Contentful Paint | < 2.0s |
| Time to Interactive | < 2.5s |
| Total Blocking Time | < 150ms |
| Cumulative Layout Shift | < 0.05 |
| JS Bundle (gzipped) | < 180KB initial route |
| Lighthouse Performance | > 92 |
| Lighthouse Accessibility | > 95 |

---

## 13 · Security Checklist

- [ ] Firebase Auth handles password hashing and session tokens
- [ ] All sensitive routes protected by `AuthGuard`
- [ ] Firestore rules restrict user data to owner only
- [ ] HTTPS enforced (Firebase Hosting provides this)
- [ ] `X-Frame-Options: DENY` prevents clickjacking
- [ ] `X-Content-Type-Options: nosniff` prevents MIME sniffing
- [ ] No API keys or secrets in client bundle (Firebase keys are public by design)
- [ ] Backend FastAPI validates all inputs (Pydantic schemas)
- [ ] Payment processing via Paystack (PCI DSS compliant) — card tokenization, no cards stored
- [ ] BVN verification via Paystack API (only verification status stored, not BVN itself)
- [ ] Rate limiting on backend API endpoints

---

## 14 · Feature Parity Matrix

| Feature | Mobile | Web | Notes |
|---------|--------|-----|-------|
| Email Auth (signup/login) | Firebase | Firebase | Same provider |
| AI Text Commands | ✅ | ✅ | Same `/ai/intent` endpoint |
| AI Voice Commands | expo-audio → base64 → Whisper | Web Speech API → text → intent | Different capture method, same result |
| Balance Display | ✅ | ✅ | Firestore or API |
| Quick Actions | ✅ | ✅ | Same predefined commands |
| Chat History | Zustand + AsyncStorage | Zustand + localStorage | Same store structure |
| Transaction List | ✅ | ✅ | Firestore |
| Transaction Search | ✅ | ✅ | Client-side filter |
| KYC Upload | expo-document-picker | `<input type="file">` | Different picker, same upload |
| Selfie Capture | expo-camera | `getUserMedia` | Different capture, same upload |
| Theme Toggle | ✅ | ✅ | Same Zustand store |
| Wake Word | ✅ | ✅ (Web Speech continuous) | Different implementation |
| Biometrics | expo-local-authentication | WebAuthn | Future phase |
| Push Notifications | expo-notifications | Web Push API | Future phase |
| Offline Mode | AsyncStorage cache | Service Worker / PWA | Future phase |

---

## 15 · Estimated Timeline

| Phase | Work | Duration |
|-------|------|----------|
| 1 | Scaffold + Design System | 2 hours |
| 2 | Firebase + Auth | 3 hours |
| 3 | Landing Page | 2 hours |
| 4 | Home / AI Chat | 4 hours |
| 5 | Voice + AI Polish | 2 hours |
| 6 | Transactions | 2 hours |
| 7 | KYC + Settings | 2 hours |
| 8 | Polish + Deploy | 2 hours |
| **Total** | | **~19 hours** |

---

## 16 · Pre-Implementation Checklist

Before building, confirm:

- [ ] Firebase Auth enabled (email/password provider) in Firebase Console
- [ ] Cloud Firestore database created in Firebase Console
- [ ] Firebase web app registered → copy config to `.env.local`
- [ ] Backend API (`/backend`) is accessible (local or deployed URL)
- [ ] Paystack API keys (test + live) from verified business account
- [ ] OpenAI API key configured in backend `.env`
- [ ] Whizer logo and icon images available in `/landing/assets/`
- [ ] Confirm OK to proceed with build

---

## 17 · Post-Launch Roadmap

| Priority | Enhancement | Timeline |
|----------|------------|----------|
| P0 | Custom domain (whizer.io or app.whizer.io) | Week 1 |
| P1 | Firebase Analytics integration | Week 1 |
| P1 | Error monitoring (Sentry) | Week 1 |
| P2 | Password reset flow | Week 2 |
| P2 | Google / Apple social sign-in | Week 2 |
| P2 | PWA support (manifest + service worker) | Week 2 |
| P3 | Email verification on signup | Week 3 |
| P3 | Notification system (web push) | Week 3 |
| P4 | Backend migration (Firebase → custom NestJS/PostgreSQL) | Month 2-3 |

---

**Document Version:** 2.0
**Last Updated:** February 8, 2026
**Status:** Awaiting Approval
