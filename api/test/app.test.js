import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db.js';

after(() => pool.end());

test('GET /api/salud responde ok con la base conectada', async () => {
  const res = await request(app).get('/api/salud');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { msg: 'Ok', code: 200, data: { estado: 'ok' } });
});

test('una ruta que no existe devuelve 404 con { msg, code }', async () => {
  const res = await request(app).get('/api/no-existe');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { msg: 'No existe esa ruta', code: 404 });
});

test('un listado paginado trae data y paginacion aparte', async () => {
  const res = await request(app).get('/api/canchas?page=2&limit=4');
  assert.equal(res.status, 200);
  assert.equal(res.body.code, 200);
  assert.equal(res.body.data.length, 2);
  assert.deepEqual(res.body.paginacion, { total: 6, page: 2, limit: 4, totalPages: 2 });
});

test('un JSON mal formado devuelve 400', async () => {
  const res = await request(app)
    .post('/api/salud')
    .set('Content-Type', 'application/json')
    .send('{ roto');
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { msg: 'El cuerpo del pedido no es un JSON válido', code: 400 });
});

test('CORS: en local acepta pedidos desde otro origen', async () => {
  const res = await request(app)
    .options('/api/canchas')
    .set('Origin', 'http://localhost:4000')
    .set('Access-Control-Request-Method', 'GET');
  assert.equal(res.status, 204);
  assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:4000');
});
