import { useEffect, useState } from 'react';
import { Badge, Box, Button, Card, HStack, IconButton, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { CalendarCheck, CalendarClock, LayoutGrid, List } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api.js';
import { useCarga } from '../useCarga.js';
import { Cargando, Encabezado, ErrorCarga, ListaVacia } from '../componentes/estados.jsx';
import ConfirmarAccion from '../componentes/ConfirmarAccion.jsx';
import { BarraFiltrosPaginacion, Paginador } from '../componentes/ControlListado.jsx';
import { avisar } from '../componentes/avisos.jsx';
import { DEPORTES, fechaLarga } from '../partidos.js';

const pesos = (monto) =>
  monto.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

const COLUMNAS_EXPORTACION = [
  { titulo: 'ID', campo: 'id' },
  { titulo: 'Cancha', campo: 'cancha' },
  { titulo: 'Deporte', campo: (r) => DEPORTES[r.deporte] ?? r.deporte },
  { titulo: 'Complejo', campo: 'complejo' },
  { titulo: 'Fecha', campo: 'fecha' },
  { titulo: 'Hora Inicio', campo: 'hora_inicio' },
  { titulo: 'Hora Fin', campo: 'hora_fin' },
  { titulo: 'Monto', campo: (r) => pesos(r.precio_total) },
  { titulo: 'Estado', campo: 'estado' },
];

// Los botones de adentro de una tarjeta o fila clickeable no tienen que abrir el detalle.
// Tambien cubre lo que se dibuja en un Portal (el dialogo de confirmacion), porque el evento sube por el arbol de React.
function SinClick({ children }) {
  return <Box onClick={(e) => e.stopPropagation()}>{children}</Box>;
}

function esFutura(reserva) {
  return new Date(reserva.inicio) > new Date();
}

function TarjetaReserva({ reserva, futura, onCambio }) {
  const navigate = useNavigate();
  const cancelada = reserva.estado === 'cancelada';
  const puedeCancelar = futura && !cancelada;

  async function cancelar() {
    await api.patch(`/reservas/${reserva.id}/cancelar`);
    avisar(
      'Reserva cancelada',
      'success',
      reserva.partido_id
        ? 'También se canceló el partido asociado a esta reserva.'
        : 'El turno volvió a quedar disponible.',
    );
    onCambio();
  }

  return (
    <Card.Root
      variant="outline"
      opacity={cancelada ? 0.7 : 1}
      cursor="pointer"
      _hover={{ bg: 'bg.subtle' }}
      onClick={() => navigate(`/mis-reservas/${reserva.id}`)}
    >
      <Card.Body gap="3">
        <HStack justify="space-between" align="start" gap="3">
          <Stack gap="1" minW="0">
            <Text color="brand.fg" fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider">
              {DEPORTES[reserva.deporte] ?? reserva.deporte}
            </Text>
            <Card.Title fontFamily="heading" fontSize="xl" lineHeight="1.1">
              <Link
                to={`/mis-reservas/${reserva.id}`}
                aria-label={`Ver el detalle de la reserva en ${reserva.cancha}`}
                onClick={(e) => e.stopPropagation()}
              >
                {reserva.cancha}
              </Link>
            </Card.Title>
            <Text color="fg.muted" fontSize="sm">{reserva.complejo}</Text>
          </Stack>
          <Badge colorPalette={cancelada ? 'gray' : 'brand'}>
            {cancelada ? 'Cancelada' : 'Confirmada'}
          </Badge>
        </HStack>

        <Stack gap="1">
          <Text fontWeight="600">{fechaLarga(reserva.fecha)}</Text>
          <Text color="fg.muted" fontSize="sm">{reserva.hora_inicio} a {reserva.hora_fin} h</Text>
          <Text fontWeight="600">{pesos(reserva.precio_total)}</Text>
        </Stack>

        {reserva.partido_id && !cancelada && (
          <Badge colorPalette="pelota" alignSelf="start">Tiene un partido asociado</Badge>
        )}

        <SinClick>
          <HStack gap="2">
            <Button asChild variant="outline" flex="1">
              <Link to={`/mis-reservas/${reserva.id}`}>Ver detalle</Link>
            </Button>
            {puedeCancelar && (
              <ConfirmarAccion
                titulo="¿Cancelar esta reserva?"
                descripcion={
                  reserva.partido_id
                    ? 'Esta reserva tiene un partido publicado. Al cancelarla también se cancelará el partido asociado y dejará de aparecer como disponible.'
                    : 'El turno quedará libre para que otra persona pueda reservarlo.'
                }
                textoConfirmar="Cancelar reserva"
                peligro
                onConfirmar={cancelar}
              >
                <Button variant="outline" colorPalette="red" flex="1">Cancelar reserva</Button>
              </ConfirmarAccion>
            )}
          </HStack>
        </SinClick>
      </Card.Body>
    </Card.Root>
  );
}

function TablaReservas({ reservas, onCambio }) {
  const navigate = useNavigate();
  return (
    <Box overflowX="auto" borderWidth="1px" borderRadius="xl">
      <Table.Root size="sm" variant="outline" interactive>
        <Table.Header>
          <Table.Row bg="bg.subtle">
            <Table.ColumnHeader w="16">ID</Table.ColumnHeader>
            <Table.ColumnHeader>Cancha</Table.ColumnHeader>
            <Table.ColumnHeader>Deporte</Table.ColumnHeader>
            <Table.ColumnHeader>Complejo</Table.ColumnHeader>
            <Table.ColumnHeader>Fecha</Table.ColumnHeader>
            <Table.ColumnHeader>Horario</Table.ColumnHeader>
            <Table.ColumnHeader>Precio</Table.ColumnHeader>
            <Table.ColumnHeader>Estado</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Acción</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {reservas.map((r) => {
            const cancelada = r.estado === 'cancelada';
            const futura = esFutura(r);
            return (
              <Table.Row
                key={r.id}
                opacity={cancelada ? 0.6 : 1}
                cursor="pointer"
                tabIndex={0}
                aria-label={`Ver el detalle de la reserva ${r.id}`}
                onClick={() => navigate(`/mis-reservas/${r.id}`)}
                onKeyDown={(e) => e.key === 'Enter' && navigate(`/mis-reservas/${r.id}`)}
              >
                <Table.Cell fontWeight="600">{r.id}</Table.Cell>
                <Table.Cell fontWeight="600">{r.cancha}</Table.Cell>
                <Table.Cell>{DEPORTES[r.deporte] ?? r.deporte}</Table.Cell>
                <Table.Cell>{r.complejo}</Table.Cell>
                <Table.Cell>{r.fecha}</Table.Cell>
                <Table.Cell>{r.hora_inicio} - {r.hora_fin} h</Table.Cell>
                <Table.Cell>{pesos(r.precio_total)}</Table.Cell>
                <Table.Cell>
                  <Badge colorPalette={cancelada ? 'gray' : 'brand'} size="sm">
                    {cancelada ? 'Cancelada' : 'Confirmada'}
                  </Badge>
                </Table.Cell>
                <Table.Cell textAlign="end">
                  <SinClick>
                    {futura && !cancelada && (
                      <ConfirmarAccion
                        titulo="¿Cancelar esta reserva?"
                        descripcion="El turno quedará liberado para que otros puedan reservarlo."
                        textoConfirmar="Cancelar"
                        peligro
                        onConfirmar={async () => {
                          await api.patch(`/reservas/${r.id}/cancelar`);
                          avisar('Reserva cancelada', 'success');
                          onCambio();
                        }}
                      >
                        <Button size="xs" variant="outline" colorPalette="red">Cancelar</Button>
                      </ConfirmarAccion>
                    )}
                  </SinClick>
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>
    </Box>
  );
}

export default function MisReservas() {
  const [busqueda, setBusqueda] = useState('');
  const [q, setQ] = useState(''); // la busqueda ya esperada: la API se consulta cuando se deja de escribir
  const [limite, setLimite] = useState(10);
  const [pagina, setPagina] = useState(1);
  const [vista, setVista] = useState('tarjetas'); // 'tarjetas' | 'tabla'

  useEffect(() => {
    const espera = setTimeout(() => {
      setQ(busqueda.trim());
      setPagina(1);
    }, 300);
    return () => clearTimeout(espera);
  }, [busqueda]);

  // El paginado, el filtro y el orden los hace la API: la pantalla pide solo la pagina que muestra.
  const parametros = new URLSearchParams({ page: pagina, limit: limite, sortBy: 'fecha', order: 'desc' });
  if (q) parametros.set('q', q);
  const { datos: respuesta, cargando, error, recargar } = useCarga(
    () => api.pagina(`/reservas/mias?${parametros}`),
    [pagina, limite, q],
  );

  // Los reportes salen con todas las reservas que coinciden con la busqueda, no solo con la pagina abierta.
  const { datos: todas, recargar: recargarTodas } = useCarga(
    () => api.get(`/reservas/mias${q ? `?q=${encodeURIComponent(q)}` : ''}`),
    [q],
  );

  function recargarTodo() {
    recargar();
    recargarTodas();
  }

  const reservas = respuesta?.data ?? [];
  const paginacion = respuesta?.paginacion;
  const total = paginacion?.total ?? 0;
  const totalPaginas = paginacion?.totalPages || 1;

  const proximas = reservas.filter(esFutura).sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  const pasadas = reservas.filter((reserva) => !esFutura(reserva)).sort((a, b) => new Date(b.inicio) - new Date(a.inicio));

  return (
    <>
      <Encabezado
        titulo="Mis reservas"
        descripcion="Consultá tus próximos turnos y revisá las reservas anteriores."
      />

      <Stack gap="3" pb="4">
        <HStack justify="space-between" wrap="wrap" gap="3">
          <Text color="fg.muted" fontSize="sm">
            {paginacion ? `${total} ${q ? 'reservas encontradas' : 'reservas registradas en total'}` : ''}
          </Text>

          <HStack gap="1" bg="bg.muted" p="0.5" borderRadius="lg">
            <IconButton
              size="xs"
              variant={vista === 'tarjetas' ? 'solid' : 'ghost'}
              aria-label="Vista cuadrícula"
              onClick={() => setVista('tarjetas')}
            >
              <LayoutGrid size={14} />
            </IconButton>
            <IconButton
              size="xs"
              variant={vista === 'tabla' ? 'solid' : 'ghost'}
              aria-label="Vista tabla"
              onClick={() => setVista('tabla')}
            >
              <List size={14} />
            </IconButton>
          </HStack>
        </HStack>

        <BarraFiltrosPaginacion
          busqueda={busqueda}
          onCambiarBusqueda={setBusqueda}
          placeholderBusqueda="Buscar por cancha, complejo o deporte..."
          limite={limite}
          onCambiarLimite={(l) => { setLimite(l); setPagina(1); }}
          total={total}
          pagina={pagina}
          tituloExportacion="Mis Reservas - Turnito"
          columnasExportacion={COLUMNAS_EXPORTACION}
          datosParaExportar={todas ?? []}
        />
      </Stack>

      {cargando && !respuesta && <Cargando filas={3} alto="36" />}
      {error && <ErrorCarga error={error} onReintentar={recargarTodo} />}

      {!cargando && !error && paginacion && total === 0 && !q && (
        <ListaVacia
          titulo="Todavía no tenés reservas"
          descripcion="Buscá una cancha y reservá tu primer turno."
        >
          <Button asChild colorPalette="brand"><Link to="/canchas">Buscar canchas</Link></Button>
        </ListaVacia>
      )}

      {!error && paginacion && total === 0 && q && (
        <ListaVacia titulo="No se encontraron reservas con esa búsqueda." />
      )}

      {!error && total > 0 && (
        <>
          {vista === 'tabla' ? (
            <TablaReservas reservas={reservas} onCambio={recargarTodo} />
          ) : (
            <Stack gap="8" pb="4">
              {proximas.length > 0 && (
                <Stack gap="3">
                  <HStack gap="2">
                    <CalendarClock size={20} aria-hidden="true" />
                    <Text fontFamily="heading" fontWeight="700" fontSize="2xl">Próximas</Text>
                  </HStack>
                  <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="4">
                    {proximas.map((reserva) => (
                      <TarjetaReserva key={reserva.id} reserva={reserva} futura onCambio={recargarTodo} />
                    ))}
                  </SimpleGrid>
                </Stack>
              )}

              {pasadas.length > 0 && (
                <Stack gap="3">
                  <HStack gap="2">
                    <CalendarCheck size={20} aria-hidden="true" />
                    <Text fontFamily="heading" fontWeight="700" fontSize="2xl">Pasadas</Text>
                  </HStack>
                  <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="4">
                    {pasadas.map((reserva) => (
                      <TarjetaReserva key={reserva.id} reserva={reserva} futura={false} onCambio={recargarTodo} />
                    ))}
                  </SimpleGrid>
                </Stack>
              )}
            </Stack>
          )}

          <Paginador
            pagina={pagina}
            totalPaginas={totalPaginas}
            onCambiarPagina={setPagina}
          />
        </>
      )}
    </>
  );
}
