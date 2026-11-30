import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db.js';

// Todo lo de este test sale de reservas en la Cancha 2 (futbol, capacidad 10), que no tiene
// reservas en el seed. Al borrarlas se borran en cascada sus partidos y participantes.
const borrarPrueba = () => pool.query('DELETE FROM reserva WHERE cancha_id = 2');
const CAPACIDAD = 10;
const IGNACIO = 2;
const FEDE = 3;

let ignacio;
let fede;
let lucia;

before(async () => {
  await borrarPrueba();
  const entrar = async (email) =>
    `Bearer ${(await request(app).post('/api/auth/login').send({ email, password: 'turnito123' })).body.data.token}`;
  ignacio = await entrar('jugador@turnito.com');
  fede = await entrar('fede@turnito.com');
  lucia = await entrar('lucia@turnito.com');
});
after(async () => {
  await borrarPrueba();
  await pool.end();
});

// Crea una reserva de una hora en la Cancha 2, a `dias` de hoy (negativo = en el pasado).
// Cada reserva usa un turno distinto para no chocar con la restriccion de solapamiento.
let creadas = 0;
async function reservar(usuarioId, dias = 7) {
  const hora = 9 + (creadas % 12);
  dias += Math.floor(creadas / 12) * Math.sign(dias);
  creadas++;
  const { rows } = await pool.query(
    `INSERT INTO reserva (usuario_id, cancha_id, inicio, fin, precio_total)
     VALUES ($1, 2,
             ((CURRENT_DATE + $2::int) + make_time($3, 0, 0)) AT TIME ZONE 'America/Argentina/Buenos_Aires',
             ((CURRENT_DATE + $2::int) + make_time($3 + 1, 0, 0)) AT TIME ZONE 'America/Argentina/Buenos_Aires',
             18000)
     RETURNING id`,
    [usuarioId, dias, hora],
  );
  return rows[0].id;
}

const publicar = (token, datos) => request(app).post('/api/partidos').set('Authorization', token).send(datos);
const sumarse = (token, id) => request(app).post(`/api/partidos/${id}/participantes`).set('Authorization', token);
const bajarse = (token, id) => request(app).delete(`/api/partidos/${id}/participantes`).set('Authorization', token);
const abiertos = async () => (await request(app).get('/api/partidos')).body.data.map((p) => p.id);

// Publica un partido de Ignacio y devuelve su id.
async function partidoDe(jugadores) {
  const res = await publicar(ignacio, { reserva_id: await reservar(IGNACIO), jugadores_necesarios: jugadores });
  assert.equal(res.status, 201);
  return res.body.data.id;
}

test('publicar desde una reserva propia: 201, el creador queda anotado y aparece en la lista', async () => {
  const reserva = await reservar(IGNACIO);
  const res = await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: 6 });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.deporte, 'futbol');
  assert.equal(res.body.data.cancha, 'Cancha 2');
  assert.equal(res.body.data.estado, 'abierto');
  assert.equal(res.body.data.jugadores_actuales, 1);
  assert.equal(res.body.data.completo, false);
  assert.deepEqual(res.body.data.participantes.map((p) => p.usuario_id), [IGNACIO]);
  assert.ok((await abiertos()).includes(res.body.data.id));
});

test('publicar desde una reserva ajena: 403', async () => {
  const res = await publicar(fede, { reserva_id: await reservar(IGNACIO), jugadores_necesarios: 6 });
  assert.equal(res.status, 403);
  assert.equal(res.body.msg, 'Esa reserva no es tuya');
});

test('publicar: sin sesión 401, reserva inexistente 404, faltan datos 400', async () => {
  assert.equal((await request(app).post('/api/partidos').send({ reserva_id: 1, jugadores_necesarios: 4 })).status, 401);
  assert.equal((await publicar(ignacio, { reserva_id: 999999, jugadores_necesarios: 4 })).status, 404);
  assert.equal((await publicar(ignacio, { jugadores_necesarios: 4 })).status, 400);
});

test('publicar: jugadores fuera de rango 400; los extremos 2 y la capacidad se aceptan', async () => {
  const reserva = await reservar(IGNACIO);
  for (const jugadores of [1, CAPACIDAD + 1, 2.5, 'diez']) {
    const res = await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: jugadores });
    assert.equal(res.status, 400, String(jugadores));
  }
  assert.equal((await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: 2 })).status, 201);
  const otra = await publicar(ignacio, { reserva_id: await reservar(IGNACIO), jugadores_necesarios: CAPACIDAD });
  assert.equal(otra.status, 201);
});

