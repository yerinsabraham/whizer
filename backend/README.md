# Whizer AI Backend

FastAPI service that powers the AI/intent-parsing layer for Whizer.

## Local setup

1. Create and activate a Python 3.11+ virtual environment.
2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Copy `.env.example` to `.env` and add your secrets:

```bash
cp .env.example .env
```

Populate at least the following values:

| Variable              | Description                                                        |
| --------------------- | ------------------------------------------------------------------ |
| `BACKEND_BASE_URL`    | Public URL the Expo app will call (e.g. `https://api.whizer.com`). |
| `OPENAI_API_KEY`      | API key used for GPT text/voice/image parsing.                     |
| `FLW_SECRET_KEY`      | Flutterwave secret for validation & transfers.                     |
| `EXPO_PUBLIC_API_URL` | Mirror of the public API so Expo can inject it at build time.      |

4. Run the server:

```bash
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000` with docs at `/docs`.

## Project structure

```
backend/
  app/
    routes/
      intents.py
    schemas.py
    settings.py
    main.py
  .env.example
  requirements.txt
```

Extend `app/routes/intents.py` with real AI logic once your models are ready.
