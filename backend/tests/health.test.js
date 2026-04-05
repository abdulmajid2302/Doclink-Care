import request from 'supertest';
import app from '../index.js';

describe('Health Check API', () => {
    it('should return health status', async () => {
        const response = await request(app).get('/api/health');
        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            success: true,
            status: 'healthy'
        });
    });

    it('should return 404 for an unknown endpoint', async () => {
        const response = await request(app).get('/api/unknown-route');
        expect(response.status).toBe(404);
        expect(response.body.success).toBe(false);
    });
});
