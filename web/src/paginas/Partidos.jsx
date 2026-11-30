import { useEffect, useState } from 'react';
import { Badge, Box, Button, Card, HStack, IconButton, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { CalendarDays, Clock, LayoutGrid, List, MapPin, Plus, Users } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api.js';
import { useCarga } from '../useCarga.js';
import { useSesion } from '../sesion.jsx';
import { Cargando, Encabezado, ErrorCarga, ListaVacia } from '../componentes/estados.jsx';
import { BarraFiltrosPaginacion, Paginador } from '../componentes/ControlListado.jsx';
import { DEPORTES, fechaCorta, lugaresLibres, textoFaltan } from '../partidos.js';

const COLUMNAS_EXPORTACION = [
  { titulo: 'ID', campo: 'id' },
  { titulo: 'Deporte', campo: (p) => DEPORTES[p.deporte] ?? p.deporte },
  { titulo: 'Cancha', campo: 'cancha' },
  { titulo: 'Complejo', campo: 'complejo' },
  { titulo: 'Fecha', campo: (p) => fechaCorta(p.fecha) },
  { titulo: 'Hora', campo: (p) => `${p.hora} h` },
  { titulo: 'Jugadores Actuales', campo: 'jugadores_actuales' },
  { titulo: 'Cupo Total', campo: 'jugadores_necesarios' },
  { titulo: 'Lugares Libres', campo: (p) => lugaresLibres(p) },
  { titulo: 'Estado', campo: 'estado' },
];

function FiltroDeporte({ elegido, onElegir }) {
  const opciones = [['', 'Todos'], ...Object.entries(DEPORTES)];
  return (
    <HStack gap="2" wrap="wrap" role="group" aria-label="Filtrar por deporte" pb="2">
      {opciones.map(([valor, texto]) => (
        <Button
          key={valor || 'todos'}
          size="sm"
          borderRadius="full"
          variant={elegido === valor ? 'solid' : 'outline'}
          aria-pressed={elegido === valor}
          onClick={() => onElegir(valor)}
        >
          {texto}
        </Button>
      ))}
    </HStack>
  );
}

function Dato({ icono: Icono, children }) {
  return (
    <HStack gap="1.5" color="fg.muted" fontSize="sm" minW="0">
      <Icono size={16} aria-hidden="true" />
      <Text truncate>{children}</Text>
    </HStack>
  );
}

export function TarjetaPartido({ partido }) {
  const libres = lugaresLibres(partido);
  return (
    <Card.Root
      asChild
      variant="outline"
      transition="border-color 150ms, box-shadow 150ms"
      _hover={{ borderColor: 'brand.border', boxShadow: 'sm' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'brand.focusRing', outlineOffset: '2px' }}
    >
      <Link to={`/partidos/${partido.id}`}>
        <Card.Body gap="3">
          <HStack justify="space-between" align="start" gap="3">
            <Stack gap="0.5" minW="0">
              <Text fontSize="xs" fontWeight="700" textTransform="uppercase" letterSpacing="wider" color="brand.fg">
                {DEPORTES[partido.deporte] ?? partido.deporte}
              </Text>
              <Card.Title fontFamily="heading" fontSize="2xl" lineHeight="1.1" truncate>
                {partido.cancha}
              </Card.Title>
            </Stack>
            <Badge colorPalette="pelota" size="lg" flexShrink="0">{textoFaltan(libres)}</Badge>
          </HStack>
          <Stack gap="1.5">
            <Dato icono={MapPin}>{partido.complejo}</Dato>
            <HStack gap="4">
              <Dato icono={CalendarDays}>{fechaCorta(partido.fecha)}</Dato>
              <Dato icono={Clock}>{partido.hora} h</Dato>
            </HStack>
            <Dato icono={Users}>{partido.jugadores_actuales} de {partido.jugadores_necesarios} anotados</Dato>
          </Stack>
        </Card.Body>
      </Link>
    </Card.Root>
  );
}

function TablaPartidos({ partidos }) {
  return (
    <Box overflowX="auto" borderWidth="1px" borderRadius="xl">
      <Table.Root size="sm" variant="outline" interactive>
        <Table.Header>
          <Table.Row bg="bg.subtle">
            <Table.ColumnHeader w="16">ID</Table.ColumnHeader>
            <Table.ColumnHeader>Deporte</Table.ColumnHeader>
            <Table.ColumnHeader>Cancha</Table.ColumnHeader>
            <Table.ColumnHeader>Complejo</Table.ColumnHeader>
            <Table.ColumnHeader>Fecha</Table.ColumnHeader>
            <Table.ColumnHeader>Hora</Table.ColumnHeader>
            <Table.ColumnHeader>Anotados</Table.ColumnHeader>
            <Table.ColumnHeader>Cupo</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Acción</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {partidos.map((p) => {
            const libres = lugaresLibres(p);
            return (
              <Table.Row key={p.id}>
                <Table.Cell fontWeight="600">{p.id}</Table.Cell>
                <Table.Cell>{DEPORTES[p.deporte] ?? p.deporte}</Table.Cell>
                <Table.Cell fontWeight="600">
                  <Link to={`/partidos/${p.id}`} style={{ textDecoration: 'underline' }}>
                    {p.cancha}
                  </Link>
                </Table.Cell>
                <Table.Cell>{p.complejo}</Table.Cell>
                <Table.Cell>{fechaCorta(p.fecha)}</Table.Cell>
                <Table.Cell>{p.hora} h</Table.Cell>
                <Table.Cell>{p.jugadores_actuales} / {p.jugadores_necesarios}</Table.Cell>
                <Table.Cell>
                  <Badge colorPalette="pelota" size="sm">{textoFaltan(libres)}</Badge>
                </Table.Cell>
                <Table.Cell textAlign="end">
                  <Button asChild size="xs" colorPalette="brand">
                    <Link to={`/partidos/${p.id}`}>Ver detalle</Link>
                  </Button>
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>
    </Box>
  );
}

export default function Partidos() {
  const { usuario } = useSesion();
  const [params, setParams] = useSearchParams();
  const deporte = DEPORTES[params.get('deporte')] ? params.get('deporte') : '';

  const [busqueda, setBusqueda] = useState('');
  const [q, setQ] = useState('');
  const [limite, setLimite] = useState(10);
  const [pagina, setPagina] = useState(1);
  const [vista, setVista] = useState('tarjetas'); // 'tarjetas' | 'tabla'

  // La busqueda va a la API cuando se deja de escribir 300 ms, no con cada tecla.
  useEffect(() => {
    const espera = setTimeout(() => setQ(busqueda.trim()), 300);
    return () => clearTimeout(espera);
  }, [busqueda]);

  // Los mismos filtros sirven para la pagina que se ve y para exportar todo lo encontrado.
  function filtros() {
    const consulta = new URLSearchParams();
    if (deporte) consulta.set('deporte', deporte);
    if (q) consulta.set('q', q);
    return consulta;
  }

  // El paginado y la busqueda los resuelve la API: la pantalla pide solo la pagina que muestra.
  const { datos, cargando, error, recargar } = useCarga(() => {
    const consulta = filtros();
    consulta.set('page', pagina);
    consulta.set('limit', limite);
    return api.pagina(`/partidos?${consulta}`);
  }, [deporte, q, limite, pagina]);

  function elegirDeporte(valor) {
    setParams(valor ? { deporte: valor } : {}, { replace: true });
    setPagina(1);
  }

  const partidos = datos?.data ?? [];
  const total = datos?.paginacion.total ?? 0;
  const totalPaginas = datos?.paginacion.totalPages || 1;
  // Al cambiar de pagina se siguen viendo los partidos anteriores hasta que llegan los nuevos.
  const primeraCarga = cargando && !datos;

  return (
    <>
      <Encabezado titulo="Partidos abiertos" descripcion="Partidos que todavía buscan jugadores. Entrá a uno para sumarte.">
        {usuario && (
          <Button asChild colorPalette="pelota">
            <Link to="/partidos/nuevo"><Plus /> Publicar partido</Link>
          </Button>
        )}
      </Encabezado>

      <Stack gap="3" pb="4">
        <HStack justify="space-between" wrap="wrap" gap="3">
          <FiltroDeporte elegido={deporte} onElegir={elegirDeporte} />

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
          tituloExportacion="Listado de Partidos Abiertos - Turnito"
          columnasExportacion={COLUMNAS_EXPORTACION}
          cargarDatosExportar={() => api.get(`/partidos?${filtros()}`)}
        />
      </Stack>

      {primeraCarga && <Cargando filas={3} alto="40" />}
      {error && <ErrorCarga error={error} onReintentar={recargar} />}

      {datos && !error && partidos.length === 0 && (
        <ListaVacia
          icono={Users}
          titulo={
            q ? `No hay partidos con lugar que coincidan con "${q}"`
              : deporte ? `No hay partidos de ${DEPORTES[deporte].toLowerCase()} con lugar`
                : 'No hay partidos con lugar'
          }
          descripcion="Reservá una cancha y publicá tu propio partido para que otros se sumen."
        >
          <Button asChild variant="outline"><Link to="/canchas">Buscar cancha</Link></Button>
        </ListaVacia>
      )}

      {datos && !error && partidos.length > 0 && (
        <>
          {vista === 'tabla' ? (
            <TablaPartidos partidos={partidos} />
          ) : (
            <SimpleGrid as="ul" listStyleType="none" columns={{ base: 1, md: 2, lg: 3 }} gap="4">
              {partidos.map((partido) => (
                <li key={partido.id}><TarjetaPartido partido={partido} /></li>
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
    </>
  );
}
