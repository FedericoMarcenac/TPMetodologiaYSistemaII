import { useState, useMemo } from 'react';
import { Badge, Box, Button, Card, HStack, IconButton, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { CalendarCheck, CalendarClock, LayoutGrid, List } from 'lucide-react';
import { Link } from 'react-router';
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

function esFutura(reserva) {
  return new Date(reserva.inicio) > new Date();
}

function TarjetaReserva({ reserva, futura, onCambio }) {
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
    <Card.Root variant="outline" opacity={cancelada ? 0.7 : 1}>
      <Card.Body gap="3">
        <HStack justify="space-between" align="start" gap="3">
          <Stack gap="1" minW="0">
            <Text color="brand.fg" fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider">
              {DEPORTES[reserva.deporte] ?? reserva.deporte}
            </Text>
            <Card.Title fontFamily="heading" fontSize="xl" lineHeight="1.1">{reserva.cancha}</Card.Title>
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
            <Button variant="outline" colorPalette="red" w="full">Cancelar reserva</Button>
          </ConfirmarAccion>
        )}
      </Card.Body>
    </Card.Root>
  );
}

function TablaReservas({ reservas, onCambio }) {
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
              <Table.Row key={r.id} opacity={cancelada ? 0.6 : 1}>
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
  const { datos, cargando, error, recargar } = useCarga(() => api.get('/reservas/mias'), []);

  const [busqueda, setBusqueda] = useState('');
  const [limite, setLimite] = useState(10);
  const [pagina, setPagina] = useState(1);
  const [vista, setVista] = useState('tarjetas'); // 'tarjetas' | 'tabla'

  const reservasFiltradas = useMemo(() => {
    if (!datos) return [];
    if (!busqueda.trim()) return datos;
    const q = busqueda.toLowerCase().trim();
    return datos.filter(
      (r) =>
        (r.cancha && r.cancha.toLowerCase().includes(q)) ||
        (r.complejo && r.complejo.toLowerCase().includes(q)) ||
        (DEPORTES[r.deporte] && DEPORTES[r.deporte].toLowerCase().includes(q)),
    );
  }, [datos, busqueda]);

  const total = reservasFiltradas.length;
  const totalPaginas = Math.ceil(total / limite) || 1;
  const inicio = (pagina - 1) * limite;
  const reservasPaginadas = reservasFiltradas.slice(inicio, inicio + limite);

  const proximas = reservasPaginadas.filter(esFutura).sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  const pasadas = reservasPaginadas.filter((reserva) => !esFutura(reserva)).sort((a, b) => new Date(b.inicio) - new Date(a.inicio));

  return (
    <>
      <Encabezado
        titulo="Mis reservas"
        descripcion="Consultá tus próximos turnos y revisá las reservas anteriores."
      />

      <Stack gap="3" pb="4">
        <HStack justify="space-between" wrap="wrap" gap="3">
          <Text color="fg.muted" fontSize="sm">
            {datos ? `${datos.length} reservas registradas en total` : ''}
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
          onCambiarBusqueda={(val) => { setBusqueda(val); setPagina(1); }}
          placeholderBusqueda="Buscar por cancha, complejo o deporte..."
          limite={limite}
          onCambiarLimite={(l) => { setLimite(l); setPagina(1); }}
          total={total}
          pagina={pagina}
          tituloExportacion="Mis Reservas - Turnito"
          columnasExportacion={COLUMNAS_EXPORTACION}
          datosParaExportar={reservasFiltradas}
        />
      </Stack>

      {cargando && !datos && <Cargando filas={3} alto="36" />}
      {error && <ErrorCarga error={error} onReintentar={recargar} />}

      {!cargando && !error && datos?.length === 0 && (
        <ListaVacia
          titulo="Todavía no tenés reservas"
          descripcion="Buscá una cancha y reservá tu primer turno."
        >
          <Button asChild colorPalette="brand"><Link to="/canchas">Buscar canchas</Link></Button>
        </ListaVacia>
      )}

      {!cargando && !error && datos?.length > 0 && (
        <>
          {vista === 'tabla' ? (
            <TablaReservas reservas={reservasPaginadas} onCambio={recargar} />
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
                      <TarjetaReserva key={reserva.id} reserva={reserva} futura onCambio={recargar} />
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
                      <TarjetaReserva key={reserva.id} reserva={reserva} futura={false} onCambio={recargar} />
                    ))}
                  </SimpleGrid>
                </Stack>
              )}

              {reservasPaginadas.length === 0 && (
                <ListaVacia titulo="No se encontraron reservas con esa búsqueda." />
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
