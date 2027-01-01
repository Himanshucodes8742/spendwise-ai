import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import DatabaseConfigError, DatabaseConnectionError, check_db_health, reset_db_cache
from routers.ai import router as ai_router
from routers.campaigns import router as campaigns_router
from routers.intelligence import router as intelligence_router
from routers.ml import router as ml_router
from services.ml_service import ml_service


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Load trained ML models once during startup and dispose DB pool on shutdown."""
    ml_service.load_models()
    yield
    reset_db_cache()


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
app.include_router(campaigns_router)
app.include_router(intelligence_router)


@app.exception_handler(DatabaseConfigError)
async def handle_db_config_error(_request: Request, exc: DatabaseConfigError):
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": str(exc)},
    )


@app.exception_handler(DatabaseConnectionError)
async def handle_db_connection_error(_request: Request, exc: DatabaseConnectionError):
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": str(exc)},
    )


@app.get("/health")
def health_check():
    """Simple health check endpoint to verify backend connectivity."""
    return {
        "status": "ok",
        "service": "SpendWise AI",
        "message": "Backend is running and connected.",
    }


@app.get("/health/db")
def database_health_check():
    """Verify Neon PostgreSQL connectivity without exposing credentials."""
    try:
        return check_db_health()
    except (DatabaseConfigError, DatabaseConnectionError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
