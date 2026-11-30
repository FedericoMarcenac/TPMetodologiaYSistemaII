import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db.js';

after(() => pool.end());

test('listado paginado: total, página pedida y cantidad de filas', async () => {
  const res = await request(app).get('/api/canchas?page=2&limit=4');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.paginacion, { total: 6, page: 2, limit: 4, totalPages: 2 });
  assert.equal(res.body.data.length, 2);
});

test('listado ordenado por precio de mayor a menor', async () => {
  const res = await request(app).get('/api/canchas?page=1&limit=10&sortBy=precio_por_hora&order=desc');
  const precios = res.body.data.map((c) => c.precio_por_hora);
  assert.deepEqual(precios, [...precios].sort((a, b) => b - a));
});

test('búsqueda por nombre de complejo y por deporte', async () => {
  const complejo = await request(app).get('/api/canchas?page=1&limit=10&q=palmas');
  assert.equal(complejo.body.paginacion.total, 3);
  const deporte = await request(app).get('/api/canchas?page=1&limit=10&q=padel');
  assert.equal(deporte.body.paginacion.total, 2);
  assert.ok(deporte.body.data.every((c) => c.deporte === 'padel'));
});

test('una columna de orden que no está permitida no rompe: ordena por id', async () => {
  const res = await request(app).get('/api/canchas?page=1&limit=10&sortBy=nombre;drop');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.map((c) => c.id), [1, 2, 3, 4, 5, 6]);
});

test('detalle de una cancha con el horario de su complejo; inexistente 404', async () => {
  const res = await request(app).get('/api/canchas/1');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.nombre, 'Cancha 1');
  assert.equal(res.body.data.horario_apertura, '09:00');
  assert.equal((await request(app).get('/api/canchas/999')).status, 404);
});