test('publicar desde una reserva pasada o cancelada: 400', async () => {
  const pasada = await publicar(ignacio, { reserva_id: await reservar(IGNACIO, -1), jugadores_necesarios: 4 });
  assert.equal(pasada.status, 400);

  const reserva = await reservar(IGNACIO);
  await pool.query("UPDATE reserva SET estado = 'cancelada' WHERE id = $1", [reserva]);
  const cancelada = await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: 4 });
  assert.equal(cancelada.status, 400);
});

test('publicar dos veces desde la misma reserva: 409', async () => {
  const reserva = await reservar(IGNACIO);
  assert.equal((await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: 4 })).status, 201);
  const otraVez = await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: 4 });
  assert.equal(otraVez.status, 409);
  assert.equal(otraVez.body.msg, 'Esa reserva ya tiene un partido');
});

test('sumarse: 201 y suma un jugador; la segunda vez 409', async () => {
  const id = await partidoDe(4);
  const res = await sumarse(fede, id);
  assert.equal(res.status, 201);
  assert.equal(res.body.data.jugadores_actuales, 2);
  assert.deepEqual(res.body.data.participantes.map((p) => p.usuario_id), [IGNACIO, FEDE]);

  const otraVez = await sumarse(fede, id);
  assert.equal(otraVez.status, 409);
  assert.equal(otraVez.body.msg, 'Ya estás anotado en este partido');
});

test('sumarse: sin sesión 401, partido inexistente 404', async () => {
  const id = await partidoDe(4);
  assert.equal((await request(app).post(`/api/partidos/${id}/participantes`)).status, 401);
  assert.equal((await sumarse(fede, 999999)).status, 404);
  assert.equal((await sumarse(fede, 'abc')).status, 404);
});

test('dos personas por el último lugar a la vez: entra una sola', async () => {
  const id = await partidoDe(2); // el creador ocupa uno, queda un lugar
  const respuestas = await Promise.all([sumarse(fede, id), sumarse(lucia, id)]);

  assert.deepEqual(respuestas.map((r) => r.status).sort(), [201, 409]);
  assert.equal(respuestas.find((r) => r.status === 409).body.msg, 'El partido ya no tiene lugar');

  const partido = (await request(app).get(`/api/partidos/${id}`)).body.data;
  assert.equal(partido.jugadores_actuales, 2);
  assert.equal(partido.participantes.length, 2);
  assert.equal(partido.completo, true);
  assert.ok(!(await abiertos()).includes(id));
});

test('bajarse de un partido completo lo vuelve a abrir', async () => {
  const id = await partidoDe(2);
  assert.equal((await sumarse(fede, id)).status, 201);
  assert.ok(!(await abiertos()).includes(id));

  const res = await bajarse(fede, id);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.jugadores_actuales, 1);
  assert.equal(res.body.data.completo, false);
  assert.ok((await abiertos()).includes(id));
  assert.equal((await sumarse(lucia, id)).status, 201);
});

test('bajarse: el creador 403, alguien que no estaba anotado 404', async () => {
  const id = await partidoDe(4);
  const creador = await bajarse(ignacio, id);
  assert.equal(creador.status, 403);
  const noAnotado = await bajarse(fede, id);
  assert.equal(noAnotado.status, 404);
  assert.equal(noAnotado.body.msg, 'No estás anotado en este partido');
});

test('si se cancela la reserva, el partido queda cancelado y no deja sumarse', async () => {
  const reserva = await reservar(IGNACIO);
  const id = (await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: 4 })).body.data.id;
  await pool.query("UPDATE reserva SET estado = 'cancelada' WHERE id = $1", [reserva]);

  const partido = (await request(app).get(`/api/partidos/${id}`)).body.data;
  assert.equal(partido.estado, 'cancelado');
  assert.ok(!(await abiertos()).includes(id));
  assert.equal((await sumarse(fede, id)).status, 409);
});

const editar = (token, id, datos) => request(app).patch(`/api/partidos/${id}`).set('Authorization', token).send(datos);
const cancelar = (token, id) => request(app).delete(`/api/partidos/${id}`).set('Authorization', token);

