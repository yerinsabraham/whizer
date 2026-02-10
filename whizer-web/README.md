# Whizer Web Application

Next.js 16.1.6 web application with Firebase backend for AI-powered voice and text payments.

## Architecture

### Frontend
- **Framework**: Next.js 16.1.6 (App Router, Turbopack)
- **Styling**: Tailwind CSS with custom dark theme
- **State Management**: Zustand (auth, chat, settings stores)
- **Deployment**: Firebase Hosting (static export)
- **Build Output**: `out/` directory

### Backend
- **Runtime**: Firebase Cloud Functions (Node.js 20)
- **Framework**: Express.js with TypeScript
- **Location**: `functions/` directory
- **Pattern**: Single `/api` Cloud Function with Express Router
- **Deployment Region**: us-central1

### Key Features

#### Voice Recording
- **Silence Detection**: Auto-stops after 2 seconds of silence
- **Visual Feedback**: Real-time audio level visualization (5 frequency bars)
- **Transcription**: OpenAI Whisper API integration
- **States**: Recording → Transcribing → Processing

#### AI Intent Parsing
- **Model**: GPT-4 with structured JSON output
- **Currency**: Nigerian Naira (NGN) only - rejects other currencies
- **Default Currency**: NGN when user doesn't specify
- **Intent Types**: Transfer, Airtime, Bill Payment
- **Validation**: Real-time bank account validation via Flutterwave

#### Contact Management
- **Auto-trigger Modal**: Opens when AI detects missing beneficiary details
- **Name Pre-fill**: Extracts beneficiary name from voice command
- **Auto-retry**: After saving contact, original intent retries automatically
- **Storage**: Firestore with user authentication

#### Transaction Security
- **PIN Protection**: 4-digit PIN setup and verification
- **Session Management**: Firebase Authentication
- **Validation**: Account name matching before transfer

## Project Structure

```
whizer-web/
├── app/                          # Next.js App Router pages
│   ├── home/                     # Main chat interface
│   ├── login/                    # Authentication
│   └── signup/                   # User registration
├── components/
│   ├── auth/                     # Auth components (LoginForm, SignupForm, AuthGuard)
│   ├── chat/                     # Chat UI components
│   │   ├── ChatContainer.tsx     # Message display + voice recorder
│   │   ├── ChatComposer.tsx      # Text input + bottom mic button
│   │   ├── VoiceRecorder.tsx     # Voice recording with silence detection
│   │   ├── ContactModal.tsx      # Add beneficiary details
│   │   └── PinModal.tsx          # PIN verification
│   ├── home/                     # Dashboard components
│   └── layout/                   # AppShell, navigation
├── stores/
│   ├── auth-store.ts             # Authentication state
│   ├── chat-store.ts             # Messages, intents, modals
│   └── settings-store.ts         # User preferences
├── services/
│   └── api/
│       ├── client.ts             # API call wrapper
│       ├── auth.ts               # Firebase auth service
│       ├── database.ts           # Firestore operations
│       ├── intents.ts            # Intent parsing API
│       └── pin.ts                # PIN management
├── types/
│   ├── index.ts                  # Core types (User, Action, IntentResponse)
│   └── transaction.ts            # Transaction and Contact types
├── functions/                     # Firebase Cloud Functions
│   ├── src/
│   │   └── index.ts              # Express router with all API routes
│   ├── package.json
│   └── tsconfig.json
├── out/                          # Build output (static export)
├── .env.local                    # Environment variables
└── firebase.json                 # Firebase config with hosting rewrites
```

## Development Setup

### Prerequisites
- Node.js 18+
- Firebase CLI: `npm install -g firebase-tools`
- Firebase project with:
  - Firestore Database
  - Authentication (Email/Password enabled)
  - Cloud Functions
  - Hosting

### Installation

1. **Install frontend dependencies**:
   ```bash
   npm install
   ```

2. **Install functions dependencies**:
   ```bash
   cd functions
   npm install
   cd ..
   ```

3. **Configure environment variables**:
   
   Create `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` with your Firebase configuration (from Firebase Console → Project Settings):
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
   NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
   
   # Paystack Public Key
   NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_test_...
   ```

4. **Configure Secrets in Firebase Secret Manager**:
   
   **IMPORTANT**: API keys and secrets are managed securely in Firebase Secret Manager, not in `.env` files.
   
   See [SECRETS_SETUP.md](./SECRETS_SETUP.md) for detailed instructions.
   
   Quick setup:
   ```bash
   # Set OpenAI API Key
   firebase functions:secrets:set OPENAI_API_KEY
   
   # Set Paystack Secret Key
   firebase functions:secrets:set PAYSTACK_SECRET_KEY
   ```

### Running Development Server

```bash
# Start Next.js dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Testing Functions Locally

