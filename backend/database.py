"""SQLAlchemy 2.x database foundation configured for Neon PostgreSQL + psycopg3."""

from __future__ import annotations

import os
from collections.abc import Generator
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent
ENV_PATH = BACKEND_DIR / ".env"


class DatabaseConfigError(RuntimeError):
    """Raised when required database connection environment variables are missing."""


class DatabaseConnectionError(RuntimeError):
    """Raised when the backend cannot connect to PostgreSQL."""


class Base(DeclarativeBase):
    """Base declarative class for all SpendWise AI ORM models."""


def normalize_psycopg_url(raw_url: str) -> str:
    """Ensure SQLAlchemy uses the psycopg3 driver scheme for PostgreSQL URLs."""
    url = raw_url.strip().strip('"').strip("'")
    if not url or "ep-example" in url:
        raise DatabaseConfigError("Database connection URL is not configured in backend/.env.")

    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    if url.startswith("postgresql+psycopg://"):
        return url
    raise DatabaseConfigError("Unsupported database URL scheme; expected PostgreSQL.")


def get_database_url(unpooled: bool = False) -> str:
    """Load pooled or unpooled Neon PostgreSQL URL from backend/.env safely."""
    if ENV_PATH.exists():
        load_dotenv(ENV_PATH, override=False)

    env_var = "DATABASE_URL_UNPOOLED" if unpooled else "DATABASE_URL"
    raw = os.getenv(env_var, "")
    if not raw.strip():
        raise DatabaseConfigError(f"{env_var} is not configured in backend/.env.")
    return normalize_psycopg_url(raw)


_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def get_engine() -> Engine:
    """Return a cached SQLAlchemy Engine tuned for Neon's PgBouncer pooler."""
    global _engine
    if _engine is None:
        db_url = get_database_url(unpooled=False)
        _engine = create_engine(
            db_url,
            pool_pre_ping=True,
            pool_recycle=300,
            pool_size=5,
            max_overflow=5,
            connect_args={"prepare_threshold": None, "connect_timeout": 5},
        )
    return _engine


def get_session_factory() -> sessionmaker[Session]:
    """Return a cached SQLAlchemy sessionmaker bound to the pooled engine."""
    global _session_factory
    if _session_factory is None:
        _session_factory = sessionmaker(
            bind=get_engine(),
            autoflush=False,
            autocommit=False,
            expire_on_commit=False,
        )
    return _session_factory


def reset_db_cache() -> None:
    """Dispose cached engine/session factory (useful for clean shutdown or tests)."""
    global _engine, _session_factory
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _session_factory = None


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped DB session and always closing it."""
    session_factory = get_session_factory()
    db = session_factory()
    try:
        yield db
    finally:
        db.close()


def check_db_health() -> dict[str, str]:
    """Verify live Neon PostgreSQL connectivity with SELECT 1."""
    try:
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except DatabaseConfigError:
        raise
    except (SQLAlchemyError, OSError) as exc:
        raise DatabaseConnectionError("Unable to connect to Neon PostgreSQL.") from exc

    return {"status": "ok", "database": "connected", "engine": "postgresql"}
