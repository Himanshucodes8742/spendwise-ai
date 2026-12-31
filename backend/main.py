import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from routers.ai import router as ai_router
from routers.ml import router as ml_router
from services.ml_service import ml_service


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Load trained ML models once during application startup."""
    ml_service.load_models()
    yield


app = FastAPI(title="SpendWise AI API", lifespan=lifespan)

# Configure CORS so the React + Vite frontend can call this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ml_router)
app.include_router(ai_router)


@app.get("/health")
def health_check():
    """Simple health check endpoint to verify backend connectivity."""
    return {
        "status": "ok",
        "service": "SpendWise AI",
        "message": "Backend is running and connected.",
    }
