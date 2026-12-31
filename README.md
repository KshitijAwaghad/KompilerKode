# KompilerKode

An online coding judge with timed contests, built step-by-step with isolated services.

## Architecture & Stack

Each directory has a single responsibility:

| Directory | Stack | Responsibility |
| --- | --- | --- |
| `web/` | Next.js, React, TypeScript, Tailwind, Monaco | Web UI, problem view, code editor, contest pages |
| `api/` | Node.js, Express, TypeScript | REST API, auth/sessions, problem & submission endpoints |
| `worker/` | Node.js, TypeScript | Consumes queued submissions and judges them in Docker |
| `runner/` | C | Enforces resource limits inside the sandbox container |
| `similarity/` | C++ | Detects copied/plagiarized contest solutions |
| `scoring/` | Java | Calculates contest rankings and rating updates |
| `scripts/` | Python | Generates and validates problem test cases |

**Databases (local via Docker Compose):**
- **MySQL 8.4** — users, submissions, contests, scores
- **MongoDB 7.0** — problems, examples, hidden tests, editorials

## Security Principles

Submitted code is treated as hostile:
- Executed inside a fresh Docker container with no network, non-root user, read-only filesystem, all capabilities dropped, and strict CPU, memory, process, output, and time limits.
- Sandbox containers never receive the Docker socket, secrets, or database access.
- One test input is passed at a time; expected outputs stay outside the sandbox.
- Hidden tests are never sent to the browser, and submissions are never run directly on the host.

## Prerequisites

- Node.js 20+ and `npm`
- Docker Desktop (with WSL 2 on Windows)

## Local Setup (Step 1)

1. Copy the environment template if `.env` does not exist yet:
   ```bash
   cp .env.example .env
   ```
2. Start MySQL and MongoDB:
   ```bash
   docker compose up -d
   ```
   *(Note: If a local MySQL service already uses port `3306`, set `MYSQL_PORT=3307` in `.env`.)*
3. Install API dependencies and run tests:
   ```bash
   cd api
   npm install
   npm test
   ```
4. Start the API dev server:
   ```bash
   npm run dev
   ```
5. Check the health endpoint:
   ```bash
   curl http://localhost:4000/health
   ```

## Step 2: Seed & Query Problems

1. Seed the three sample problems into MongoDB (safe to re-run):
   ```bash
   cd api
   npm run seed:problems
   ```
2. Query the Problem APIs while `api` is running:
   ```bash
   curl http://localhost:4000/api/problems
   curl http://localhost:4000/api/problems/two-sum
   ```
