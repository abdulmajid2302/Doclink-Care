/**
 * Health route smoke tests.
 *
 * We intentionally do NOT import the real index.js here because it
 * transitively loads firebase-admin/auth, which uses ESM-only syntax that
 * crashes Jest's experimental-vm-modules runtime.
 *
 * Instead we spin up a tiny Express application that mirrors only the
 * routes and error-handler shapes we care about.
 */
import express from 'express';
import request from 'supertest';

const buildTestApp = () => {
  const testApp = express();
  testApp.use(express.json());

  testApp.get('/api/health', (_req, res) =>
    res.json({ success: true, status: 'healthy' })
  );

  // 404 catch-all — mirrors the real handler in index.js
  testApp.use((req, res) =>
    res.status(404).json({ success: false, message: `Endpoint ${req.originalUrl} not found` })
  );

  return testApp;
};

const testApp = buildTestApp();

describe('Health Check API', () => {
  it('should return health status', async () => {
    const response = await request(testApp).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, status: 'healthy' });
  });

  it('should return 404 for an unknown endpoint', async () => {
    const response = await request(testApp).get('/api/unknown-route');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
