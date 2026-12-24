import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import { z } from 'zod';
import { app } from '../src/app.js';
import { errorHandler, notFoundHandler } from '../src/middleware/error-handler.js';
import { validate } from '../src/middleware/validate.js';

interface TestResponse {
  status: number;
  body: Record<string, any>;
}

async function requestJson(
  serverApp: express.Express,
  path: string,
  init?: RequestInit,
): Promise<TestResponse> {
  const server = serverApp.listen(0);
  await once(server, 'listening');
  const address = server.address() as AddressInfo;

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, init);
    return {
      status: response.status,
      body: (await response.json()) as Record<string, any>,
    };
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

const testApp = express();
testApp.use(express.json());
testApp.post(
  '/validate',
  validate(z.object({ name: z.string().trim().min(1) })),
  (_req, res) => {
    res.json({ validated: res.locals.validated.body });
  },
);
testApp.get(
  '/search',
  validate(z.object({ page: z.coerce.number().int().positive() }), 'query'),
  (_req, res) => {
    res.json({ validated: res.locals.validated.query });
  },
);
testApp.get('/fail', () => {
  throw new Error('database password leaked');
});
testApp.use(notFoundHandler);
testApp.use(errorHandler);

test('GET /api/v1/health returns ok', async () => {
  const response = await requestJson(app, '/api/v1/health');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('unknown routes return a 404 error envelope', async () => {
  const response = await requestJson(app, '/api/v1/missing');

  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');
  assert.match(response.body.error.message, /GET \/api\/v1\/missing/);
});

test('malformed JSON returns INVALID_JSON', async () => {
  const response = await requestJson(app, '/api/v1/unknown', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"name":',
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_JSON');
});

test('validation rejects invalid input with field details', async () => {
  const response = await requestJson(testApp, '/validate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: '   ' }),
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.ok(response.body.error.details.fieldErrors.name.length > 0);
});

test('validation passes parsed body data to the handler', async () => {
  const response = await requestJson(testApp, '/validate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: '  Room 101  ', ignored: true }),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { validated: { name: 'Room 101' } });
});

test('validation supports query input', async () => {
  const response = await requestJson(testApp, '/search?page=2');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { validated: { page: 2 } });
});

test('unexpected errors return 500 without leaking details', async () => {
  const originalError = console.error;
  console.error = () => {};

  try {
    const response = await requestJson(testApp, '/fail');

    assert.equal(response.status, 500);
    assert.deepEqual(response.body, {
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
  } finally {
    console.error = originalError;
  }
});
