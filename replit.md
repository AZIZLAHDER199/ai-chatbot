# AzizGPT — ChatGPT-style AI Workspace

## Overview

A full-stack ChatGPT-style AI chat application with login/auth, chat history, multi-provider model support, local model support (Ollama), Arabic + English RTL/LTR rendering, and code syntax highlighting.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS v4, next-themes, wouter
- **Auth**: Replit Auth (OIDC/PKCE) — `lib/replit-auth-web` hook + server session
- **AI providers**: OpenAI, Anthropic, Google, OpenRouter, NVIDIA NIM, HuggingFace, Ollama (local)
- **Markdown**: react-markdown + react-syntax-highlighter (Prism)

## Features

- **Login**: Replit Auth gate — users must log in before accessing the app
- **User profile**: Avatar + name in sidebar footer with logout button
- **Chat history**: Full conversation management (create, rename, delete)
- **Multi-model support**: OpenAI (GPT-4o etc), Anthropic (Claude 3.5 etc), Google (Gemini 2.0 etc), OpenRouter, NVIDIA NIM, HuggingFace
- **Local models**: Ollama support — auto-discovers running local models at `localhost:11434`
- **API key management**: Secure per-provider key storage in DB with masked UI
- **Arabic + English**: Auto-detects text direction per message (RTL for Arabic, LTR for English)
- **Code output**: Syntax-highlighted code blocks with language labels and copy button
- **Dark/Light/System themes**: Full theme support via next-themes
- **Image attachments**: Attach images to messages (UI preview)
- **Usage stats**: Total conversations, messages, tokens tracked in sidebar footer

## Artifacts

- `artifacts/ai-chat` — React + Vite frontend served at `/`
- `artifacts/api-server` — Express 5 backend served at `/api`

## Shared Libraries

- `lib/db` — Drizzle ORM schema + migrations
- `lib/api-spec` — OpenAPI spec + Orval codegen config
- `lib/api-zod` — Generated Zod schemas
- `lib/api-client-react` — Generated React Query hooks
- `lib/replit-auth-web` — `useAuth()` hook for browser auth state

## Database Schema

- `conversations` — id, title, model, provider, systemPrompt, timestamps
- `messages` — id, conversationId, role, content, tokens, createdAt
- `settings` — singleton row with API keys, default model/provider, theme, language
- `sessions` — Replit Auth session storage (sid, sess JSON, expire)
- `users` — Replit Auth user records (id, email, firstName, lastName, profileImageUrl)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run typecheck:libs` — typecheck + build composite libs
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## API Endpoints

- `GET /api/auth/user` — current auth user (from session)
- `GET /api/login` — start Replit OIDC login flow
- `GET /api/callback` — OIDC callback
- `GET /api/logout` — clear session + OIDC logout
- `GET/POST /api/conversations` — list and create conversations
- `GET/PATCH/DELETE /api/conversations/:id` — get, rename, delete conversation
- `GET /api/conversations/stats` — usage statistics
- `GET/POST /api/conversations/:id/messages` — list and send messages (triggers AI)
- `GET/PUT /api/settings` — get and update settings/API keys
- `GET /api/models` — list available models (cloud + Ollama local models)

## Local Models (Ollama)

Run Ollama locally (`ollama serve`) and pull any model (`ollama pull llama3`). The `/api/models` endpoint auto-discovers running models from `http://localhost:11434/api/tags` and shows them in the model picker under "Local (Ollama)".

## Adding API Keys

Navigate to `/settings` in the app to add OpenAI, Anthropic, Google, OpenRouter, NVIDIA NIM, or HuggingFace API keys.
