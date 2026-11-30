import { pool } from '../db.js';

const COLUMNAS = `r.id, r.inicio, r.fin, r.fecha,
                  to_char(r.hora_inicio, 'HH24:MI') AS hora_inicio,
                  to_char(r.hora_fin, 'HH24:MI') AS hora_fin,
                  r.precio_total, r.estado, r.usuario_id, r.cancha_id`;

export async function horasOcupadas(canchaId, fecha) {
  const { rows } = await pool.query(
    `SELECT to_char(hora_inicio, 'HH24:MI') AS hora
       FROM reserva
      WHERE cancha_id = $1 AND fecha = $2::date AND estado <> 'cancelada'`,
    [canchaId, fecha],
  );
  return rows.map((fila) => fila.hora);
}

// Si el turno ya esta ocupado, la restriccion de exclusion de la base tira 23P01
// y el manejador de errores lo convierte en 409.
export async function crear({ usuarioId, canchaId, inicio, fin, precioTotal }) {
  const { rows } = await pool.query(
    `INSERT INTO reserva AS r (usuario_id, cancha_id, inicio, fin, precio_total)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${COLUMNAS}`,
    [usuarioId, canchaId, inicio, fin, precioTotal],
  );
  return rows[0];
}

export async function buscarPorId(id) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNAS},
            c.nombre AS cancha, c.deporte, c.complejo_id, cd.nombre AS complejo,
            p.id AS partido_id
       FROM reserva r
       JOIN cancha c ON c.id = r.cancha_id
       JOIN complejo_deportivo cd ON cd.id = c.complejo_id
       LEFT JOIN partido p ON p.reserva_id = r.id
      WHERE r.id = $1`,
    [id],
  );
  return rows[0];
}

export async function listarDeUsuario(usuarioId, { q, page, limit, sortBy = 'fecha', order = 'asc' } = {}) {
  const where = `WHERE r.usuario_id = $1
    AND ($2::text IS NULL OR c.nombre ILIKE '%' || $2 || '%' OR cd.nombre ILIKE '%' || $2 || '%' OR c.deporte ILIKE '%' || $2 || '%')`;

  const direccion = order?.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const camposValidos = { id: 'r.id', fecha: 'r.inicio', precio: 'r.precio_total' };
  const columnaOrden = camposValidos[sortBy] ?? 'r.inicio';

  const params = [usuarioId, q ? String(q).trim() : null];

  if (page && limit) {
    const numPage = Math.max(1, parseInt(page, 10) || 1);
    const numLimit = Math.max(1, parseInt(limit, 10) || 10);
    const offset = (numPage - 1) * numLimit;

    const countRes = await pool.query(
      `SELECT count(*)::int AS total
         FROM reserva r
         JOIN cancha c ON c.id = r.cancha_id
         JOIN complejo_deportivo cd ON cd.id = c.complejo_id
         ${where}`,
      params,
    );
    const total = countRes.rows[0].total;

    const query = `SELECT ${COLUMNAS},
            c.nombre AS cancha, c.deporte, cd.nombre AS complejo,
            p.id AS partido_id
       FROM reserva r
       JOIN cancha c ON c.id = r.cancha_id
       JOIN complejo_deportivo cd ON cd.id = c.complejo_id
       LEFT JOIN partido p ON p.reserva_id = r.id
       ${where}
       ORDER BY ${columnaOrden} ${direccion}
       LIMIT $3 OFFSET $4`;

    const { rows } = await pool.query(query, [...params, numLimit, offset]);
    return {
      total,
      page: numPage,
      limit: numLimit,
      totalPages: Math.ceil(total / numLimit),
      data: rows,
    };
  }

  const { rows } = await pool.query(
    `SELECT ${COLUMNAS},
            c.nombre AS cancha, c.deporte, cd.nombre AS complejo,
            p.id AS partido_id
       FROM reserva r
       JOIN cancha c ON c.id = r.cancha_id
       JOIN complejo_deportivo cd ON cd.id = c.complejo_id
       LEFT JOIN partido p ON p.reserva_id = r.id
       ${where}
       ORDER BY ${columnaOrden} ${direccion}`,
    params,
  );
  return rows;
}

// El trigger de la base cancela el partido de esta reserva, si lo tiene.
export async function cancelar(id) {
  const { rows } = await pool.query(
    `UPDATE reserva AS r SET estado = 'cancelada'
      WHERE r.id = $1
      RETURNING ${COLUMNAS}`,
    [id],
  );
  return rows[0];
}

// Cambia el turno de una reserva. El precio queda como estaba: se congeló al reservar.
// Si el turno nuevo ya esta ocupado, la restriccion de exclusion de la base tira 23P01 y el manejador de errores lo convierte en 409.
export async function actualizarTurno(id, inicio, fin) {
  await pool.query('UPDATE reserva SET inicio = $2, fin = $3 WHERE id = $1', [id, inicio, fin]);
  return buscarPorId(id);
}
