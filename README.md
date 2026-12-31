# SpendWise AI

An AI-powered influencer campaign planning and budget optimization platform.

## Project Structure

```text
spendwise-ai/
├── backend/
│   ├── main.py             # FastAPI application with CORS and /health endpoint
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # HTML entry point
│   ├── package.json        # Node dependencies and scripts
│   ├── vite.config.js      # Vite + React + Tailwind CSS configuration
│   └── src/
│       ├── App.jsx         # SpendWise AI dashboard & backend health check
│       ├── index.css       # Tailwind CSS import
│       └── main.jsx        # React root entry point
└── README.md
```

## Setup & Running Locally

### 1. Start the Backend (FastAPI)

Open a terminal in the project root (`spendwise-ai/`):

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Verify in your browser or terminal:
- http://localhost:8000/health

### 2. Start the Frontend (React + Vite + Tailwind CSS)

Open a **second** terminal in the project root (`spendwise-ai/`):

```bash
cd frontend
npm install
npm run dev
```

Open the URL shown in the terminal (usually http://localhost:5173) and click **Check Backend Connection**.
