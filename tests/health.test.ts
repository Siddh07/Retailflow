import { randomBytes } from 'node:crypto';
import { config } from 'dotenv';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDatabaseClient } from '../src/db/client.js';
import { loadAuthConfig, type AuthConfig } from '../src/auth/config.js';
import { assertTestDatabaseUrl } from './test-db-guard.js';

config({ path: '.env.test', override: true });

const connectionString = process.env.DATABASE_URL;
assertTestDatabaseUrl(connectionString);

const db = createDatabaseClient(connectionString!);
let authConfig: AuthConfig;

beforeAll(async () => {
    await db.$connect();
    authConfig = await loadAuthConfig({
        NODE_ENV: 'test',
        APP_ORIGIN: 'http://localhost:5173',
        JWT_SECRET_BASE64: randomBytes(32).toString('base64'),
    });
});

afterAll(async () => {
    await db.$disconnect();
});

describe('P9-11 — Liveness and Readiness Health Probes', () => {
    it('returns 200 OK on / with service summary and on /health/live and /health/ready when database is connected', async () => {
        const app = createApp(db, authConfig);

        const rootRes = await request(app).get('/').expect(200);
        expect(rootRes.body).toEqual({
            service: 'retailflow-api',
            status: 'running',
            health: '/health/ready',
            apiBase: '/api/v1',
        });

        const liveRes = await request(app).get('/health/live').expect(200);
        expect(liveRes.body.status).toBe('ok');
        expect(typeof liveRes.body.uptimeSeconds).toBe('number');
        expect(liveRes.header['x-request-id']).toBeDefined();

        const readyRes = await request(app).get('/health/ready').expect(200);
        expect(readyRes.body).toEqual({
            status: 'ready',
            database: 'connected',
        });
    });

    it('returns 200 on /health/live and 503 on /health/ready when database is unavailable', async () => {
        // Point to an unreachable port to simulate PostgreSQL outage
        const downDb = createDatabaseClient('postgresql://postgres:postgres@localhost:59999/retailflow_test');
        const app = createApp(downDb, authConfig);

        try {
            // Liveness must still succeed so orchestrator does not loop-restart Node.js
            const liveRes = await request(app).get('/health/live').expect(200);
            expect(liveRes.body.status).toBe('ok');

            // Readiness must fail with 503 so load balancer stops routing customer traffic
            const readyRes = await request(app).get('/health/ready').expect(503);
            expect(readyRes.body).toEqual({
                status: 'unready',
                database: 'disconnected',
            });
        } finally {
            await downDb.$disconnect();
        }
    });
});
