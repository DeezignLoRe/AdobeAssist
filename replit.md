# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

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
- **AI**: OpenAI via Replit AI Integrations (gpt-5.2)

## Artifacts

### Adobe Assistant (`artifacts/adobe-assistant`)
- React + Vite frontend at `/`
- AI chat assistant specialized for Adobe products (Premiere Pro, Photoshop, After Effects, Illustrator, Audition)
- PWA-enabled: can be installed as a desktop app via Chrome/Edge
- Dark professional theme

### API Server (`artifacts/api-server`)
- Express 5 backend at `/api`
- OpenAI integration for streaming chat responses
- Conversation + message storage in PostgreSQL

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Schema

- `conversations` — chat conversation records (id, title, createdAt)
- `messages` — messages within conversations (id, conversationId, role, content, createdAt)

## PWA Installation

After deploying, open the live URL in Chrome or Edge and click the install icon in the address bar to install as a standalone desktop app.

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
