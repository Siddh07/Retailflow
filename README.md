# RetailFlow API

Backend API for RetailFlow built with Express, TypeScript, PostgreSQL, and Prisma.

## Getting Started

### Prerequisites
- Node.js
- PostgreSQL 17

### Environment Setup
Copy the example environment file and configure your credentials:
```bash
cp .env.example .env
cp .env.example .env.test
```

### Database Setup
```bash
npx prisma migrate dev
npm run seed
```

### Scripts
```bash
# Development
npm run dev

# Type check
npm run typecheck
npm run typecheck:tests

# Test
npm test

# Build & Start
npm run build
npm start
```

## API & Operations Notes
- **Health Probes:** `GET /health/live` (process liveness) and `GET /health/ready` (PostgreSQL readiness).
- **Admin Bootstrap:** Run `npm run bootstrap:admin` to create the initial `ADMIN` user (set `ALLOW_REMOTE_BOOTSTRAP=true` when targeting a remote database).
- **Security Headers:** State-changing requests (`POST`, `PATCH`, `DELETE`) under `/api/*` require `X-CSRF-Protection: 1`. `POST /api/v1/orders/checkout` also requires an `Idempotency-Key` header.
- **Runbook:** See [docs/operations.md](docs/operations.md) for request tracing, migrations, backups, and deployment checks.


