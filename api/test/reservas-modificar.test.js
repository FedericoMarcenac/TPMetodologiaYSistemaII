import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db.js';

// Cancha 2 es del Complejo Las Palmas (09:00 a 23:00) y el seed no tiene reservas ahi.
// Cancha 4 (Padel A) es del Club Norte: sirve para probar a un administrador de otro complejo.
// Todo se reserva dentro de 40 dias, lejos de los datos de ejemplo.
const CANCHA = 2;
const CANCHA_OTRO_COMPLEJO = 4;
let dia;
let diaSiguiente;
let fede;
let lucia;
let admin;
const creadas = [];

const limpiar = async () => {
  await pool.query('DELETE FROM reserva WHERE cancha_id = $1', [CANCHA]);
  if (creadas.length) await pool.query('DELETE FROM reserva WHERE id = ANY($1)', [creadas]);
};
const reservar = async (token, hora, { cancha = CANCHA, fecha = dia } = {}) => {
  const res = await request(app).post('/api/reservas').set('Authorization', token).send({ cancha_id: cancha, fecha, hora });
  if (res.status === 201) creadas.push(res.body.data.id);
  return res;
};
const cambiar = (token, id, cuerpo) => request(app).patch(`/api/reservas/${id}`).set('Authorization', token).send(cuerpo);
const ver = (token, id) => request(app).get(`/api/reservas/${id}`).set('Authorization', token);

before(async () => {
  await limpiar();
  const fechas = (await pool.query("SELECT (CURRENT_DATE + 40)::text AS a, (CURRENT_DATE + 41)::text AS b")).rows[0];
  dia = fechas.a;
  diaSiguiente = fechas.b;
  const entrar = async (email) =>
    `Bearer ${(await request(app).post('/api/auth/login').send({ email, password: 'turnito123' })).body.data.token}`;
  fede = await entrar('fede@turnito.com');
  lucia = await entrar('lucia@turnito.com');
  admin = await entrar('admin@turnito.com'); // administrador del Complejo Las Palmas
});
after(async () => {
  await limpiar();
  await pool.end();
});

// ---------- PATCH /api/reservas/:id ----------

test('cambiar el turno sin sesión: 401', async () => {
  assert.equal((await request(app).patch('/api/reservas/1').send({})).status, 401);
});

