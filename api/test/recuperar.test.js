import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db.js';

after(() => pool.end());

const recuperar = (email) => request(app).post('/api/auth/recuperar').send({ email });

test('recuperar con un email registrado: 200', async () => {
  const res = await recuperar('fede@turnito.com');
  assert.equal(res.status, 200);
  assert.equal(res.body.code, 200);
  assert.equal(res.body.data.enviado, true);
});

test('recuperar con un email que no existe da exactamente la misma respuesta', async () => {
  const existe = await recuperar('fede@turnito.com');
  const noExiste = await recuperar('nadie-me-conoce@turnito.com');
  assert.equal(noExiste.status, 200);
  assert.deepEqual(noExiste.body, existe.body);
});

test('recuperar no pide sesión', async () => {
  const res = await request(app).post('/api/auth/recuperar').send({ email: 'lucia@turnito.com' });
  assert.equal(res.status, 200);
});

test('recuperar sin email o con un email mal escrito: 400', async () => {
  assert.equal((await request(app).post('/api/auth/recuperar').send({})).status, 400);
  assert.equal((await recuperar('')).status, 400);
  assert.equal((await recuperar('esto-no-es-un-mail')).status, 400);
});
