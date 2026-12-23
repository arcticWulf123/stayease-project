# StayEase

Transient accommodation booking system. See [PLAN.md](PLAN.md) for the full specification.

## Structure

- `client/` — React + TypeScript frontend (Vite)
- `server/` — Express + TypeScript REST API (`/api/v1`)
- `docs/` — ERD, API contract, requirements

## Getting started

Requires PostgreSQL with a `stayease` database. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL`.

```bash
npm install
npm run build --workspace server   # generates the Prisma client (ignored by git)

# terminal 1
npm run dev:server

# terminal 2
npm run dev:client
```

- Client: http://localhost:5173 (proxies `/api` to the server)
- Server: http://localhost:4000/api/v1/health
