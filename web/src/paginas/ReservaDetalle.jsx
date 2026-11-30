import { useState } from 'react';
import { Alert, Badge, Button, Card, Field, HStack, Input, NativeSelect, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import { useCarga } from '../useCarga.js';
import { Cargando, Encabezado, ErrorCarga, ListaVacia } from '../componentes/estados.jsx';
import ConfirmarAccion from '../componentes/ConfirmarAccion.jsx';
import { avisar } from '../componentes/avisos.jsx';
import { DEPORTES, fechaLarga } from '../partidos.js';

const pesos = (monto) =>
  monto.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

// Hoy en Argentina como 'AAAA-MM-DD', para que el calendario no deje elegir dias pasados.
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

function Volver() {
  return (
    <Button asChild variant="ghost" size="sm" ms="-2" mt="4">
      <Link to="/mis-reservas"><ArrowLeft /> Mis reservas</Link>
    </Button>
  );
}

function Campo({ etiqueta, valor }) {
  return (
    <Field.Root>
      <Field.Label>{etiqueta}</Field.Label>
      <Input value={valor} readOnly />
    </Field.Root>
  );
}

function CambiarTurno({ reserva, onCambio }) {
  const [fecha, setFecha] = useState(reserva.fecha);
  const [hora, setHora] = useState('');
  const { datos: turnos, cargando, error, recargar } = useCarga(
    () => (fecha ? api.get(`/canchas/${reserva.cancha_id}/disponibilidad?fecha=${fecha}`) : Promise.resolve([])),
    [reserva.cancha_id, fecha, reserva.inicio],
  );

  async function cambiar() {
    try {
      await api.patch(`/reservas/${reserva.id}`, { fecha, hora });
    } catch (e) {
      // Si el turno se ocupo mientras tanto, se vuelve a pedir la grilla y el mensaje queda en el dialogo.
      recargar();
      throw e;
    }
    avisar('Turno cambiado', 'success', `Ahora es el ${fechaLarga(fecha)} a las ${hora} h.`);
    setHora('');
    onCambio();
  }

  const esElActual = (turno) => fecha === reserva.fecha && turno.hora === reserva.hora_inicio;

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Card.Title fontFamily="heading" fontSize="xl">Cambiar turno</Card.Title>
        <Card.Description>Elegí otro día u horario de la misma cancha. El precio de la reserva no cambia.</Card.Description>
      </Card.Header>
      <Card.Body gap="4">
        <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
          <Field.Root>
            <Field.Label>Nueva fecha</Field.Label>
            <Input
              type="date"
              min={hoy()}
              value={fecha}
              onChange={(e) => {
                setFecha(e.target.value);
                setHora('');
              }}
            />
          </Field.Root>

          <Field.Root>
            <Field.Label>Nuevo horario</Field.Label>
            <NativeSelect.Root disabled={!fecha || cargando}>
              <NativeSelect.Field value={hora} onChange={(e) => setHora(e.target.value)}>
                <option value="">{cargando ? 'Buscando horarios...' : 'Elegí un horario'}</option>
                {(turnos ?? []).map((turno) => {
                  const libre = turno.estado === 'libre';
                  const nota = esElActual(turno) ? ' (tu turno actual)' : libre ? '' : turno.estado === 'pasado' ? ' (ya pasó)' : ' (ocupado)';
                  return (
                    <option key={turno.hora} value={turno.hora} disabled={!libre}>
                      {turno.hora} h{nota}
                    </option>
                  );
                })}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>
        </SimpleGrid>

        {error && <Text color="fg.error" role="alert">{error.message}</Text>}
      </Card.Body>
      <Card.Footer>
        <ConfirmarAccion
          titulo="¿Cambiar el turno?"
          descripcion={`Tu reserva pasa al ${fecha ? fechaLarga(fecha) : ''} a las ${hora} h. El turno actual queda libre para otra persona.`}
          textoConfirmar="Cambiar turno"
          onConfirmar={cambiar}
        >
          <Button colorPalette="brand" disabled={!fecha || !hora} w={{ base: 'full', sm: 'auto' }}>Cambiar turno</Button>
        </ConfirmarAccion>
      </Card.Footer>
    </Card.Root>
  );
}

