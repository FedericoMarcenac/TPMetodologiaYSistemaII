// Utilidad para exportar datos en formato CSV (compatible con Excel) o disparar impresion/PDF
export function exportarCSV(nombreArchivo, columnas, filas) {
  if (!filas || filas.length === 0) return;

  const encabezados = columnas.map((c) => `"${c.titulo.replace(/"/g, '""')}"`).join(',');
  const cuerpo = filas
    .map((fila) =>
      columnas
        .map((c) => {
          const val = typeof c.campo === 'function' ? c.campo(fila) : fila[c.campo];
          const texto = val !== undefined && val !== null ? String(val) : '';
          return `"${texto.replace(/"/g, '""')}"`;
        })
        .join(','),
    )
    .join('\r\n');

  const contenido = '\uFEFF' + encabezados + '\r\n' + cuerpo;
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${nombreArchivo}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Escapa & < > " ' antes de meter un valor en el HTML del reporte: un nombre con < no tiene que romperlo.
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escaparHtml(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (caracter) => ESCAPES[caracter]);
}

export function exportarPDF(titulo, columnas, filas) {
  if (!filas || filas.length === 0) return;

  const ventana = window.open('', '_blank');
  if (!ventana) return;

  const filasHtml = filas
    .map(
      (fila) =>
        `<tr>${columnas
          .map((c) => {
            const val = typeof c.campo === 'function' ? c.campo(fila) : fila[c.campo];
            return `<td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escaparHtml(val)}</td>`;
          })
          .join('')}</tr>`,
    )
    .join('');

  ventana.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8">
      <title>${escaparHtml(titulo)}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 24px; color: #1e293b; }
        h1 { margin-bottom: 4px; font-size: 20px; color: #0f172a; }
        p { color: #64748b; font-size: 13px; margin-top: 0; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; text-align: left; }
        th { background: #f1f5f9; padding: 8px 12px; border-bottom: 2px solid #cbd5e1; font-weight: 600; color: #334155; }
        @media print {
          button { display: none; }
        }
      </style>
    </head>
    <body>
      <h1>${escaparHtml(titulo)}</h1>
      <p>Generado el ${new Date().toLocaleDateString('es-AR')} a las ${new Date().toLocaleTimeString('es-AR')}</p>
      <table>
        <thead>
          <tr>
            ${columnas.map((c) => `<th>${escaparHtml(c.titulo)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${filasHtml}
        </tbody>
      </table>
      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `);
  ventana.document.close();
}
