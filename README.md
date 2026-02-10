# Whizer

Whizer is an AI-powered fintech and payment ecosystem that makes sending money as natural as speaking. The platform combines voice, text, AI automation, and dedicated hardware to move money instantly.

## Repository Structure

- **`whizer-web/`** - Next.js web application (production)
  - Frontend: Next.js 16.1.6 with Turbopack, static export
  - Backend: Firebase Functions with Express.js router (TypeScript)
  - Deployed to Firebase Hosting + Cloud Functions
  
- **`whizer/`** - React Native mobile app (in development)
  - Expo-based mobile client for iOS and Android
  
- **`backend/`** - Legacy Python/FastAPI prototype (deprecated)
  - Reference implementation of AI intent parsing logic
  - Now replaced by TypeScript Firebase Functions
  
- **`landing/`** - Marketing landing page

## Documentation

- `whizer-prd.md` - Product requirements and vision
- `technical-overview.md` - System architecture overview
- `WEB-APP-IMPLEMENTATION-PLAN.md` - Web app development roadmap
- `frontend-overview.md` - Mobile app (React Native) build plan

## Quick Start (Web App)

### Prerequisites
- Node.js 18+
- Firebase CLI (`npm install -g firebase-tools`)
- Firebase project with Firestore, Authentication, and Functions enabled

### Environment Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/thesarahoba/whizer-v1.git
   cd whizer-v1/whizer-web
   ```

2. Install dependencies:
   ```bash
   npm install
   cd functions && npm install && cd ..
   ```

3. Configure environment variables:
   ```bash
   cp .env.local.example .env.local
   ```
   
   Required variables:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_OPENAI_API_KEY` (for client-side API calls)

4. Set up Firebase Functions environment:
   ```bash
   firebase functions:config:set \
     openai.key="your-openai-api-key" \
     flutterwave.secret="your-flw-secret-key"
   ```

### Development

```bash
# Run Next.js dev server
npm run dev

# Firebase Functions local emulator
firebase emulators:start
```

### Deployment

```bash
# Build Next.js static export
npm run build

# Deploy to Firebase (functions + hosting)
firebase deploy --only "functions,hosting"
```

**Live URL**: https://whizer-3d6a5.web.app

## Current Architecture

### Backend (Firebase Functions)
- **Runtime**: Node.js 20, TypeScript
- **Framework**: Express.js router pattern
- **Single endpoint**: `/api` Cloud Function (us-central1)
- **Routes**:
  - `POST /api/transcribeAudio` - Whisper voice transcription
  - `POST /api/parseIntent` - AI intent parsing (GPT-4 structured output)
  - `POST /api/sendMoney` - Transfer execution
  - `POST /api/confirmPayment` - Payment confirmation
  - PIN management, contact storage, transaction logging

### Frontend (Next.js)
- **Framework**: Next.js 16.1.6 with Turbopack
- **Styling**: Tailwind CSS with custom dark theme
- **State**: Zustand stores (auth, chat, settings)
- **Key Features**:
  - Voice recording with **silence detection** (auto-stops after 2s quiet)
  - Real-time audio visualization
  - AI-powered contact modal (auto-opens when beneficiary details missing)
  - **Currency**: Nigerian Naira (NGN) only
  - PIN-protected transactions
  - Firebase Authentication integration

### Deployment
- **Hosting**: Firebase Hosting (static export)
- **Functions**: Firebase Cloud Functions (2nd gen, Node.js 20)
- **Database**: Firestore
- **Auth**: Firebase Authentication
- **CORS**: Eliminated via Firebase Hosting rewrites (`/api/**` → Cloud Function)

## Key Recent Updates

1. ✅ Migrated from 7 separate Cloud Functions to single Express router
2. ✅ Added auto-stop voice recording on silence (2-second threshold)
3. ✅ Restricted currency to NGN only (AI rejects other currencies)
4. ✅ Implemented contact modal with auto-trigger on missing beneficiary
5. ✅ Synced bottom mic button with center recording animation
6. ✅ Added "Transcribing..." visual feedback

## Mobile App (In Development)

The React Native mobile app (`whizer/` directory) is under development. Current focus is on the web application.

## Contributing

See individual directory READMEs for detailed setup instructions. The main development activity is currently in `whizer-web/`.