export default function ReservaDetalle() {
  const { id } = useParams();
  const { datos: reserva, cargando, error, recargar } = useCarga(() => api.get(`/reservas/${id}`), [id]);

  if (error?.status === 404 || error?.status === 403) {
    const noExiste = error.status === 404;
    return (
      <>
        <Volver />
        <Encabezado titulo="Reserva" />
        <ListaVacia
          icono={SearchX}
          titulo={noExiste ? 'Esa reserva no existe' : 'Esa reserva no es tuya'}
          descripcion={noExiste ? 'Puede que el link esté mal escrito.' : 'Solo podés ver tus propias reservas.'}
        >
          <Button asChild variant="outline"><Link to="/mis-reservas">Ver mis reservas</Link></Button>
        </ListaVacia>
      </>
    );
  }
  if (error) {
    return (
      <>
        <Volver />
        <Encabezado titulo="Reserva" />
        <ErrorCarga error={error} onReintentar={recargar} />
      </>
    );
  }
  // Al recargar despues de cancelar o cambiar el turno se sigue mostrando la reserva, sin volver al esqueleto.
  if (cargando && !reserva) {
    return (
      <>
        <Volver />
        <Cargando filas={3} alto="24" />
      </>
    );
  }

  const cancelada = reserva.estado === 'cancelada';
  const futura = new Date(reserva.inicio) > new Date();
  const conPartido = Boolean(reserva.partido_id);

  async function cancelar() {
    await api.patch(`/reservas/${reserva.id}/cancelar`);
    avisar(
      'Reserva cancelada',
      'success',
      conPartido ? 'También se canceló el partido asociado a esta reserva.' : 'El turno volvió a quedar disponible.',
    );
    recargar();
  }

  return (
    <>
      <Volver />
      <Encabezado titulo={reserva.cancha} descripcion={`${DEPORTES[reserva.deporte] ?? reserva.deporte} · ${reserva.complejo}`}>
        <Badge colorPalette={cancelada ? 'gray' : 'brand'} size="lg">{cancelada ? 'Cancelada' : 'Confirmada'}</Badge>
      </Encabezado>

      <Stack gap="6" pb="6">
        <Card.Root variant="outline">
          <Card.Header>
            <Card.Title>Detalle del registro: Reserva #{reserva.id}</Card.Title>
            <Card.Description>Todos los datos de la reserva.</Card.Description>
          </Card.Header>
          <Card.Body>
            <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
              <Campo etiqueta="ID de reserva" valor={reserva.id} />
              <Campo etiqueta="Estado" valor={cancelada ? 'Cancelada' : 'Confirmada'} />
              <Campo etiqueta="Cancha" valor={reserva.cancha} />
              <Campo etiqueta="Deporte" valor={DEPORTES[reserva.deporte] ?? reserva.deporte} />
              <Campo etiqueta="Complejo deportivo" valor={reserva.complejo} />
              <Campo etiqueta="Fecha" valor={fechaLarga(reserva.fecha)} />
              <Campo etiqueta="Horario" valor={`${reserva.hora_inicio} a ${reserva.hora_fin} h`} />
              <Campo etiqueta="Precio total" valor={pesos(reserva.precio_total)} />
              <Campo etiqueta="Partido asociado" valor={conPartido ? `Sí, el partido #${reserva.partido_id}` : 'No tiene'} />
            </SimpleGrid>
          </Card.Body>
          <Card.Footer justify="space-between" borderTopWidth="1px" pt="4" wrap="wrap" gap="3">
            <Button asChild variant="outline">
              <Link to="/mis-reservas">Volver a mis reservas</Link>
            </Button>
            <HStack gap="2" wrap="wrap">
              {conPartido && (
                <Button asChild variant="outline">
                  <Link to={`/partidos/${reserva.partido_id}`}>Ver el partido</Link>
                </Button>
              )}
              {futura && !cancelada && (
                <ConfirmarAccion
                  titulo="¿Cancelar esta reserva?"
                  descripcion={
                    conPartido
                      ? 'Esta reserva tiene un partido publicado. Al cancelarla también se cancelará el partido asociado y dejará de aparecer como disponible.'
                      : 'El turno quedará libre para que otra persona pueda reservarlo.'
                  }
                  textoConfirmar="Cancelar reserva"
                  peligro
                  onConfirmar={cancelar}
                >
                  <Button variant="outline" colorPalette="red">Cancelar reserva</Button>
                </ConfirmarAccion>
              )}
            </HStack>
          </Card.Footer>
        </Card.Root>

        {futura && !cancelada && !conPartido && <CambiarTurno reserva={reserva} onCambio={recargar} />}

        {futura && !cancelada && conPartido && (
          <Alert.Root status="info" borderRadius="lg">
            <Alert.Indicator />
            <Alert.Title>Esta reserva tiene un partido publicado, por eso no se puede cambiar el turno.</Alert.Title>
          </Alert.Root>
        )}
      </Stack>
    </>
  );
}
