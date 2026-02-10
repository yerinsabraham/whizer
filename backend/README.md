# Whizer AI Backend (Legacy Python)

**⚠️ DEPRECATED**: This Python/FastAPI backend has been replaced by Firebase Functions (TypeScript/Express).

**Current backend location**: `../whizer-web/functions/`

The AI/intent-parsing layer is now deployed as Firebase Cloud Functions with an Express router.

## Migration Notes

This directory contains the legacy Python implementation that was used for initial prototyping. The production system now uses:

- **Runtime**: Node.js 20 on Firebase Functions (2nd gen)
- **Framework**: Express.js with TypeScript
- **Deployment**: Firebase Functions (`firebase deploy --only functions`)
- **Endpoint**: Single `/api` Cloud Function with Express Router pattern
- **AI Services**: 
  - OpenAI GPT-4 for intent parsing (structured JSON output)
  - Whisper for voice transcription
  - Bank validation via Flutterwave APIs
  - Contact enrichment and memory system

## Python Reference Implementation

The Python code in this directory demonstrates the original AI logic:

- `app/services/intent_parser.py` - Heuristic parsing (regex-based fallback)
- `app/services/contact_memory.py` - Contact matching and enrichment
- `app/services/bank_validator.py` - Account validation integration
- `app/schemas.py` - Pydantic models (now TypeScript interfaces)
- `app/routes/ai_intents.py` - OpenAI integration patterns

These patterns have been ported to TypeScript in the Firebase Functions implementation.

## Current Production Architecture

See `../whizer-web/README.md` for the active Firebase-based backend documentation.
