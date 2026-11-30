import { pool } from '../db.js';

const COLUMNAS = `p.id, p.deporte, p.fecha, to_char(p.hora, 'HH24:MI') AS hora,
       p.jugadores_necesarios, p.jugadores_actuales, p.estado, p.creador_id,
       p.jugadores_actuales >= p.jugadores_necesarios AS completo,
       c.id AS cancha_id, c.nombre AS cancha, c.capacidad,
       k.id AS complejo_id, k.nombre AS complejo`;

const ORIGEN = `FROM partido p
       JOIN reserva r ON r.id = p.reserva_id
       JOIN cancha c ON c.id = r.cancha_id
       JOIN complejo_deportivo k ON k.id = c.complejo_id`;

export async function listarAbiertos({ deporte, canchaId, complejoId, q, page, limit, sortBy = 'fecha', order = 'asc' } = {}) {
  const where = `WHERE p.estado = 'abierto'
        AND p.jugadores_actuales < p.jugadores_necesarios
        AND r.inicio > now()
        AND ($1::text IS NULL OR p.deporte = $1)
        AND ($2::int IS NULL OR c.id = $2)
        AND ($3::int IS NULL OR k.id = $3)
        AND ($4::text IS NULL OR c.nombre ILIKE '%' || $4 || '%' OR k.nombre ILIKE '%' || $4 || '%'
             OR p.deporte ILIKE '%' || $4 || '%')`;

  const direccion = order?.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const camposValidos = { id: 'p.id', fecha: 'r.inicio', deporte: 'p.deporte', jugadores: 'p.jugadores_actuales' };
  const columnaOrden = camposValidos[sortBy] ?? 'r.inicio';

  const params = [deporte ?? null, canchaId ?? null, complejoId ?? null, q ? String(q).trim() : null];

  if (page && limit) {
    const numPage = Math.max(1, parseInt(page, 10) || 1);
    const numLimit = Math.max(1, parseInt(limit, 10) || 10);
    const offset = (numPage - 1) * numLimit;

    const countRes = await pool.query(
      `SELECT count(*)::int AS total
         ${ORIGEN}
         ${where}`,
      params,
    );
    const total = countRes.rows[0].total;

    const query = `SELECT ${COLUMNAS}
         ${ORIGEN}
         ${where}
         ORDER BY ${columnaOrden} ${direccion}, p.id
         LIMIT $5 OFFSET $6`;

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
    `SELECT ${COLUMNAS}
       ${ORIGEN}
       ${where}
     ORDER BY ${columnaOrden} ${direccion}, p.id`,
    params,
  );
  return rows;
}

export async function buscarPorId(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} ${ORIGEN} WHERE p.id = $1`, [id]);
  return rows[0];
}

export async function listarParticipantes(partidoId) {
  const { rows } = await pool.query(
    `SELECT u.id AS usuario_id, u.nombre, u.apellido, pp.fecha_union
       FROM participante_partido pp
       JOIN usuario u ON u.id = pp.usuario_id
      WHERE pp.partido_id = $1
      ORDER BY pp.id`,
    [partidoId],
  );
  return rows;
}

// La reserva con lo que hace falta para decidir si se puede publicar un partido.
export async function buscarReserva(id) {
  const { rows } = await pool.query(
    `SELECT r.id, r.usuario_id, r.estado, r.inicio > now() AS es_futura, c.capacidad
       FROM reserva r
       JOIN cancha c ON c.id = r.cancha_id
      WHERE r.id = $1`,
    [id],
  );
  return rows[0];
}

// El partido con lo que hace falta para decidir si su creador lo puede editar o cancelar.
export async function buscarParaCambiar(id) {
  const { rows } = await pool.query(
    `SELECT p.id, p.creador_id, p.estado, p.jugadores_actuales, c.capacidad, r.inicio > now() AS es_futuro
       FROM partido p
       JOIN reserva r ON r.id = p.reserva_id
       JOIN cancha c ON c.id = r.cancha_id
      WHERE p.id = $1`,
    [id],
  );
  return rows[0];
}

// La condicion va en el UPDATE y no en un SELECT previo: si alguien se esta sumando, el trigger de cupo
// tiene la fila bloqueada, el UPDATE espera y despues compara con los anotados ya actualizados.
// Devuelve false si el cupo nuevo quedaba por debajo de los anotados.
export async function cambiarCupo(id, jugadoresNecesarios) {
  const { rowCount } = await pool.query(
    `UPDATE partido SET jugadores_necesarios = $2
      WHERE id = $1 AND estado = 'abierto' AND jugadores_actuales <= $2`,
    [id, jugadoresNecesarios],
  );
  return rowCount > 0;
}

// Baja logica: el partido queda cancelado y la reserva sigue confirmada.
export async function cancelar(id) {
  const { rowCount } = await pool.query(
    "UPDATE partido SET estado = 'cancelado' WHERE id = $1 AND estado = 'abierto'",
    [id],
  );
  return rowCount > 0;
}

// Solo devuelve el id: el RETURNING sale antes de que el trigger anote al creador,
// asi que jugadores_actuales vendria en 0. El servicio lee el partido despues.
export async function crear({ reservaId, creadorId, jugadoresNecesarios }) {
  const { rows } = await pool.query(
    `INSERT INTO partido (jugadores_necesarios, reserva_id, creador_id)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [jugadoresNecesarios, reservaId, creadorId],
  );
  return rows[0].id;
}

export async function agregarParticipante(partidoId, usuarioId) {
  await pool.query('INSERT INTO participante_partido (usuario_id, partido_id) VALUES ($1, $2)', [usuarioId, partidoId]);
}

// Devuelve cuantas filas borro: 0 si el usuario no estaba anotado.
export async function quitarParticipante(partidoId, usuarioId) {
  const { rowCount } = await pool.query(
    'DELETE FROM participante_partido WHERE partido_id = $1 AND usuario_id = $2',
    [partidoId, usuarioId],
  );
  return rowCount;
}