---
name: Painting Tracker stack
description: Key architecture, file locations, and design decisions for the Painting Tracker app
---

# Painting Tracker

## Key files

- OpenAPI spec: `lib/api-spec/openapi.yaml`
- DB schema: `lib/db/src/schema/index.ts`
- Generated hooks: `lib/api-client-react/src/generated/api.ts`
- API routes: `artifacts/api-server/src/routes/`
- Frontend pages: `artifacts/tg-seller/src/pages/` (Telegram Mini App — АртМаркет)

## Decisions

- Contract-first: edit OpenAPI → run codegen → use generated hooks. Never hand-write fetch.
- Image storage: `artifacts/api-server/data/images/{itemId}/{filename}` → `/api/images/{itemId}/{filename}`
- `finished` status is permanent (server-side guard); show confirm dialog before setting it.
- Platforms are per-category (allowedPlatforms column); publishing validates against category.
- DB seeded with "Картины" (all 6 platforms), "Сумки" (4 platforms), 3 items, 2 comments.

## Why

These constraints keep the API contract as the single source of truth and prevent status bugs.
