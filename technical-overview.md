Whizer — Technical Architecture
> **Current Implementation Status (Feb 2026)**  
> **Production**: Web application (Next.js + Firebase) - https://whizer-3d6a5.web.app  
> **In Development**: React Native mobile app  
> **Backend**: Firebase Cloud Functions with Express.js (replaced original AWS/NestJS plan)  
> 
> This document describes both the original architectural vision (AWS-based) and the current Firebase implementation. See Section 3 for current backend details.
0) Purpose & Scope

Define a scalable, secure, AI-first payments platform:

Phase 1: Mobile app (React Native) with voice/text payments, “Pay with Whizer” cross-app triggers, account validation, transfers, bills/airtime.

Phase 2: AI insights, cross-app overlays/keyboard/share extension, WhatsApp confirmation bot.

Phase 3+: Whizer Card ecosystem (virtual → smart display BLE → flagship AI card).

Environments: dev, staging, prod (separate AWS accounts, separate secrets).

1) High-Level System Diagram (current + near-term)
[React Native App] ───────────────┐
  - Voice/Text UI                  │ HTTPS (JWT)
  - Android Overlay/Service        │
  - iOS Share Ext & Keyboard       ▼
                              [API Gateway/ALB]
                                     │
                       ┌─────────────┴─────────────┐
                       ▼                           ▼
                [Whizer API]                  [Webhooks API]
                 (NestJS/Node)                 (idempotent)
                       │
           ┌───────────┼───────────┐
           ▼           ▼           ▼
   [Payments Svc] [AI/NLU Svc] [KYC Svc]
   PSP adapters   STT/NLU/OCR   BVN/ID/Liveness
           │           │           │
           ▼           ▼           ▼
     Paystack/        OpenAI/   Dojah/SmileID
     Flutterwave      Azure STT

           ┌────────────────────────────────────────────┐
           │                 Data Layer                 │
           │  Postgres (RDS) | Redis | S3 | Feature Store│
           └────────────────────────────────────────────┘

         Observability: CloudWatch + OTEL + Sentry + Mixpanel
         AuthN/AuthZ: Cognito (JWT), device binding, mTLS to partners


Future (Card):

Mobile app ↔ card via BLE (Nordic nRF) + Secure Element (NXP) + E-Ink status.

Voice “Hey Whizer” on card (edge AI) → BLE → app → backend.

## 2) Client Architecture

> **Note**: The web application (Next.js) is currently in production. Mobile app (React Native) is planned.  
> Web app features: Voice recording with silence detection, AI intent parsing, NGN-only currency, contact management.

### 2.1) Web Application (Production)

**Tech Stack**
- Next.js 16.1.6 (App Router, Turbopack)
- Firebase Hosting (static export)
- Zustand for state management
- Framer Motion for animations
- TypeScript throughout

**Live URL**: https://whizer-3d6a5.web.app

**Key Features Implemented**
- ✅ Voice recording with **auto-stop on silence** (2-second threshold)
- ✅ Real-time audio visualization (5 frequency bars)  
- ✅ AI contact modal (auto-opens when beneficiary details missing)
- ✅ **NGN-only** currency (rejects USD, EUR, etc.)
- ✅ Smart currency defaults (no currency = NGN)
- ✅ PIN-protected transactions
- ✅ Firebase Authentication integration

**Voice UX Flow**
1. User taps mic button
2. Recording starts with live audio visualization
3. **Silence detection**: Auto-stops after 2s of quiet (no manual stop needed)
4. "Transcribing..." indicator appears
5. Audio → Whisper API → text
6. Text → GPT-4 → structured intent
7. If beneficiary missing → Contact modal opens (name pre-filled)
8. User adds bank details → saves → intent retries automatically
9. PIN modal for confirmation
10. Transaction executes

### 2.2) Mobile Application (Planned - React Native)

Framework: React Native (Expo EAS for builds)

Structure

/src
  /screens (Onboarding, Auth, Home, Pay, Transactions, Card, Settings)
  /components (MicButton, ConfirmSheet, TxItem, BalanceTile, etc.)
  /navigation (Stack, Tabs)
  /services (apiClient.ts, payments.ts, ai.ts, storage.ts)
  /state (zustand stores: user, tx, card, ui)
  /hooks (useIntent, useSpeech, useClipboardTrigger)
  /theme (colors, typography, spacing, shadows)
  /utils (formatCurrency, bankDictionary, validators)


