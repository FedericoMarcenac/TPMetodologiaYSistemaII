import { useState } from 'react';
import { Alert, Avatar, Badge, Button, Card, Dialog, Field, HStack, Input, Portal, Progress, SimpleGrid, Stack, Tabs, Text } from '@chakra-ui/react';
import { ArrowLeft, CalendarDays, CalendarX, Clock, Crown, MapPin, Pencil, SearchX } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router';
import { api } from '../api.js';
import { useCarga } from '../useCarga.js';
import { useSesion } from '../sesion.jsx';
import { Cargando, Encabezado, ErrorCarga, ListaVacia } from '../componentes/estados.jsx';
import ConfirmarAccion from '../componentes/ConfirmarAccion.jsx';
import { avisar } from '../componentes/avisos.jsx';
import { DEPORTES, fechaLarga, lugaresLibres, textoFaltan } from '../partidos.js';

// Los horarios de la base son de Argentina, que no tiene horario de verano.
function yaEmpezo(partido) {
  return new Date(`${partido.fecha}T${partido.hora}:00-03:00`) <= new Date();
}

function Volver() {
  return (
    <Button asChild variant="ghost" size="sm" ms="-2" mt="4">
      <Link to="/partidos"><ArrowLeft /> Partidos</Link>
    </Button>
  );
}

function EstadoPartido({ partido }) {
  if (partido.estado === 'cancelado') return <Badge colorPalette="red" size="lg">Cancelado</Badge>;
  if (partido.completo) return <Badge colorPalette="gray" size="lg">Completo</Badge>;
  return <Badge colorPalette="pelota" size="lg">{textoFaltan(lugaresLibres(partido))}</Badge>;
}

function Cupo({ partido }) {
  return (
    <Stack gap="2">
      <HStack justify="space-between" fontSize="sm">
        <Text fontWeight="600">Jugadores</Text>
        <Text color="fg.muted">{partido.jugadores_actuales} de {partido.jugadores_necesarios}</Text>
      </HStack>
      <Progress.Root
        value={partido.jugadores_actuales}
        max={partido.jugadores_necesarios}
        colorPalette={partido.completo ? 'brand' : 'pelota'}
        size="lg"
        aria-label="Lugares ocupados"
      >
        <Progress.Track borderRadius="full">
          <Progress.Range />
        </Progress.Track>
      </Progress.Root>
    </Stack>
  );
}

function Participantes({ partido, usuarioId }) {
  return (
    <Stack as="ul" listStyleType="none" gap="3">
      {partido.participantes.map((p) => {
        const nombre = `${p.nombre} ${p.apellido}`;
        return (
          <HStack as="li" key={p.usuario_id} gap="3">
            <Avatar.Root size="sm" colorPalette={p.usuario_id === partido.creador_id ? 'pelota' : 'brand'}>
              <Avatar.Fallback name={nombre} />
            </Avatar.Root>
            <Text fontWeight={p.usuario_id === usuarioId ? '700' : '500'}>
              {nombre}{p.usuario_id === usuarioId && ' (vos)'}
            </Text>
            {p.usuario_id === partido.creador_id && (
              <Badge colorPalette="pelota" variant="subtle"><Crown size={12} /> Organiza</Badge>
            )}
          </HStack>
        );
      })}
    </Stack>
  );
}

const MINIMO_JUGADORES = 2;

