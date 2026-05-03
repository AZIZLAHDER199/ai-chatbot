# Nexus AI — ChatGPT-style AI Workspace

## Overview

A full-stack ChatGPT-style AI chat application with chat history, multi-provider model support, Arabic + English RTL/LTR rendering, and code syntax highlighting.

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
- **AI providers**: OpenAI, Anthropic, Google Generative AI
- **Markdown**: react-markdown + react-syntax-highlighter (Prism)

## Features

- **Chat history**: Full conversation management (create, rename, delete)
- **Multi-model support**: OpenAI (GPT-4o, GPT-3.5 etc), Anthropic (Claude 3.5 etc), Google (Gemini 2.0 etc)
- **API key management**: Secure per-provider key storage in DB with masked UI
- **Arabic + English**: Auto-detects text direction per message (RTL for Arabic, LTR for English)
- **Code output**: Syntax-highlighted code blocks with language labels and copy button
- **Dark/Light/System themes**: Full theme support via next-themes
- **Usage stats**: Total conversations, messages, tokens tracked in sidebar footer

## Artifacts

- `artifacts/ai-chat` — React + Vite frontend served at `/`
- `artifacts/api-server` — Express 5 backend served at `/api`

## Database Schema

- `conversations` — id, title, model, provider, systemPrompt, timestamps
- `messages` — id, conversationId, role, content, tokens, createdAt
- `settings` — singleton row with API keys, default model/provider, theme, language

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## API Endpoints

- `GET/POST /api/conversations` — list and create conversations
- `GET/PATCH/DELETE /api/conversations/:id` — get, rename, delete conversation
- `GET /api/conversations/stats` — usage statistics
- `GET/POST /api/conversations/:id/messages` — list and send messages (triggers AI)
- `GET/PUT /api/settings` — get and update settings/API keys
- `GET /api/models` — list available models (filtered by configured API keys)

## Adding API Keys

Navigate to `/settings` in the app to add OpenAI, Anthropic, and/or Google API keys.
