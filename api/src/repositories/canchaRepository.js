import { pool } from '../db.js';

export async function listar({ deporte, complejoId, q, page, limit, sortBy = 'id', order = 'asc' } = {}) {
  let query = `SELECT c.id, c.nombre, c.deporte, c.capacidad, c.precio_por_hora, c.estado,
            c.complejo_id, cd.nombre AS complejo
       FROM cancha c
       JOIN complejo_deportivo cd ON cd.id = c.complejo_id
      WHERE ($1::text IS NULL OR c.deporte = $1)
        AND ($2::int  IS NULL OR c.complejo_id = $2)
        AND ($3::text IS NULL OR c.nombre ILIKE '%' || $3 || '%' OR cd.nombre ILIKE '%' || $3 || '%' OR c.deporte ILIKE '%' || $3 || '%')
        AND c.estado <> 'inactiva'`;

  const direccion = order?.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const camposValidos = { id: 'c.id', nombre: 'c.nombre', precio_por_hora: 'c.precio_por_hora', capacidad: 'c.capacidad' };
  const columnaOrden = camposValidos[sortBy] ?? 'c.id';
  query += ` ORDER BY ${columnaOrden} ${direccion}`;

  const params = [deporte ?? null, complejoId ?? null, q ? String(q).trim() : null];

  if (page && limit) {
    const numPage = Math.max(1, parseInt(page, 10) || 1);
    const numLimit = Math.max(1, parseInt(limit, 10) || 10);
    const offset = (numPage - 1) * numLimit;

    const countRes = await pool.query(
      `SELECT count(*)::int AS total
         FROM cancha c
         JOIN complejo_deportivo cd ON cd.id = c.complejo_id
        WHERE ($1::text IS NULL OR c.deporte = $1)
          AND ($2::int  IS NULL OR c.complejo_id = $2)
          AND ($3::text IS NULL OR c.nombre ILIKE '%' || $3 || '%' OR cd.nombre ILIKE '%' || $3 || '%' OR c.deporte ILIKE '%' || $3 || '%')
          AND c.estado <> 'inactiva'`,
      params,
    );
    const total = countRes.rows[0].total;

    query += ` LIMIT $4 OFFSET $5`;
    const { rows } = await pool.query(query, [...params, numLimit, offset]);

    return {
      total,
      page: numPage,
      limit: numLimit,
      totalPages: Math.ceil(total / numLimit),
      data: rows,
    };
  }

  const { rows } = await pool.query(query, params);
  return rows;
}

// Trae tambien el horario del complejo: la grilla y las reservas lo necesitan.
export async function buscarPorId(id) {
  const { rows } = await pool.query(
    `SELECT c.id, c.nombre, c.deporte, c.capacidad, c.precio_por_hora, c.estado,
            c.complejo_id, cd.nombre AS complejo,
            to_char(cd.horario_apertura, 'HH24:MI') AS horario_apertura,
            to_char(cd.horario_cierre, 'HH24:MI') AS horario_cierre
       FROM cancha c
       JOIN complejo_deportivo cd ON cd.id = c.complejo_id
      WHERE c.id = $1`,
    [id],
  );
  return rows[0];
}