test('editar el cupo: el creador lo cambia y el partido devuelto lo muestra', async () => {
  const id = await partidoDe(4);
  const res = await editar(ignacio, id, { jugadores_necesarios: 8 });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.jugadores_necesarios, 8);
  assert.equal(res.body.data.jugadores_actuales, 1);
  assert.equal(res.body.data.completo, false);
});

test('editar el cupo: no baja de los anotados ni pasa la capacidad; igual a los anotados lo completa', async () => {
  const id = await partidoDe(4);
  await sumarse(fede, id);
  await sumarse(lucia, id);

  for (const jugadores of [2, CAPACIDAD + 1, 3.5, 'seis']) {
    const res = await editar(ignacio, id, { jugadores_necesarios: jugadores });
    assert.equal(res.status, 400, `con ${jugadores}`);
    assert.equal(res.body.msg, `Los jugadores necesarios tienen que ser un número entero entre 3 y ${CAPACIDAD}`);
  }

  const res = await editar(ignacio, id, { jugadores_necesarios: 3 });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.completo, true);
  assert.ok(!(await abiertos()).includes(id));
});

test('editar el cupo: otro jugador 403, sin sesión 401, partido inexistente 404, sin datos 400', async () => {
  const id = await partidoDe(4);
  const ajeno = await editar(fede, id, { jugadores_necesarios: 6 });
  assert.equal(ajeno.status, 403);
  assert.equal(ajeno.body.msg, 'Solo el creador puede cambiar el partido');
  assert.equal((await request(app).patch(`/api/partidos/${id}`).send({ jugadores_necesarios: 6 })).status, 401);
  assert.equal((await editar(ignacio, 999999, { jugadores_necesarios: 6 })).status, 404);
  assert.equal((await editar(ignacio, id, {})).status, 400);
});

test('cancelar: el partido queda cancelado, la reserva sigue confirmada y nadie más se puede sumar', async () => {
  const reserva = await reservar(IGNACIO);
  const id = (await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: 4 })).body.data.id;

  const res = await cancelar(ignacio, id);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.estado, 'cancelado');
  const { rows } = await pool.query('SELECT estado FROM reserva WHERE id = $1', [reserva]);
  assert.equal(rows[0].estado, 'confirmada');
  assert.ok(!(await abiertos()).includes(id));
  assert.equal((await sumarse(fede, id)).status, 409);
});

test('cancelar o editar un partido ya cancelado: 400', async () => {
  const id = await partidoDe(4);
  await cancelar(ignacio, id);
  const otraVez = await cancelar(ignacio, id);
  assert.equal(otraVez.status, 400);
  assert.equal(otraVez.body.msg, 'El partido está cancelado');
  assert.equal((await editar(ignacio, id, { jugadores_necesarios: 6 })).status, 400);
});

test('cancelar: otro jugador 403, sin sesión 401, partido inexistente 404', async () => {
  const id = await partidoDe(4);
  assert.equal((await cancelar(fede, id)).status, 403);
  assert.equal((await request(app).delete(`/api/partidos/${id}`)).status, 401);
  assert.equal((await cancelar(ignacio, 999999)).status, 404);
  assert.equal((await request(app).get(`/api/partidos/${id}`)).body.data.estado, 'abierto');
});

test('un partido que ya empezó no se puede editar ni cancelar: 400', async () => {
  const reserva = await reservar(IGNACIO);
  const id = (await publicar(ignacio, { reserva_id: reserva, jugadores_necesarios: 4 })).body.data.id;
  // Se corre la reserva un año para atras, lejos de los turnos que usan los demas tests.
  await pool.query("UPDATE reserva SET inicio = inicio - interval '400 days', fin = fin - interval '400 days' WHERE id = $1", [reserva]);

  const edicion = await editar(ignacio, id, { jugadores_necesarios: 6 });
  assert.equal(edicion.status, 400);
  assert.equal(edicion.body.msg, 'El partido ya empezó');
  assert.equal((await cancelar(ignacio, id)).status, 400);
});

test('la búsqueda q también encuentra por deporte', async () => {
  const id = await partidoDe(4);
  const buscar = async (q) => (await request(app).get(`/api/partidos?q=${q}`)).body.data.map((p) => p.id);
  assert.ok((await buscar('futbol')).includes(id));
  assert.ok((await buscar('FUT')).includes(id));
  assert.ok(!(await buscar('padel')).includes(id));
});