Key UX Modules

Voice: react-native-voice capture → backend STT or on-device where possible; TTS via expo-speech.

Text: natural language input box with examples.

Cross-App Triggers:

Android: AccessibilityService bubble (“Pay with Whizer”) + clipboard detector.

iOS: Share Extension (text/screenshot to Whizer) + Keyboard extension suggestion (“Pay with Whizer ⚡”).

Deep Links / App Links: whizer://pay?... and universal links.

State & Data

Zustand stores + React Query for server cache.

Secure storage via expo-secure-store (tokens, keys).

Biometric auth via expo-local-authentication.

Design System (luxury-minimal)

Colors: black #0B0B0B, dark surface #161616, greys #2E2E2E/#8F8F8F, white #FFFFFF, subtle accent silver.

Motion: Reanimated micro-interactions, 200–250ms ease-in-out.

Components are dark, airy, with crisp typography (Inter/Manrope).

## 3) Backend Architecture

**Current Implementation: Firebase Functions + Express (TypeScript)**

The production backend runs on Firebase Cloud Functions (2nd gen) with an Express.js router pattern.

### Core Stack
- **Runtime**: Node.js 20
- **Framework**: Express.js with TypeScript
- **Platform**: Firebase Cloud Functions (us-central1)
- **Deployment**: Single `/api` Cloud Function with Express Router
- **CORS Solution**: Firebase Hosting rewrites (`/api/**` → Cloud Function)

### API Routes (Express Router)

All routes handled by single Cloud Function at `/api`:

**Voice & AI**
- `POST /api/transcribeAudio` - OpenAI Whisper transcription
- `POST /api/parseIntent` - GPT-4 structured intent parsing

**Payments**
- `POST /api/sendMoney` - Transfer execution
- `POST /api/confirmPayment` - Payment confirmation  
- `POST /api/buyAirtime` - Airtime purchase
- `POST /api/payBill` - Bill payment

**User & Data**
- `POST /api/setupPin` - Create transaction PIN
- `POST /api/verifyPin` - Verify PIN
- `GET /api/hasPin` - Check PIN status
- `POST /api/saveContact` - Add beneficiary
- `GET /api/getContacts` - List contacts
- `POST /api/logTransaction` - Record transaction
- `GET /api/getTransactions` - Transaction history

### AI/NLU Service

**Intent Parsing**
- **Primary**: OpenAI GPT-4 with structured JSON schema enforcement
- **Fallback**: Heuristic regex-based parser (zero-dependency)
- **Currency**: Nigerian Naira (NGN) only - rejects other currencies
- **Default**: NGN when user doesn't specify currency
- **Features**:
  - Contact enrichment and name matching
  - Real-time bank account validation (Flutterwave)
  - Missing field detection with follow-up questions
  - Confidence scoring

**Voice Transcription**
- OpenAI Whisper API
- Supports: m4a, mp4, aac, wav, mpeg, 3gpp (max 10MB)
- Auto-silence detection on frontend (stops after 2s quiet)

### Data Layer

**Firestore Collections**
- `users` - User profiles, KYC status
- `contacts` - Saved beneficiaries with bank details
- `transactions` - Transfer history with metadata
- `pins` - Hashed PINs for transaction verification
- `intents` - Parsed intent history for analytics

**Storage**
- Firebase Storage for receipts and documents (future)
- Secure client-side storage via browser localStorage (encrypted)

### External Services

**Payment Service Provider**
- Flutterwave: Account validation, transfers, bills/airtime
- Webhook handling for async payment updates

**AI Services**  
- OpenAI GPT-4: Intent parsing with structured output
- OpenAI Whisper: Voice-to-text transcription

### Authentication & Security
- Firebase Authentication (Email/Password, future: Phone)
- JWT tokens with automatic refresh
- 4-digit PIN protection for transactions
- Firestore security rules for data access control

### Infrastructure (Firebase)
- **Hosting**: Static Next.js export served via Firebase Hosting CDN
- **Functions**: Cloud Functions (2nd gen) with Express
- **Database**: Firestore (NoSQL, real-time sync)
- **Auth**: Firebase Authentication
- **Monitoring**: Firebase App Monitoring + Cloud Logging
- **Secrets**: Firebase Functions config + Cloud Secret Manager

