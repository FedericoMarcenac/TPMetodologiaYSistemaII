import { HttpError } from '../errores.js';
import { requerir } from '../validar.js';
import * as canchaRepository from '../repositories/canchaRepository.js';
import * as reservaRepository from '../repositories/reservaRepository.js';
import { FORMATO_FECHA, instanteDelTurno, horaEntera } from './tiempo.js';

const UNA_HORA = 60 * 60 * 1000;

// Lee y valida fecha y hora del pedido; devuelve el instante exacto en que empieza el turno.
function leerTurno({ fecha, hora }) {
  if (!FORMATO_FECHA.test(fecha)) throw new HttpError(400, 'La fecha tiene que tener el formato AAAA-MM-DD');
  if (!/^\d{2}:00$/.test(hora)) throw new HttpError(400, 'La hora tiene que ser en punto, por ejemplo 19:00');
  const inicio = instanteDelTurno(fecha, hora);
  if (!inicio) throw new HttpError(400, 'La fecha o la hora no existen');
  return inicio;
}

// El turno tiene que caer dentro del horario del complejo y en el futuro.
function controlarHorario(cancha, hora, inicio) {
  const h = horaEntera(hora);
  if (h < horaEntera(cancha.horario_apertura) || h >= horaEntera(cancha.horario_cierre)) {
    throw new HttpError(400, `Ese complejo atiende de ${cancha.horario_apertura} a ${cancha.horario_cierre}`);
  }
  if (inicio <= new Date()) throw new HttpError(400, 'Ese turno ya pasó');
}

export async function reservar(usuario, datos) {
  requerir(datos, ['cancha_id', 'fecha', 'hora']);
  const inicio = leerTurno(datos);

  const cancha = await canchaRepository.buscarPorId(Number(datos.cancha_id) || 0);
  if (!cancha) throw new HttpError(404, 'No existe esa cancha');
  if (cancha.estado !== 'disponible') throw new HttpError(409, 'Esa cancha no está disponible');
  controlarHorario(cancha, datos.hora, inicio);

  // El fin y el precio los calcula el servidor: el cliente no los manda.
  // El precio queda congelado en la reserva aunque el complejo lo cambie despues.
  return reservaRepository.crear({
    usuarioId: usuario.id,
    canchaId: cancha.id,
    inicio,
    fin: new Date(inicio.getTime() + UNA_HORA),
    precioTotal: cancha.precio_por_hora,
  });
}

export function misReservas(usuario, query = {}) {
  return reservaRepository.listarDeUsuario(usuario.id, query);
}

export async function obtener(usuario, id) {
  const reserva = await reservaRepository.buscarPorId(Number(id) || 0);
  if (!reserva) throw new HttpError(404, 'No existe esa reserva');
  // La ve su dueño o el administrador del complejo donde esta la cancha; el de otro complejo no.
  const esAdminDelComplejo = usuario.rol === 'administrador' && reserva.complejo_id === usuario.complejo_id;
  if (reserva.usuario_id !== usuario.id && !esAdminDelComplejo) {
    throw new HttpError(403, 'No tenés permiso para ver esa reserva');
  }
  return reserva;
}

// Cambia el turno de una reserva propia, futura y sin partido. El solape lo frena la base (409).
export async function modificar(usuario, id, datos) {
  requerir(datos, ['fecha', 'hora']);
  const reserva = await reservaRepository.buscarPorId(Number(id) || 0);
  if (!reserva) throw new HttpError(404, 'No existe esa reserva');
  if (reserva.usuario_id !== usuario.id) throw new HttpError(403, 'Esa reserva no es tuya');
  if (reserva.estado === 'cancelada') throw new HttpError(409, 'Esa reserva está cancelada');
  if (reserva.inicio <= new Date()) throw new HttpError(400, 'No se puede cambiar el turno de una reserva que ya empezó');
  if (reserva.partido_id) throw new HttpError(409, 'Esa reserva tiene un partido publicado: no se puede cambiar el turno');

  const inicio = leerTurno(datos);
  if (inicio.getTime() === reserva.inicio.getTime()) throw new HttpError(400, 'Elegí un turno distinto al actual');

  const cancha = await canchaRepository.buscarPorId(reserva.cancha_id);
  if (cancha.estado !== 'disponible') throw new HttpError(409, 'Esa cancha no está disponible');
  controlarHorario(cancha, datos.hora, inicio);

  return reservaRepository.actualizarTurno(reserva.id, inicio, new Date(inicio.getTime() + UNA_HORA));
}

export async function cancelar(usuario, id) {
  const reserva = await reservaRepository.buscarPorId(Number(id) || 0);
  if (!reserva) throw new HttpError(404, 'No existe esa reserva');
  if (reserva.usuario_id !== usuario.id) throw new HttpError(403, 'Esa reserva no es tuya');
  if (reserva.estado === 'cancelada') throw new HttpError(409, 'Esa reserva ya está cancelada');
  if (reserva.inicio <= new Date()) throw new HttpError(400, 'No se puede cancelar una reserva que ya empezó');
  return reservaRepository.cancelar(reserva.id);
}