test('cambiar el turno: 200, nuevo horario, mismo precio, y el turno viejo queda libre', async () => {
  const propia = (await reservar(fede, '15:00')).body.data;
  const res = await cambiar(fede, propia.id, { fecha: diaSiguiente, hora: '16:00' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.id, propia.id);
  assert.equal(res.body.data.fecha, diaSiguiente);
  assert.equal(res.body.data.hora_inicio, '16:00');
  assert.equal(res.body.data.hora_fin, '17:00');
  assert.equal(res.body.data.precio_total, 18000);
  assert.equal(res.body.data.estado, 'confirmada');
  assert.equal((await reservar(lucia, '15:00')).status, 201);
});

test('cambiar a un turno ocupado: 409, y la reserva conserva su turno', async () => {
  await reservar(lucia, '18:00');
  const propia = (await reservar(fede, '19:00')).body.data;
  const res = await cambiar(fede, propia.id, { fecha: dia, hora: '18:00' });
  assert.equal(res.status, 409);
  assert.equal(res.body.msg, 'Ese turno ya está reservado');
  assert.equal((await ver(fede, propia.id)).body.data.hora_inicio, '19:00');
});

test('cambiar a un turno libre pegado al actual: 200', async () => {
  const propia = (await reservar(fede, '20:00')).body.data;
  const res = await cambiar(fede, propia.id, { fecha: dia, hora: '21:00' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.hora_inicio, '21:00');
});

test('cambiar una reserva ajena 403, inexistente 404, cancelada 409', async () => {
  const propia = (await reservar(fede, '10:00')).body.data;
  assert.equal((await cambiar(lucia, propia.id, { fecha: dia, hora: '11:00' })).status, 403);
  assert.equal((await cambiar(fede, 999999, { fecha: dia, hora: '11:00' })).status, 404);
  await request(app).patch(`/api/reservas/${propia.id}/cancelar`).set('Authorization', fede);
  assert.equal((await cambiar(fede, propia.id, { fecha: dia, hora: '11:00' })).status, 409);
});

test('cambiar una reserva que ya empezó: 400', async () => {
  const { rows } = await pool.query(
    `INSERT INTO reserva (usuario_id, cancha_id, inicio, fin, precio_total)
     VALUES (3, $1, now() - interval '30 minutes', now() + interval '30 minutes', 18000) RETURNING id`,
    [CANCHA],
  );
  const res = await cambiar(fede, rows[0].id, { fecha: dia, hora: '12:00' });
  assert.equal(res.status, 400);
});

test('cambiar una reserva que tiene partido: 409', async () => {
  const propia = (await reservar(fede, '13:00')).body.data;
  await pool.query('INSERT INTO partido (jugadores_necesarios, reserva_id, creador_id) VALUES (10, $1, 3)', [propia.id]);
  const res = await cambiar(fede, propia.id, { fecha: dia, hora: '14:00' });
  assert.equal(res.status, 409);
  assert.equal((await ver(fede, propia.id)).body.data.hora_inicio, '13:00');
});

test('cambiar con datos que no corresponden: 400', async () => {
  const propia = (await reservar(fede, '22:00')).body.data;
  assert.equal((await cambiar(fede, propia.id, {})).status, 400);
  assert.equal((await cambiar(fede, propia.id, { fecha: dia })).status, 400);
  assert.equal((await cambiar(fede, propia.id, { fecha: dia, hora: '12:30' })).status, 400);
  assert.equal((await cambiar(fede, propia.id, { fecha: '2030-02-30', hora: '12:00' })).status, 400);
  assert.equal((await cambiar(fede, propia.id, { fecha: '2020-01-01', hora: '12:00' })).status, 400);
  assert.equal((await cambiar(fede, propia.id, { fecha: dia, hora: '03:00' })).status, 400);
  assert.equal((await cambiar(fede, propia.id, { fecha: dia, hora: '22:00' })).status, 400, 'el mismo turno no es un cambio');
});

// ---------- GET /api/reservas/:id ----------

test('ver una reserva sin sesión: 401; inexistente: 404', async () => {
  assert.equal((await request(app).get('/api/reservas/1')).status, 401);
  assert.equal((await ver(fede, 999999)).status, 404);
});

test('ver una reserva propia trae cancha, complejo y partido_id', async () => {
  const propia = (await reservar(fede, '09:00')).body.data;
  const res = await ver(fede, propia.id);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.cancha, 'Cancha 2');
  assert.equal(res.body.data.complejo, 'Complejo Las Palmas');
  assert.equal(res.body.data.partido_id, null);
  assert.equal(res.body.data.usuario_id, 3);
});

test('ver la reserva de otro jugador: 403', async () => {
  const propia = (await reservar(fede, '09:00', { fecha: diaSiguiente })).body.data;
  assert.equal((await ver(lucia, propia.id)).status, 403);
});

test('un administrador ve las reservas de su complejo, no las de otro', async () => {
  const delComplejo = (await reservar(fede, '11:00', { fecha: diaSiguiente })).body.data;
  const deOtro = (await reservar(fede, '11:00', { cancha: CANCHA_OTRO_COMPLEJO })).body.data;
  assert.equal((await ver(admin, delComplejo.id)).status, 200);
  assert.equal((await ver(admin, deOtro.id)).status, 403);
});

// ---------- GET /api/reservas/mias con page y limit ----------

test('mis reservas paginado: respeta limit, page y devuelve paginacion', async () => {
  for (const hora of ['12:00', '13:00', '14:00']) await reservar(fede, hora, { fecha: diaSiguiente });
  const primera = await request(app).get('/api/reservas/mias?page=1&limit=2').set('Authorization', fede);
  assert.equal(primera.status, 200);
  assert.equal(primera.body.data.length, 2);
  const { total, page, limit, totalPages } = primera.body.paginacion;
  assert.deepEqual([page, limit], [1, 2]);
  assert.ok(total >= 3);
  assert.equal(totalPages, Math.ceil(total / 2));
  assert.ok(primera.body.data.every((r) => r.usuario_id === 3));

  const ultima = await request(app).get(`/api/reservas/mias?page=${totalPages}&limit=2`).set('Authorization', fede);
  assert.equal(ultima.body.data.length, total - 2 * (totalPages - 1));
});

test('mis reservas paginado: ordena por fecha y filtra con q', async () => {
  await reservar(fede, '15:00', { cancha: CANCHA_OTRO_COMPLEJO, fecha: diaSiguiente });
  const desc = await request(app).get('/api/reservas/mias?page=1&limit=20&sortBy=fecha&order=desc').set('Authorization', fede);
  const inicios = desc.body.data.map((r) => r.inicio);
  assert.deepEqual(inicios, [...inicios].sort().reverse());

  const padel = await request(app).get('/api/reservas/mias?page=1&limit=20&q=padel').set('Authorization', fede);
  assert.equal(padel.status, 200);
  assert.ok(padel.body.data.length >= 1);
  assert.ok(padel.body.data.every((r) => r.deporte === 'padel'));
  assert.equal(padel.body.paginacion.total, padel.body.data.length);
});

test('mis reservas sin page ni limit sigue devolviendo todas, sin paginacion', async () => {
  const res = await request(app).get('/api/reservas/mias').set('Authorization', fede);
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.data));
  assert.equal(res.body.paginacion, undefined);
});
