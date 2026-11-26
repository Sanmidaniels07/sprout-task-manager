import request from 'supertest';
import { expect } from 'chai';
import app from '../src/app.js';

describe('App skeleton', () => {
  describe('GET /api/health', () => {
    it('returns 200 with the app and database status', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal({ status: 'ok', database: 'up' });
    });
  });

  describe('unknown routes', () => {
    it('returns 404 ROUTE_NOT_FOUND in the standard error format', async () => {
      const res = await request(app).get('/api/whatever');

      expect(res.status).to.equal(404);
      expect(res.body.error.code).to.equal('ROUTE_NOT_FOUND');
      expect(res.body.error.message).to.be.a('string');
    });

    it('returns 404 for an unsupported method on a known path', async () => {
      const res = await request(app).delete('/api/tasks');

      expect(res.status).to.equal(404);
      expect(res.body.error.code).to.equal('ROUTE_NOT_FOUND');
    });
  });
});