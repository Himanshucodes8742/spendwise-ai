"""Optional Groq OpenAI-compatible fallback LLM service for SpendWise AI."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, TypeVar

import requests
from dotenv import load_dotenv
from pydantic import BaseModel

BACKEND_DIR = Path(__file__).resolve().parents[1]
ENV_PATH = BACKEND_DIR / ".env"

GROQ_API_BASE_URL = "https://api.groq.com/openai/v1"
DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b"
DEFAULT_TIMEOUT_SECONDS = 30.0

T = TypeVar("T", bound=BaseModel)


class GroqServiceError(Exception):
    """Base exception for Groq fallback failures."""


class GroqConfigError(GroqServiceError):
    """Raised when GROQ_API_KEY is missing or unset."""


class GroqAuthError(GroqServiceError):
    """Raised when Groq rejects the configured API key."""


class GroqRateLimitError(GroqServiceError):
    """Raised when Groq rate limits or quotas are exceeded."""


class GroqTimeoutError(GroqServiceError):
    """Raised when Groq API request times out."""


class GroqUnavailableError(GroqServiceError):
    """Raised when Groq upstream service is temporarily unavailable."""


class GroqValidationError(GroqServiceError):
    """Raised when Groq returns invalid JSON or schema-mismatching content."""


def load_groq_api_key() -> str | None:
    """Safely return configured GROQ_API_KEY without ever logging it, or None if absent."""
    if ENV_PATH.exists():
        load_dotenv(ENV_PATH, override=False)

    api_key = (os.getenv("GROQ_API_KEY") or "").strip().strip('"').strip("'")
    lowered = api_key.lower()
    if (
        not api_key
        or "your_groq_api_key" in lowered
        or "your_api_key" in lowered
    ):
        return None
    return api_key


def _enforce_strict_object_schema(node: Any) -> Any:
    """Recursively ensure OpenAI strict JSON Schema compatibility."""
    if isinstance(node, dict):
        result = {k: _enforce_strict_object_schema(v) for k, v in node.items()}
        if result.get("type") == "object" or "properties" in result:
            result.setdefault("type", "object")
            result["additionalProperties"] = False
            props = result.get("properties")
            if isinstance(props, dict):
                result["required"] = list(props.keys())
        return result
    if isinstance(node, list):
        return [_enforce_strict_object_schema(item) for item in node]
    return node


def build_strict_json_schema(schema_cls: type[BaseModel]) -> dict[str, Any]:
    """Convert a Pydantic model into an OpenAI-compatible strict JSON Schema."""
    raw_schema = schema_cls.model_json_schema()
    return _enforce_strict_object_schema(raw_schema)


class GroqService:
    """Lightweight OpenAI-compatible client targeting https://api.groq.com/openai/v1."""

    def __init__(
        self,
        model_name: str = DEFAULT_GROQ_MODEL,
        base_url: str = GROQ_API_BASE_URL,
        timeout_seconds: float = DEFAULT_TIMEOUT_SECONDS,
    ) -> None:
        self.model_name = model_name
        self.base_url = base_url.rstrip("/")
        self.timeout_seconds = timeout_seconds

    def is_configured(self) -> bool:
        return load_groq_api_key() is not None

    def generate_structured_json(
        self,
        prompt: str,
        response_schema: type[T],
        system_instruction: str,
    ) -> T:
        """Call Groq chat completions with JSON Schema mode and validate against Pydantic."""
        api_key = load_groq_api_key()
        if not api_key:
            raise GroqConfigError("GROQ_API_KEY is not configured in backend/.env.")

        strict_schema = build_strict_json_schema(response_schema)
        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self.model_name,
            "temperature": 0.3,
            "messages": [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": prompt},
            ],
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": response_schema.__name__,
                    "strict": True,
                    "schema": strict_schema,
                },
            },
        }

        try:
            resp = requests.post(
                url,
                headers=headers,
                json=payload,
                timeout=self.timeout_seconds,
            )
        except requests.Timeout as exc:
            raise GroqTimeoutError("Groq fallback API request timed out.") from exc
        except requests.RequestException as exc:
            raise GroqUnavailableError(
                "Groq fallback API could not be reached."
            ) from exc

        status_code = resp.status_code
        if status_code in (401, 403):
            raise GroqAuthError(
                "Groq API rejected the configured credentials. Verify GROQ_API_KEY in backend/.env."
            )
        if status_code == 429:
            raise GroqRateLimitError("Groq API rate limit or quota reached.")
        if status_code in (500, 502, 503, 504):
            raise GroqUnavailableError(
                f"Groq API is temporarily unavailable (HTTP {status_code})."
            )
        if status_code >= 400:
            raise GroqServiceError(
                f"Groq API rejected the request (HTTP {status_code})."
            )

        try:
            data = resp.json()
            choices = data.get("choices") or []
            content = (choices[0].get("message") or {}).get("content") if choices else None
        except Exception as exc:
            raise GroqValidationError("Groq returned a malformed HTTP JSON envelope.") from exc

        if not content or not isinstance(content, str):
            raise GroqValidationError("Groq returned empty structured content.")

        try:
            parsed_json = json.loads(content.strip())
            return response_schema.model_validate(parsed_json)
        except Exception as exc:
            raise GroqValidationError(
                "Groq returned output that failed SpendWise structured schema validation."
            ) from exc


groq_service = GroqService()
