# E-commerce Commission API

Production-oriented Node.js, Express, TypeScript, PostgreSQL, Prisma, and Redis REST API for an e-commerce platform with hierarchical agent commissions.

## Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7+

## Setup

```bash
npm install
copy .env.example .env
# Set every value in .env
npx prisma migrate dev
npm run dev
```

Run `npm run typecheck` and `npm run build` before every pull request.

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port |
| `NODE_ENV` | `development`, `test`, or `production` |
| `DATABASE_URL` | PostgreSQL Prisma URL |
| `REDIS_URL` | Redis connection URL |
| `JWT_SECRET` | At least 32-character signing secret |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `24h` |

## Architecture

`routes → middleware → controllers → services → Prisma/Redis`. Controllers contain HTTP concerns only. Services contain business rules; Prisma and Redis clients live in `src/lib`.

## Commission logic

`POST /orders` starts one interactive Prisma transaction. It fetches products, verifies/decrements stock, snapshots `priceAtOrder`, creates the order, then walks from the selling agent to at most three parents. Parent levels receive 5%, 3%, and 1% respectively. A visited-ID set protects against corrupt cycles; the selling agent is never eligible because traversal starts at `parentId`. Any failure rolls back the order, stock movement, items, and commissions.

Commissions are immutable per-order records. When an admin changes an order to `CANCELLED`, the same transaction marks related commissions `REVERSED` and restores stock. Records are never deleted.

## Cache policy

- Product lists and product details: cache-aside, 300-second TTL.
- Product create/update/delete: remove relevant detail keys and all product-list keys.
- Pricing rates: cache-aside, 120-second TTL, structured `cache_hit` / `cache_miss` logs.
- Redis failures degrade safely to PostgreSQL/hardcoded pricing; they do not fail the API request.

## API overview

| Endpoint | Access |
|---|---|
| `POST /auth/register`, `POST /auth/login` | Public |
| `GET /products`, `GET /products/:id`, `GET /pricing/rates` | Public |
| Product mutations | Admin |
| `POST /orders`, `GET /orders/my`, `GET /orders/:id` | Agent |
| `PATCH /orders/:id/status` | Admin |
| `GET /commissions/my`, `/summary` | Agent |
| `GET /commissions/agent/:id` | Admin |

Public registration creates agents only. Seed/bootstrap admin accounts outside the public route to prevent administrator self-registration.

`POST /auth/login` is rate-limited to five attempts per minute per IP. The included in-memory limiter is appropriate for a single local process; replace it with a Redis-backed shared limiter when horizontally scaling.

## Git workflow

Use `feature/ecommerce-commission-api`, make focused Conventional Commits, push each verified milestone, and open a PR to `main`. The PR must describe atomic order/commission handling, cancellation behavior, cache TTLs, and verification results.
