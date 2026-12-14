# Dice & Dominate - Python FastAPI Backend

This is the standalone Python FastAPI backend for **Dice & Dominate**.

## Quickstart

```bash
# 1. Create a virtual environment
python3 -m venv venv
source venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Export your Gemini API key
export GEMINI_API_KEY="your-gemini-api-key"

# 4. Run the FastAPI development server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## Features

- **Smart Dice Roll Transaction**: Guaranteed no repeated chores for any player on the same day, preventing chore hoarding.
- **Gemini AI Referee**: Multimodal photo verification checking cleanliness against custom guidelines and returning structured confidence scoring.
- **Deadline Expiration & Stealing Engine**: Automatic deadline checks, -5 penalty to expired owners, +50% claim bounty.
- **Original Data Upload**: Upload custom household chore sets and tune effort ratings directly.
- **Fairness Meter**: Live calculations for household chore equity.