### Deployment
```bash
# Build frontend
npm run build

# Deploy both hosting and functions
firebase deploy --only "functions,hosting"
```

**Production URL**: https://whizer-3d6a5.web.app

### Migration from FastAPI
The original Python/FastAPI backend has been fully replaced by the Firebase Functions implementation. The Python code remains in `backend/` as reference for the AI logic patterns, which have been ported to TypeScript.

4) Data Model (selected tables)

users(id, email, phone, country, created_at, status)
kyc_profiles(user_id, level, bvn, id_type, status, updated_at)
payment_methods(user_id, type[bank,card,wallet], provider, token,last4)
beneficiaries(user_id, bank_code, account_number, account_name, alias)
intents(id, user_id, raw_text, type[transfer,bill,airtime], entities JSONB, confidence, created_at)
transactions(id, user_id, type, amount, currency, beneficiary_id, psp_ref, status[pending,success,failed], created_at)
receipts(transaction_id, s3_key, hash)
audit_logs(actor, action, resource, ts, ip, device)

Indexes on transactions(user_id, created_at), beneficiaries(user_id, account_number).

5) External Integrations

PSPs: Paystack/Flutterwave/Mono/Stitch

Resolve account: GET /bank/resolve?account_number&bank_code

Transfer: POST /transfer with idempotency key

Bills/Airtime: provider-specific endpoints

Identity/KYC: Dojah/SmileID (BVN, ID OCR, liveness)

AI: STT (Whisper/Azure), LLM parsing (structured JSON), OCR (Vision API)

WhatsApp Cloud API: confirmation links, low-risk queries

Push: FCM/APNs

All partner calls via outbound NAT, IP allowlist if supported, HMAC where available, exponential backoff + circuit breakers.

6) API Surface (representative REST)
POST   /auth/signup
POST   /auth/login
POST   /auth/refresh
POST   /kyc/submit
GET    /beneficiaries
POST   /beneficiaries
POST   /ai/parse-intent         // { text|speech_id|image_id } -> { type, entities, confidence }
POST   /payments/resolve        // { bank_code, account_number } -> { account_name }
POST   /payments/transfer       // idempotent-key header; returns tx_id
GET    /transactions            // paginated, filters
GET    /transactions/:id/receipt
POST   /webhooks/psp            // HMAC verified


Idempotency: All money-moving endpoints require Idempotency-Key header (UUID v4).

7) Key Flows (sequence)
A) Voice/Text → Transfer (in-app)
App: capture voice → send to AI Svc (STT) → text
App: POST /ai/parse-intent {text}
API: returns {type:"transfer", amount, bank_code, acct_number, memo?}
App: show ConfirmSheet (verified name via /payments/resolve)
User: FaceID/PIN confirm
App: POST /payments/transfer (Idempotency-Key)
API: PSP transfer → await webhook → finalize tx status
App: shows success, stores receipt link

B) “Pay with Whizer” from Instagram/WhatsApp (overlay/share)
User long-presses text → OS shows “Share” (iOS) or overlay button (Android)
Share payload → App deep link: whizer://pay?acct=...&bank=...&name=...
App: auto /payments/resolve → show verified name
User enters amount → confirm → /payments/transfer

C) Screenshot → Pay
App: share image to Whizer → upload to S3 → AI OCR
AI: extract bank + acct → App confirms → resolve → transfer

D) WhatsApp confirm-to-pay
User sends "/pay acct amount bank" to WA bot (optional)
Bot responds with deep link: whizer://confirm?payload=...
App opens confirm screen → biometric → transfer

E) (Future) Card balance check
User taps card button → BLE wake
Card -> App: balance request (encrypted BLE)
App -> API: GET balance
App -> Card: push balance; card E-Ink shows value; short timeout sleep

8) Security Architecture

Auth: Cognito hosted UI (optional), JWT access (5–10 min), refresh tokens, device binding (device ID + attest).

Transport: TLS 1.3 everywhere; mTLS/IP allowlist to sensitive partners where supported.

Secrets: AWS Secrets Manager; never in repo; CI via OIDC to AWS.

Storage: RDS encryption at rest (KMS), S3 SSE-KMS, Redis TLS.

PII: Minimize; redact logs; no raw audio stored by default (opt-in).

