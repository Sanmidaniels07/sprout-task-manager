import request from 'supertest';
import { expect } from 'chai';
import app from '../src/app.js';
import { resetDatabase } from './helpers/db.js';

const TASK_KEYS = ['id', 'title', 'description', 'status', 'createdAt', 'updatedAt'];
const time = (iso) => new Date(iso).getTime();

const getTasks = (query = '') => request(app).get(`/api/tasks${query}`);
const patchStatus = (id, body) => request(app).patch(`/api/tasks/${id}/status`).send(body);
const findTask = async (id) => (await getTasks()).body.data.find((t) => t.id === id);

const expectValidationError = (res, field, message) => {
  expect(res.status).to.equal(400);
  expect(res.body.error.code).to.equal('VALIDATION_ERROR');
  expect(res.body.error.details).to.deep.include({ field, message });
};

describe('Task API', () => {
  beforeEach(resetDatabase);

  describe('GET /api/tasks', () => {
    it('returns 200 with all seeded tasks, newest first', async () => {
      const res = await getTasks();

      expect(res.status).to.equal(200);
      expect(res.body.data).to.be.an('array').with.lengthOf(6);
      expect(res.body.data.map((t) => t.id)).to.deep.equal([6, 5, 4, 3, 2, 1]);

      const times = res.body.data.map((t) => time(t.createdAt));
      expect(times).to.deep.equal([...times].sort((a, b) => b - a));
    });

    it('returns camelCase fields and does not leak database column names', async () => {
      const res = await getTasks();
      expect(res.body.data[0]).to.have.all.keys(TASK_KEYS);
    });

    it('filters by status', async () => {
      const res = await getTasks('?status=pending');

      expect(res.status).to.equal(200);
      expect(res.body.data).to.have.lengthOf(2);
      expect(res.body.data.every((t) => t.status === 'pending')).to.equal(true);
    });

    it('returns 400 for an invalid status filter', async () => {
      const res = await getTasks('?status=done');

      expect(res.status).to.equal(400);
      expect(res.body.error.code).to.equal('VALIDATION_ERROR');
      expect(res.body.error.details[0].field).to.equal('status');
    });
  });

  describe('POST /api/tasks', () => {
    it('creates a task: 201, Location header, trimmed title, default status', async () => {
      const res = await request(app).post('/api/tasks').send({ title: '  Write docs  ' });

      expect(res.status).to.equal(201);
      expect(res.body.data).to.have.all.keys(TASK_KEYS);
      expect(res.body.data.title).to.equal('Write docs');
      expect(res.body.data.description).to.equal('');
      expect(res.body.data.status).to.equal('pending');
      expect(res.headers.location).to.equal(`/api/tasks/${res.body.data.id}`);
    });

    it('the new task appears first in GET /api/tasks', async () => {
      const created = await request(app).post('/api/tasks').send({ title: 'Brand new task' });

      const list = await getTasks();
      expect(list.body.data).to.have.lengthOf(7);
      expect(list.body.data[0].id).to.equal(created.body.data.id);
      expect(list.body.data[0].title).to.equal('Brand new task');
    });

    it('returns 400 when title is missing, and creates nothing', async () => {
      const res = await request(app).post('/api/tasks').send({ description: 'No title' });

      expectValidationError(res, 'title', 'Title is required');
      expect((await getTasks()).body.data).to.have.lengthOf(6);
    });

    it('returns 400 when the request has no body at all', async () => {
      const res = await request(app).post('/api/tasks');
      expectValidationError(res, 'title', 'Title is required');
    });

    it('returns 400 when title is only whitespace', async () => {
      const res = await request(app).post('/api/tasks').send({ title: '    ' });
      expectValidationError(res, 'title', 'Title is required');
    });

    it('returns 400 when title is longer than 200 characters', async () => {
      const res = await request(app).post('/api/tasks').send({ title: 'a'.repeat(201) });
      expectValidationError(res, 'title', 'Title must be at most 200 characters');
    });

    it('returns 400 when description is longer than 1000 characters', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .send({ title: 'Valid', description: 'a'.repeat(1001) });
      expectValidationError(res, 'description', 'Description must be at most 1000 characters');
    });

    it('returns 400 for invalid JSON', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Content-Type', 'application/json')
        .send('{"title": ');

      expect(res.status).to.equal(400);
      expect(res.body.error.code).to.equal('INVALID_JSON');
    });
  });

  describe('PATCH /api/tasks/:id/status', () => {
    it('updates the status and moves updatedAt forward', async () => {
      const before = await findTask(3);
      expect(before.status).to.equal('in_progress');

      const res = await patchStatus(3, { status: 'completed' });

      expect(res.status).to.equal(200);
      expect(res.body.data.id).to.equal(3);
      expect(res.body.data.status).to.equal('completed');
      expect(time(res.body.data.updatedAt)).to.be.greaterThan(time(before.updatedAt));

      // The change must have been persisted, not just echoed back.
      const after = await findTask(3);
      expect(after.status).to.equal('completed');
    });

    it('returns 200 and leaves updatedAt unchanged when the status is the same', async () => {
      const before = await findTask(3);

      const res = await patchStatus(3, { status: before.status });

      expect(res.status).to.equal(200);
      expect(res.body.data.status).to.equal(before.status);
      expect(res.body.data.updatedAt).to.equal(before.updatedAt);
    });

    it('returns 404 for a task that does not exist', async () => {
      const res = await patchStatus(9999, { status: 'completed' });

      expect(res.status).to.equal(404);
      expect(res.body.error.code).to.equal('TASK_NOT_FOUND');
    });

    it('returns 400 for an invalid status', async () => {
      const res = await patchStatus(3, { status: 'bogus' });

      expect(res.status).to.equal(400);
      expect(res.body.error.details[0].field).to.equal('status');
    });

    it('returns 400 when status is missing', async () => {
      const res = await patchStatus(3, {});
      expectValidationError(res, 'status', 'Status is required');
    });

    ['abc', '0', '-1', '1.5'].forEach((id) => {
      it(`returns 400 for the invalid id "${id}"`, async () => {
        const res = await patchStatus(id, { status: 'completed' });
        expectValidationError(res, 'id', 'Id must be a positive integer');
      });
    });

    it('returns 400, not 500, for an id beyond the Postgres INTEGER limit', async () => {
      const res = await patchStatus('99999999999', { status: 'completed' });
      expectValidationError(res, 'id', 'Id is too large');
    });
  });
});