```bash
# Start Firebase emulators (functions + firestore + auth)
firebase emulators:start

# Or just functions
firebase emulators:start --only functions
```

## Deployment

### Build

```bash
# Build Next.js static export
npm run build
```

Output will be in `out/` directory.

### Deploy to Firebase

```bash
# Deploy both hosting and functions
firebase deploy --only "functions,hosting"

# Deploy only hosting (faster for frontend-only changes)
firebase deploy --only hosting

# Deploy only functions (backend changes)
firebase deploy --only functions
```

**Production URL**: https://whizer-3d6a5.web.app

### Deployment Configuration

See `firebase.json`:
- **Hosting**: Serves static files from `out/`
- **Rewrites**: `/api/**` routes to Cloud Function (eliminates CORS)
- **Functions**: Node.js 20 runtime, source in `functions/`

## API Routes

All routes are prefixed with `/api` and handled by the Express router in `functions/src/index.ts`:

### Voice & Intent
- `POST /api/transcribeAudio` - Transcribe audio (Whisper)
  ```json
  { "audioBase64": "...", "fileExtension": "webm" }
  ```

- `POST /api/parseIntent` - Parse user command into structured intent
  ```json
  { "command": "Send 5000 naira to John" }
  ```

### Payments
- `POST /api/sendMoney` - Execute transfer
- `POST /api/confirmPayment` - Confirm pending payment
- `POST /api/buyAirtime` - Purchase airtime
- `POST /api/payBill` - Pay utility bills

### PIN Management
- `POST /api/setupPin` - Create new PIN
- `POST /api/verifyPin` - Verify PIN for transactions
- `GET /api/hasPin` - Check if user has PIN set up

### User Data
- `POST /api/saveContact` - Add beneficiary to contacts
- `GET /api/getContacts` - Retrieve saved contacts
- `POST /api/logTransaction` - Record transaction
- `GET /api/getTransactions` - Fetch transaction history

## Key Technologies

- **Next.js 16.1.6** - React framework with App Router
- **Turbopack** - Fast bundler for dev and build
- **Tailwind CSS** - Utility-first styling
- **Framer Motion** - Animations (modals, transitions)
- **Zustand** - Lightweight state management
- **Firebase** - BaaS (Auth, Firestore, Functions, Hosting)
- **OpenAI GPT-4** - Intent parsing (structured JSON output)
- **OpenAI Whisper** - Voice transcription
- **TypeScript** - Type safety across frontend and backend

## Recent Updates

### Voice UX Improvements
- ✅ **Auto-stop on silence**: Recording stops after 2 seconds of quiet
- ✅ **Visual feedback**: "Transcribing..." state with animated dots
- ✅ **Synced controls**: Bottom mic button mirrors center animation state

### Currency & Localization
- ✅ **NGN-only**: AI rejects non-Naira currencies with helpful message
- ✅ **Smart defaults**: Amounts without currency default to NGN

### Contact Management
- ✅ **Auto-trigger modal**: Opens when AI needs beneficiary details
- ✅ **Name extraction**: Pre-fills contact name from voice command
- ✅ **Seamless flow**: Saves contact → retries original intent automatically

### Backend Migration
- ✅ **Express Router**: Consolidated 7 Cloud Functions into single `/api` endpoint
- ✅ **CORS elimination**: Firebase Hosting rewrites solve all CORS issues
- ✅ **TypeScript**: Full type safety in Functions code

## Troubleshooting

### Build Errors
- Ensure all environment variables are set in `.env.local`
- Clear `.next` cache: `rm -rf .next out`
- Rebuild functions: `cd functions && npm run build && cd ..`

### Firebase Deployment
- Login: `firebase login`
- Switch project: `firebase use your-project-id`
- Check Functions logs: `firebase functions:log`

### CORS Issues
- Should not occur due to Firebase Hosting rewrites
- If testing locally, ensure emulators are running
- Production: `/api/**` automatically proxies to Cloud Function

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Firebase Functions](https://firebase.google.com/docs/functions)
- [OpenAI API](https://platform.openai.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Zustand](https://github.com/pmndrs/zustand)