Fraud (Phase-2): velocity/risk rules, device fingerprint, feature store → risk score gating.

Compliance: NDPR/GDPR, PCI DSS scope minimized (no PAN storage in app/backend), EMV for cards later.

Webhooks: HMAC verify; replay protection; idempotent upserts.

9) Performance, Reliability & Observability

SLOs: API p95 < 300ms (excluding PSP), end-to-end pay p95 < 6s.

Caching: Redis for bank lists, rates, name-match memoization (short TTL).

Queues (later): SQS/Kinesis for async receipts, analytics, heavy OCR/AI.

Tracing/Logs: OpenTelemetry traces → CloudWatch; Sentry for exceptions; Mixpanel for product analytics.

Dashboards/Alerts: PSP error rate, webhook lag, AI parse confidence < threshold, tx success rate, p95 latency.

DR/Backups: RDS automated snapshots; restore drills quarterly; multi-AZ RDS; S3 object-lock receipts.

10) CI/CD & Quality

CI: GitHub Actions—lint, test, type-check, build.

Mobile: Expo EAS builds to TestFlight/Play Internal; feature flags per environment.

Infra: Terraform plan/apply gated, env-segregated.

Testing:

Unit (Jest), component (RTL), e2e (Detox/Appium).

Contract tests with PSP sandbox.

AI eval set: intent extraction F1, regression gates.

11) Configuration & Feature Flags

Remote config (app): toggle overlay, OCR, WhatsApp bot, new bank adapters.

Kill switches: disable specific PSP routes; route to fallback.

Rate limits: per user/device/IP; burst + sustained.

12) Error Handling & UX Guarantees

Every risky action shows verified name + bank + amount.

Clear error states:

PSP down → “We’re retrying. You’ll get a push update.”

Name mismatch → “This account name doesn’t match. Double-check before sending.”

Network offline → queue intent for retry, never auto-send without confirm.

Idempotent replays safe; duplicate-payment guard in UI + API.

13) Roadmap Alignment (Frontend ↔ Backend)

Now (MVP): voice/text → parse → resolve → confirm → transfer; clipboard/share triggers; bills/airtime; receipts; minimal insights.

Next: Android overlay; iOS keyboard; WhatsApp confirm bot; AI insights; fraud rules.

Card: virtual card mgmt; later smart card BLE; later AI card.

14) Tech Choices (version guidance)

RN/Expo SDK latest LTS; React 18; TS 5.x

NestJS 10; Node 20 LTS

Postgres 15; Redis 7

OpenAI Whisper/Azure STT; LLM with structured JSON schema

AWS: API Gateway, ALB, ECS Fargate, RDS, ElastiCache, S3, CloudFront, WAF, Secrets Manager

15) Non-Functional Requirements

Accessibility: large touch targets, screen reader labels, high contrast variants.

Localization: EN baseline; Pidgin/FR scaffolding (i18n keys).

Privacy: data export/delete endpoints; retention policies (TX + receipts vs logs).

Analytics: strictly event-level, no sensitive payloads.

16) Future: Whizer Card Architecture (reference)

Hardware Stack

Secure Element (EMV), BLE SoC (Nordic), MCU (Ambiq), E-Ink strip, capacitive button, thin Li-ion, optional MEMS mic + edge AI.
Protocol

Card ↔ App: BLE (AES session keys, rolling), TLV messages; OTA firmware via app.
App Integration

Card Pairing (BLE + challenge/response), display balance push, freeze/unfreeze, dynamic limits, logs.

17) Risks & Mitigations

OS limitations (iOS overlays) → Use Share Extension + Keyboard extension.

PSP downtime → queue + retries + graceful UX; multiple PSP adapters + routing.

AI misparse → regex backstop, confidence thresholds, human-readable confirms.

Fraud/social engineering → verified name badge from bank; strong MFA; anomaly prompts.

18) Deliverables Checklist

 RN app skeleton + theme + nav

 Voice/Text capture + AI parse integration

 Resolve/Transfer flows (with idempotency)

 Confirm sheets with verified name badge

 Clipboard/share triggers (iOS/Android)

 Transactions & receipts (PDF)

 Bills/airtime flows

 Push notifications (status updates)

 KYC onboarding

 Observability + error handling

 Feature flags & remote config

 CI/CD pipelines

 Security hardening (biometrics, secure store)