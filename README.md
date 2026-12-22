# StayEase

Transient accommodation booking system. See [PLAN.md](PLAN.md) for the full specification.

## Structure

- `client/` — React + TypeScript frontend (Vite)
- `server/` — Express + TypeScript REST API (`/api/v1`)
- `docs/` — ERD, API contract, requirements

## Getting started

```bash
npm install

# terminal 1
npm run dev:server

# terminal 2
npm run dev:client
```

- Client: http://localhost:5173 (proxies `/api` to the server)
- Server: http://localhost:4000/api/v1/health
