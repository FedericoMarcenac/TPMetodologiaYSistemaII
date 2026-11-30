import { useEffect, useState } from 'react';
import { Badge, Box, Button, Card, HStack, IconButton, NativeSelect, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { LayoutGrid, List, SearchX, Volleyball } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api.js';
import { useCarga } from '../useCarga.js';
import { Cargando, Encabezado, ErrorCarga, ListaVacia } from '../componentes/estados.jsx';
import { BarraFiltrosPaginacion, Paginador } from '../componentes/ControlListado.jsx';
import { DEPORTES } from '../partidos.js';

const ESTADOS = {
  disponible: { texto: 'Disponible', color: 'brand' },
  mantenimiento: { texto: 'En mantenimiento', color: 'pelota' },
  inactiva: { texto: 'Inactiva', color: 'gray' },
};

// Valor del selector de orden: "columna-direccion", tal como lo recibe la API en sortBy y order.
const ORDENES = {
  'id-asc': 'Orden de carga',
  'precio_por_hora-asc': 'Precio: menor a mayor',
  'precio_por_hora-desc': 'Precio: mayor a menor',
  'nombre-asc': 'Nombre (A a Z)',
  'capacidad-desc': 'Más jugadores',
};

const pesos = (monto) =>
  monto.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

const COLUMNAS_EXPORTACION = [
  { titulo: 'ID', campo: 'id' },
  { titulo: 'Nombre', campo: 'nombre' },
  { titulo: 'Deporte', campo: (c) => DEPORTES[c.deporte] ?? c.deporte },
  { titulo: 'Capacidad', campo: (c) => `${c.capacidad} jugadores` },
  { titulo: 'Precio por Hora', campo: (c) => pesos(c.precio_por_hora) },
  { titulo: 'Complejo', campo: 'complejo' },
  { titulo: 'Estado', campo: (c) => ESTADOS[c.estado]?.texto ?? c.estado },
];

function Filtros({ deporte, complejoId, complejos, orden, onCambiar, onCambiarOrden }) {
  return (
    <HStack gap="3" wrap="wrap" pb="2">
      <NativeSelect.Root size="sm" width={{ base: 'full', sm: 'auto' }}>
        <NativeSelect.Field
          aria-label="Filtrar por deporte"
          value={deporte}
          onChange={(e) => onCambiar('deporte', e.target.value)}
        >
          <option value="">Todos los deportes</option>
          {Object.entries(DEPORTES).map(([valor, nombre]) => (
            <option key={valor} value={valor}>{nombre}</option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>

      <NativeSelect.Root size="sm" width={{ base: 'full', sm: 'auto' }}>
        <NativeSelect.Field
          aria-label="Filtrar por complejo"
          value={complejoId}
          onChange={(e) => onCambiar('complejo_id', e.target.value)}
        >
          <option value="">Todos los complejos</option>
          {complejos.map((complejo) => (
            <option key={complejo.id} value={complejo.id}>{complejo.nombre}</option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>

      <NativeSelect.Root size="sm" width={{ base: 'full', sm: 'auto' }}>
        <NativeSelect.Field aria-label="Ordenar" value={orden} onChange={(e) => onCambiarOrden(e.target.value)}>
          {Object.entries(ORDENES).map(([valor, nombre]) => (
            <option key={valor} value={valor}>{nombre}</option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </HStack>
  );
}

function TarjetaCancha({ cancha }) {
  const estado = ESTADOS[cancha.estado] ?? ESTADOS.inactiva;
  const disponible = cancha.estado === 'disponible';

  return (
    <Card.Root variant="outline">
      <Card.Body gap="3">
        <HStack justify="space-between" align="start" gap="3">
          <Stack gap="1" minW="0">
            <Text color="brand.fg" fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider">
              {DEPORTES[cancha.deporte] ?? cancha.deporte}
            </Text>
            <Card.Title fontFamily="heading" fontSize="2xl" lineHeight="1.1">
              {cancha.nombre}
            </Card.Title>
          </Stack>
          <Badge colorPalette={estado.color} flexShrink="0">{estado.texto}</Badge>
        </HStack>

        <Stack gap="1">
          <Text color="fg.muted" fontSize="sm">{cancha.complejo}</Text>
          <Text fontSize="sm" color="fg.muted">{cancha.capacidad} jugadores</Text>
        </Stack>

        <Stack gap="0">
          <Text fontSize="xs" color="fg.muted">Precio por hora</Text>
          <Text fontWeight="700" fontSize="xl">{pesos(cancha.precio_por_hora)}</Text>
        </Stack>
      </Card.Body>

      <Card.Footer pt="0">
        <HStack w="full" gap="2">
          {disponible ? (
            <Button asChild colorPalette="brand" flex="1">
              <Link to={`/canchas/${cancha.id}`}>Ver turnos</Link>
            </Button>
          ) : (
            <Button flex="1" variant="outline" disabled>No disponible</Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link to={`/canchas/${cancha.id}?modo=detalle`}>Detalle</Link>
          </Button>
        </HStack>
      </Card.Footer>
    </Card.Root>
  );
}

function TablaCanchas({ canchas }) {
  return (
    <Box overflowX="auto" borderWidth="1px" borderRadius="xl">
      <Table.Root size="sm" variant="outline" interactive>
        <Table.Header>
          <Table.Row bg="bg.subtle">
            <Table.ColumnHeader w="16">ID</Table.ColumnHeader>
            <Table.ColumnHeader>Nombre</Table.ColumnHeader>
            <Table.ColumnHeader>Deporte</Table.ColumnHeader>
            <Table.ColumnHeader>Capacidad</Table.ColumnHeader>
            <Table.ColumnHeader>Precio / h</Table.ColumnHeader>
            <Table.ColumnHeader>Complejo</Table.ColumnHeader>
            <Table.ColumnHeader>Estado</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Acciones</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {canchas.map((c) => {
            const estado = ESTADOS[c.estado] ?? ESTADOS.inactiva;
            return (
              <Table.Row key={c.id}>
                <Table.Cell fontWeight="600">{c.id}</Table.Cell>
                <Table.Cell fontWeight="600">
                  <Link to={`/canchas/${c.id}?modo=detalle`} style={{ textDecoration: 'underline' }}>
                    {c.nombre}
                  </Link>
                </Table.Cell>
                <Table.Cell>{DEPORTES[c.deporte] ?? c.deporte}</Table.Cell>
                <Table.Cell>{c.capacidad} jug.</Table.Cell>
                <Table.Cell>{pesos(c.precio_por_hora)}</Table.Cell>
                <Table.Cell>{c.complejo}</Table.Cell>
                <Table.Cell>
                  <Badge colorPalette={estado.color} size="sm">{estado.texto}</Badge>
                </Table.Cell>
                <Table.Cell textAlign="end">
                  <HStack justify="end" gap="1.5">
                    <Button asChild size="xs" variant="outline">
                      <Link to={`/canchas/${c.id}?modo=detalle`}>Detalle</Link>
                    </Button>
                    {c.estado === 'disponible' && (
                      <Button asChild size="xs" colorPalette="brand">
                        <Link to={`/canchas/${c.id}`}>Turnos</Link>
                      </Button>
                    )}
                  </HStack>
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>
    </Box>
  );
}

export default function Canchas() {
  const [params, setParams] = useSearchParams();
  const deporte = DEPORTES[params.get('deporte')] ? params.get('deporte') : '';
  const complejoId = params.get('complejo_id') ?? '';
  const [busqueda, setBusqueda] = useState('');
  const [q, setQ] = useState('');
  const [limite, setLimite] = useState(10);
  const [pagina, setPagina] = useState(1);
  const [orden, setOrden] = useState('id-asc');
  const [vista, setVista] = useState('tarjetas'); // 'tarjetas' | 'tabla'

  // La busqueda va a la API cuando se deja de escribir, no con cada tecla.
  useEffect(() => {
    const espera = setTimeout(() => setQ(busqueda.trim()), 300);
    return () => clearTimeout(espera);
  }, [busqueda]);

  // El paginado, el orden y la busqueda los resuelve la API: la pantalla pide solo la pagina que muestra.
  const { datos, cargando, error, recargar } = useCarga(() => {
    const [sortBy, order] = orden.split('-');
    const consulta = new URLSearchParams({ page: pagina, limit: limite, sortBy, order });
    if (deporte) consulta.set('deporte', deporte);
    if (complejoId) consulta.set('complejo_id', complejoId);
    if (q) consulta.set('q', q);
    return api.pagina(`/canchas?${consulta}`);
  }, [deporte, complejoId, q, limite, pagina, orden]);
  const { datos: complejos } = useCarga(() => api.get('/complejos'), []);

  function cambiarFiltro(campo, valor) {
    const nuevos = new URLSearchParams(params);
    if (valor) nuevos.set(campo, valor);
    else nuevos.delete(campo);
    setParams(nuevos, { replace: true });
    setPagina(1);
  }

  const canchas = datos?.data ?? [];
  const total = datos?.paginacion.total ?? 0;
  const totalPaginas = datos?.paginacion.totalPages || 1;
  // Al cambiar de pagina se siguen viendo las canchas anteriores hasta que llegan las nuevas.
  const primeraCarga = cargando && !datos;

  return (
    <>
      <Encabezado
        titulo="Canchas"
        descripcion="Buscá una cancha por deporte o complejo y consultá sus turnos disponibles."
      />

      <Stack gap="3" pb="4">
        <HStack justify="space-between" wrap="wrap" gap="3">
          <Filtros
            deporte={deporte}
            complejoId={complejoId}
            complejos={complejos ?? []}
            orden={orden}
            onCambiar={cambiarFiltro}
            onCambiarOrden={(valor) => { setOrden(valor); setPagina(1); }}
          />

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
          placeholderBusqueda="Buscar por nombre, complejo o deporte..."
          limite={limite}
          onCambiarLimite={(l) => { setLimite(l); setPagina(1); }}
          total={total}
          pagina={pagina}
          tituloExportacion="Listado de Canchas - Turnito"
          columnasExportacion={COLUMNAS_EXPORTACION}
          datosParaExportar={canchas}
        />
      </Stack>

      {primeraCarga && <Cargando filas={3} alto="44" />}
      {error && <ErrorCarga error={error} onReintentar={recargar} />}

      {datos && !error && canchas.length === 0 && (
        <ListaVacia
          icono={SearchX}
          titulo="No encontramos canchas"
          descripcion="Probá cambiar los filtros o la búsqueda para ver otras opciones."
        />
      )}

      {datos && !error && canchas.length > 0 && (
        <>
          {vista === 'tabla' ? (
            <TablaCanchas canchas={canchas} />
          ) : (
            <SimpleGrid as="ul" listStyleType="none" columns={{ base: 1, md: 2, lg: 3 }} gap="4">
              {canchas.map((cancha) => (
                <li key={cancha.id}><TarjetaCancha cancha={cancha} /></li>
              ))}
            </SimpleGrid>
          )}

          <Paginador
            pagina={pagina}
            totalPaginas={totalPaginas}
            onCambiarPagina={setPagina}
          />
        </>
      )}

      {complejos?.length === 0 && (
        <ListaVacia
          icono={Volleyball}
          titulo="Todavía no hay complejos cargados"
          descripcion="Cuando se agreguen complejos, sus canchas van a aparecer acá."
        />
      )}
    </>
  );
}
