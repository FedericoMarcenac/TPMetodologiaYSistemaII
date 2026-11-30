import { Button, HStack, IconButton, Input, NativeSelect, Stack, Text } from '@chakra-ui/react';
import { ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Search, X } from 'lucide-react';
import { useState } from 'react';
import { exportarCSV, exportarPDF } from './exportar.js';
import { avisar } from './avisos.jsx';

export function BarraFiltrosPaginacion({
  busqueda = '',
  onCambiarBusqueda,
  placeholderBusqueda = 'Buscar...',
  limite = 10,
  onCambiarLimite,
  total = 0,
  pagina = 1,
  tituloExportacion = 'Reporte',
  columnasExportacion = [],
  datosParaExportar = [],
  // Opcional, para listados que pagina la API: devuelve todas las filas filtradas, no solo la pagina que se ve.
  cargarDatosExportar,
}) {
  const [exportando, setExportando] = useState(null);
  const inicio = total === 0 ? 0 : (pagina - 1) * limite + 1;
  const fin = Math.min(pagina * limite, total);
  const hayParaExportar = cargarDatosExportar ? total > 0 : datosParaExportar.length > 0;

  async function exportar(formato) {
    setExportando(formato);
    try {
      const filas = cargarDatosExportar ? await cargarDatosExportar() : datosParaExportar;
      if (formato === 'pdf') exportarPDF(tituloExportacion, columnasExportacion, filas);
      else exportarCSV(tituloExportacion.toLowerCase().replace(/\s+/g, '-'), columnasExportacion, filas);
    } catch (e) {
      avisar('No se pudo exportar', 'error', e.message);
    } finally {
      setExportando(null);
    }
  }

  return (
    <Stack gap="3" pb="5">
      <HStack gap="3" wrap="wrap" justify="space-between" align="center">
        {/* Input de Busqueda */}
        <HStack flex={{ base: '1', md: 'initial' }} minW={{ base: '100%', sm: '280px' }} position="relative">
          <Input
            size="sm"
            placeholder={placeholderBusqueda}
            value={busqueda}
            onChange={(e) => onCambiarBusqueda(e.target.value)}
            paddingStart="9"
            paddingEnd={busqueda ? '8' : '3'}
          />
          <Search size={16} style={{ position: 'absolute', left: '10px', color: '#888', pointerEvents: 'none' }} />
          {busqueda && (
            <IconButton
              size="2xs"
              variant="ghost"
              position="absolute"
              right="6px"
              aria-label="Limpiar búsqueda"
              onClick={() => onCambiarBusqueda('')}
            >
              <X size={14} />
            </IconButton>
          )}
        </HStack>

        <HStack gap="3" wrap="wrap">
          {/* Selector de Registros por pagina */}
          {onCambiarLimite && (
            <HStack gap="1.5">
              <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">Por pág:</Text>
              <NativeSelect.Root size="sm" width="auto">
                <NativeSelect.Field
                  aria-label="Registros por página"
                  value={limite}
                  onChange={(e) => onCambiarLimite(Number(e.target.value))}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </HStack>
          )}

          {/* Botones de Exportacion */}
          {columnasExportacion.length > 0 && hayParaExportar && (
            <HStack gap="1.5">
              <Button
                size="xs"
                variant="outline"
                loading={exportando === 'csv'}
                disabled={exportando !== null}
                onClick={() => exportar('csv')}
                title="Descargar en formato Excel (.csv)"
              >
                <FileSpreadsheet size={14} /> Excel
              </Button>
              <Button
                size="xs"
                variant="outline"
                loading={exportando === 'pdf'}
                disabled={exportando !== null}
                onClick={() => exportar('pdf')}
                title="Exportar reporte a PDF"
              >
                <FileText size={14} /> PDF
              </Button>
            </HStack>
          )}
        </HStack>
      </HStack>

      {/* Indicador de registros */}
      {total > 0 && (
        <Text fontSize="xs" color="fg.muted">
          Mostrando {inicio}-{fin} de {total} {total === 1 ? 'registro' : 'registros'} encontrados
        </Text>
      )}
    </Stack>
  );
}

export function Paginador({
  pagina = 1,
  totalPaginas = 1,
  onCambiarPagina,
}) {
  if (totalPaginas <= 1) return null;

  const paginas = [];
  for (let i = 1; i <= totalPaginas; i++) {
    paginas.push(i);
  }

  return (
    <HStack justify="center" align="center" gap="1.5" pt="6" pb="2">
      <Button
        size="sm"
        variant="outline"
        disabled={pagina <= 1}
        onClick={() => onCambiarPagina(pagina - 1)}
        aria-label="Página anterior"
      >
        <ChevronLeft size={16} /> Anterior
      </Button>

      {paginas.map((p) => (
        <Button
          key={p}
          size="sm"
          variant={p === pagina ? 'solid' : 'ghost'}
          colorPalette={p === pagina ? 'brand' : undefined}
          onClick={() => onCambiarPagina(p)}
          minW="36px"
        >
          {p}
        </Button>
      ))}

      <Button
        size="sm"
        variant="outline"
        disabled={pagina >= totalPaginas}
        onClick={() => onCambiarPagina(pagina + 1)}
        aria-label="Página siguiente"
      >
        Siguiente <ChevronRight size={16} />
      </Button>
    </HStack>
  );
}
