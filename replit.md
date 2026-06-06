# Painting Tracker

A Telegram Mini App for painters to manage artworks across categories, publish to 6 platforms, and track metrics. Full Russian UI with blue MD3-style theme.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/painting-tracker run dev` — run the frontend (port 24154, preview at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`import { z } from "zod"` — NOT `zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite + Wouter + TanStack Query + shadcn/ui

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/index.ts` — Drizzle DB schema (categories, items, listings, metrics, comments)
- `lib/api-client-react/src/generated/api.ts` — generated TanStack Query hooks (do not edit)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/painting-tracker/src/` — React frontend (pages + components)

## Architecture decisions

- **Contract-first API**: OpenAPI spec → Orval codegen → typed React hooks. Never write fetch calls manually.
- **Zod in server code**: Use `import { z } from "zod"` — `zod/v4` import path fails with esbuild bundler.
- **Image storage**: `artifacts/api-server/data/images/{itemId}/{filename}`, served at `/api/images/{itemId}/{filename}`.
- **Status guard**: `finished` status is permanent — server blocks transitions away from it.
- **Platforms per category**: Each category defines which of the 6 platforms are allowed for publishing.

## Product

- **Catalog**: Browse and filter artworks by status/category; quick stats bar; add new works
- **Item detail**: View/edit artwork, change status (on-sale/sold/finished), publish to platforms, view metrics
- **Publishing**: Multi-select platform flow with results and retry for failures
- **Categories**: Manage categories and their allowed platforms (6: Авито, АртМажер, ВКонтакте, Telegram, Инстаграм, Фейсбук)
- **Comment feed**: Aggregated comments from all platforms with unread indicator

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- **Zod import**: Always `import { z } from "zod"` in server/api-server code. Never `import { z } from "zod/v4"`.
- **API client hooks**: Use `getListItemsQueryKey()` etc. for cache invalidation, not string arrays.
- **Status transitions**: Server-side guard: `finished → *` is blocked. Confirm dialog required before setting `finished`.
- **Seed data**: DB seeded with 2 categories ("Картины", "Сумки"), 3 items, and 2 sample comments.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
