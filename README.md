# Mithra

Mithra is a personal AI workspace with a Bun-powered web interface and a small Python chat service.

The first version is intentionally simple: the browser sends the current conversation to the Python service, which streams a response from any OpenAI-compatible chat-completions API. API keys remain on the Python side.

## Requirements

- [Bun](https://bun.sh/)
- Python 3.11 or newer
- [uv](https://docs.astral.sh/uv/)
- An OpenAI-compatible model API

## Configure The Model

Create `server/.env` from `server/.env.example`, then provide these values:

```dotenv
MITHRA_LLM_BASE_URL=https://api.openai.com/v1
MITHRA_LLM_API_KEY=your-api-key
MITHRA_LLM_MODEL=your-chat-model
```

`MITHRA_LLM_BASE_URL` can also point to a compatible local or hosted service, such as Ollama, vLLM, or LM Studio.

## Run Locally

Install frontend dependencies:

```bash
bun install
```

Install and run the Python service in one terminal:

```bash
cd server
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

Run the web interface in a second terminal:

```bash
bun run dev
```

Open http://localhost:5173. Vite proxies `/api` requests to the Python service on port `8000`.

## Current Scope

- Streaming chat through an OpenAI-compatible API
- No chat persistence yet
- No automatic memory, tools, or MCP connectors yet
