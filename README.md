# Kavidhai: English to poetic Tamil

Get an API key at https://aistudio.google.com

## Back end (Python 3.10+)
    cd backend
    python -m venv venv
    source venv/bin/activate      # Windows: venv\Scripts\activate
    pip install -r requirements.txt
    cp .env.example .env          # then paste your key into .env
    uvicorn main:app --reload

## Front end (Node 18+), in a second terminal
    cd frontend
    npm install
    npm run dev

Open http://localhost:5173 in Chrome.
If the model name is rejected, add GEMINI_MODEL=<name> to .env.
Never commit .env to GitHub.
