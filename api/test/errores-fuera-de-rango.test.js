import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db.js';
import { traducirErrorPg } from '../src/errores.js';

// Mas grande que el mayor INTEGER de PostgreSQL (2147483647): la base lo rechaza con 22003.
const ID_ENORME = 99999999999;
let jugador;
let admin;

before(async () => {
  const entrar = async (email) =>
    `Bearer ${(await request(app).post('/api/auth/login').send({ email, password: 'turnito123' })).body.data.token}`;
  jugador = await entrar('fede@turnito.com');
  admin = await entrar('admin@turnito.com');
});
after(() => pool.end());

test('22003 se traduce a 400', () => {
  assert.deepEqual(traducirErrorPg({ code: '22003' }), [400, 'Un número está fuera del rango permitido']);
});

// Cada ruta que le pasa un id a la base: antes de arreglarlo, todas daban 500.
const RUTAS = [
  ['GET /api/canchas/:id', () => request(app).get(`/api/canchas/${ID_ENORME}`)],
  ['GET /api/canchas/:id/disponibilidad', () => request(app).get(`/api/canchas/${ID_ENORME}/disponibilidad?fecha=2030-01-01`)],
  ['GET /api/reservas/:id', () => request(app).get(`/api/reservas/${ID_ENORME}`).set('Authorization', jugador)],
  ['POST /api/reservas (cancha_id)', () =>
    request(app).post('/api/reservas').set('Authorization', jugador).send({ cancha_id: ID_ENORME, fecha: '2030-01-01', hora: '19:00' })],
  ['PATCH /api/reservas/:id/cancelar', () => request(app).patch(`/api/reservas/${ID_ENORME}/cancelar`).set('Authorization', jugador)],
  ['DELETE /api/admin/canchas/:id', () => request(app).delete(`/api/admin/canchas/${ID_ENORME}`).set('Authorization', admin)],
];

for (const [nombre, pedir] of RUTAS) {
  test(`un id fuera de rango no rompe ${nombre}: 400 o 404, nunca 500`, async () => {
    const res = await pedir();
    assert.ok([400, 404].includes(res.status), `devolvio ${res.status}`);
    assert.ok(res.body.msg);
  });
}
