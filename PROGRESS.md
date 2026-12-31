# KompilerKode Progress

## Completed Steps

### Step 1: Repo Structure, Docker Compose, README & Health Check
- Created single-responsibility directory layout: `web/`, `api/`, `worker/`, `runner/`, `similarity/`, `scoring/`, `scripts/`.
- Added `.gitignore`, `.env.example`, and local `.env` (gitignored).
- Configured `docker-compose.yml` for **MySQL 8.4** and **MongoDB 7.0** with persistent named volumes (`mysql_data`, `mongo_data`) and container healthchecks.
- Built minimal `api/` service using Express + TypeScript + `zod` env validation + `GET /health` checking both MySQL and MongoDB.
- Added automated Vitest + Supertest tests for `/health`, 404 handling, and env validation.
- Renamed project branding, service identifiers, and container names from `CodeJudge` to `KompilerKode`.

## Key Architectural Decisions
- **npm per service:** Keeping each service's dependencies isolated (`api/package.json`, etc.) matches the multi-language repo layout and makes deployment (e.g., Vercel for `web/`, separate Linux host for `worker/`) clean.
- **Zod env validation at startup:** Fails fast with clear error messages if required `.env` variables are missing or invalid.
- **Dependency-injected health checks:** `createApp()` accepts health check functions so tests stay fast and deterministic while production wires real MySQL/MongoDB probes.
- **Sanitized health errors in production:** Detailed dependency errors are only returned outside `NODE_ENV=production`.
- **MySQL 8.4 `caching_sha2_password` handling:** `MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL` defaults to `true` only outside production when TLS is off, while production defaults to `MYSQL_SSL=true` and `MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL=false`.

## Known Issues / Notes
- `git init` is managed manually by the user.
- Docker Compose and live database checks require Docker Desktop engine running.
- Local Windows service `MySQL80` already listens on port `3306`, so local `.env` sets `MYSQL_PORT=3307` to map the Docker MySQL container cleanly without disturbing the host MySQL installation.
