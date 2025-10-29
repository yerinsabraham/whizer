# Whizer

Whizer is an AI-powered fintech and payment ecosystem that aims to make sending money as natural as speaking. The platform combines voice, text, AI automation, and dedicated hardware to move money instantly across borders.

## Repository Contents

- `whizer-prd.md`: Product requirement document that captures the product vision, user journeys, and functional specifications for Whizer.

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/thesarahoba/whizer-v1.git
   ```
2. Copy the provided environment templates and add your secrets:
   ```bash
   cp env.example .env
   cp backend/.env.example backend/.env
   ```
   Populate `OPENAI_API_KEY`, `FLW_SECRET_KEY`, and the public API base URL before running either app. Both Backend (FastAPI) and Expo read from these files.
3. Spin up the backend:
   ```bash
   cd backend
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
4. Run the Expo client:
   ```bash
   cd whizer
   npm install
   npm run start
   ```
   The Expo runtime will read `EXPO_PUBLIC_API_URL` and route all requests through `src/services/api.js`.

## Contributing

Contribution guidelines and technical implementation details will be added as the project evolves. For now, please review the PRD and share feedback or proposed updates via pull requests.
