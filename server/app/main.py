from __future__ import annotations

import json
from collections.abc import AsyncIterator
from functools import lru_cache
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from openai import APIError, AsyncOpenAI
from pydantic import BaseModel, Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[1] / ".env",
        env_prefix="MITHRA_",
        extra="ignore",
    )

    llm_base_url: str = ""
    llm_api_key: SecretStr = SecretStr("")
    llm_model: str = ""
    system_prompt: str = (
        "You are Mithra, a thoughtful personal AI assistant. Be clear, practical, and honest "
        "about uncertainty. You do not have tools or memory beyond this conversation yet."
    )

    @property
    def is_configured(self) -> bool:
        return bool(self.llm_base_url and self.llm_api_key.get_secret_value() and self.llm_model)


@lru_cache
def get_settings() -> Settings:
    return Settings()


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=20_000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=50)


class HealthResponse(BaseModel):
    status: Literal["ready", "needs_configuration"]
    model: str | None


app = FastAPI(title="Mithra API", version="0.1.0")


def sse_event(payload: dict[str, str]) -> str:
    return f"data: {json.dumps(payload)}\n\n"


async def stream_chat(request: ChatRequest, settings: Settings) -> AsyncIterator[str]:
    if not settings.is_configured:
        yield sse_event(
            {
                "type": "error",
                "message": "Mithra is not configured yet. Set MITHRA_LLM_BASE_URL, MITHRA_LLM_API_KEY, and MITHRA_LLM_MODEL in server/.env.",
            }
        )
        return

    client = AsyncOpenAI(
        api_key=settings.llm_api_key.get_secret_value(),
        base_url=settings.llm_base_url,
    )

    try:
        stream = await client.chat.completions.create(
            model=settings.llm_model,
            messages=[
                {"role": "system", "content": settings.system_prompt},
                *[{"role": message.role, "content": message.content} for message in request.messages],
            ],
            stream=True,
        )

        async for chunk in stream:
            for choice in chunk.choices:
                content = choice.delta.content
                if content:
                    yield sse_event({"type": "text-delta", "delta": content})

        yield sse_event({"type": "done"})
    except APIError:
        yield sse_event(
            {
                "type": "error",
                "message": "The configured model service could not complete this request. Check the model name, endpoint, and API key.",
            }
        )
    finally:
        await client.close()


@app.get("/api/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ready" if settings.is_configured else "needs_configuration",
        model=settings.llm_model or None,
    )


@app.post("/api/chat")
async def chat(request: ChatRequest) -> StreamingResponse:
    if request.messages[-1].role != "user":
        raise HTTPException(status_code=422, detail="The last message must come from the user.")

    return StreamingResponse(
        stream_chat(request, get_settings()),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