// El cupo va de los que ya se anotaron (y nunca menos de 2) a la capacidad de la cancha; la API lo vuelve a controlar.
function EditarCupo({ partido, onCambio }) {
  const minimo = Math.max(MINIMO_JUGADORES, partido.jugadores_actuales);
  const [abierto, setAbierto] = useState(false);
  const [valor, setValor] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  function cambiarAbierto(e) {
    setAbierto(e.open);
    setError(null);
    if (e.open) setValor(String(partido.jugadores_necesarios));
  }

  async function guardar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await api.patch(`/partidos/${partido.id}`, { jugadores_necesarios: Number(valor) });
      setAbierto(false);
      avisar('Cupo actualizado');
      onCambio();
    } catch (e) {
      // Por ejemplo, 409 si alguien se sumo mientras tanto y el cupo nuevo quedaba corto.
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog.Root open={abierto} onOpenChange={cambiarAbierto} placement="center">
      <Dialog.Trigger asChild>
        <Button variant="outline" size="lg" w={{ base: 'full', sm: 'auto' }}><Pencil /> Editar cupo</Button>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner px="4">
          <Dialog.Content>
            <form onSubmit={guardar} noValidate>
              <Dialog.Header>
                <Dialog.Title>Editar cupo</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Field.Root invalid={Boolean(error)}>
                  <Field.Label>Jugadores necesarios</Field.Label>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={minimo}
                    max={partido.capacidad}
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                  />
                  <Field.HelperText>
                    Entre {minimo} y {partido.capacidad}, la capacidad de la cancha. Ya hay {partido.jugadores_actuales} anotados.
                  </Field.HelperText>
                  {error && <Field.ErrorText role="alert">{error}</Field.ErrorText>}
                </Field.Root>
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.ActionTrigger asChild>
                  <Button variant="outline" disabled={enviando}>Volver</Button>
                </Dialog.ActionTrigger>
                <Button type="submit" loading={enviando}>Guardar</Button>
              </Dialog.Footer>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

function Acciones({ partido, usuario, onCambio }) {
  const location = useLocation();
  const [enviando, setEnviando] = useState(false);
  const anotado = usuario && partido.participantes.some((p) => p.usuario_id === usuario.id);

  async function sumarme() {
    setEnviando(true);
    try {
      await api.post(`/partidos/${partido.id}/participantes`);
      avisar('¡Te sumaste al partido!');
    } catch (e) {
      // Si alguien ocupo el ultimo lugar mientras miraba la pantalla, la API responde 409.
      avisar(e.message, 'error');
    } finally {
      setEnviando(false);
      onCambio();
    }
  }

  async function bajarme() {
    await api.delete(`/partidos/${partido.id}/participantes`);
    avisar('Te bajaste del partido');
    onCambio();
  }

  async function cancelarPartido() {
    await api.delete(`/partidos/${partido.id}`);
    avisar('Partido cancelado');
    onCambio();
  }

  if (partido.estado === 'cancelado') {
    return (
      <Alert.Root status="error" borderRadius="lg">
        <Alert.Indicator />
        <Alert.Title>Este partido está cancelado: ya no busca jugadores.</Alert.Title>
      </Alert.Root>
    );
  }
  if (yaEmpezo(partido)) {
    return <Text color="fg.muted">Este partido ya empezó.</Text>;
  }
  if (!usuario) {
    return (
      <Button asChild colorPalette="pelota" size="lg" w={{ base: 'full', sm: 'auto' }}>
        <Link to="/login" state={{ desde: location.pathname }}>Entrá para sumarte</Link>
      </Button>
    );
  }
  if (usuario.id === partido.creador_id) {
    return (
      <Stack gap="3">
        <Text color="fg.muted">Sos quien organiza este partido.</Text>
        <Stack direction={{ base: 'column', sm: 'row' }} gap="3">
          <EditarCupo partido={partido} onCambio={onCambio} />
          <ConfirmarAccion
            titulo="¿Cancelar el partido?"
            descripcion="Deja de aparecer en la lista y nadie más se puede sumar. Tu reserva de la cancha sigue en pie."
            textoConfirmar="Cancelar partido"
            peligro
            onConfirmar={cancelarPartido}
          >
            <Button variant="outline" colorPalette="red" size="lg" w={{ base: 'full', sm: 'auto' }}>
              <CalendarX /> Cancelar partido
            </Button>
          </ConfirmarAccion>
        </Stack>
      </Stack>
    );
  }
  if (anotado) {
    return (
      <ConfirmarAccion
        titulo="¿Bajarte del partido?"
        descripcion="Tu lugar queda libre para otra persona."
        textoConfirmar="Bajarme"
        peligro
        onConfirmar={bajarme}
      >
        <Button variant="outline" colorPalette="red" size="lg" w={{ base: 'full', sm: 'auto' }}>Bajarme del partido</Button>
      </ConfirmarAccion>
    );
  }
  if (partido.completo) {
    return <Button size="lg" disabled w={{ base: 'full', sm: 'auto' }}>Sin lugar</Button>;
  }
  return (
    <Button colorPalette="pelota" size="lg" loading={enviando} onClick={sumarme} w={{ base: 'full', sm: 'auto' }}>
      Sumarme
    </Button>
  );
}

export default function Partido() {
  const { id } = useParams();
  const { usuario } = useSesion();
  const { datos: partido, cargando, error, recargar } = useCarga(() => api.get(`/partidos/${id}`), [id]);

  if (error?.status === 404) {
    return (
      <>
        <Volver />
        <Encabezado titulo="Partido" />
        <ListaVacia icono={SearchX} titulo="Ese partido no existe" descripcion="Puede que el link esté mal escrito.">
          <Button asChild variant="outline"><Link to="/partidos">Ver partidos abiertos</Link></Button>
        </ListaVacia>
      </>
    );
  }
  if (error) {
    return (
      <>
        <Volver />
        <Encabezado titulo="Partido" />
        <ErrorCarga error={error} onReintentar={recargar} />
      </>
    );
  }
  // Al recargar despues de sumarse se sigue mostrando el partido, sin volver al esqueleto.
  if (cargando && !partido) {
    return (
      <>
        <Volver />
        <Cargando filas={3} alto="24" />
      </>
    );
  }

  return (
    <>
      <Volver />
      <Encabezado titulo={partido.cancha} descripcion={`${DEPORTES[partido.deporte] ?? partido.deporte} · ${partido.complejo}`}>
        <EstadoPartido partido={partido} />
      </Encabezado>

      <Tabs.Root defaultValue="partido" variant="line" mb="6">
        <Tabs.List>
          <Tabs.Trigger value="partido">Partido y Participantes</Tabs.Trigger>
          <Tabs.Trigger value="detalle">Ficha del Registro (Formulario)</Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="partido" pt="4">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4" alignItems="start">
            <Card.Root variant="outline">
              <Card.Body gap="5">
                <Stack gap="2">
                  <HStack gap="2"><CalendarDays size={18} aria-hidden="true" /><Text>{fechaLarga(partido.fecha)}</Text></HStack>
                  <HStack gap="2"><Clock size={18} aria-hidden="true" /><Text>{partido.hora} h</Text></HStack>
                  <HStack gap="2"><MapPin size={18} aria-hidden="true" /><Text>{partido.complejo}</Text></HStack>
                </Stack>
                <Cupo partido={partido} />
                <Acciones partido={partido} usuario={usuario} onCambio={recargar} />
              </Card.Body>
            </Card.Root>

            <Card.Root variant="outline">
              <Card.Header>
                <Card.Title fontFamily="heading" fontSize="xl">Quiénes juegan</Card.Title>
              </Card.Header>
              <Card.Body>
                <Participantes partido={partido} usuarioId={usuario?.id} />
              </Card.Body>
            </Card.Root>
          </SimpleGrid>
        </Tabs.Content>

        <Tabs.Content value="detalle" pt="4">
          <Card.Root variant="outline">
            <Card.Header>
              <Card.Title>Detalle del registro: Partido #{partido.id}</Card.Title>
              <Card.Description>Visualización estructurada en formulario de todos los atributos de la entidad Partido.</Card.Description>
            </Card.Header>
            <Card.Body>
              <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
                <Field.Root>
                  <Field.Label>ID de Partido</Field.Label>
                  <Input value={partido.id} readOnly bg="bg.muted" />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Deporte</Field.Label>
                  <Input value={DEPORTES[partido.deporte] ?? partido.deporte} readOnly />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Cancha Asignada</Field.Label>
                  <Input value={partido.cancha} readOnly />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Complejo Deportivo</Field.Label>
                  <Input value={partido.complejo} readOnly />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Fecha del Encuentro</Field.Label>
                  <Input value={partido.fecha} readOnly />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Horario</Field.Label>
                  <Input value={`${partido.hora} h`} readOnly />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Jugadores Actuales</Field.Label>
                  <Input value={`${partido.jugadores_actuales} jugadores anotados`} readOnly />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Cupo Total Requerido</Field.Label>
                  <Input value={`${partido.jugadores_necesarios} jugadores`} readOnly />
                </Field.Root>

                <Field.Root>
                  <Field.Label>Estado del Partido</Field.Label>
                  <Input value={partido.estado} readOnly />
                </Field.Root>
              </SimpleGrid>
            </Card.Body>
            <Card.Footer justify="space-between" borderTopWidth="1px" pt="4">
              <Button asChild variant="outline">
                <Link to="/partidos">Volver a lista de partidos</Link>
              </Button>
            </Card.Footer>
          </Card.Root>
        </Tabs.Content>
      </Tabs.Root>
    </>
  );
}
