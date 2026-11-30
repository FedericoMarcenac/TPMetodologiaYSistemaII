export class ErrorApi extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

// En el front publicado, VITE_API_URL apunta a la API (por ejemplo https://turnito-api.vercel.app).
// En local queda vacia y los pedidos van a /api del mismo origen, que Vite reenvia a la API.
const BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api`;

async function pedir(metodo, ruta, datos) {
  const token = localStorage.getItem('token');
  let respuesta;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: {
        ...(datos !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: datos === undefined ? undefined : JSON.stringify(datos),
    });
  } catch {
    throw new ErrorApi(0, 'No se pudo conectar con el servidor');
  }

  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    // Token vencido o invalido: se borra la sesion y se avisa a SesionProvider.
    if (respuesta.status === 401 && token) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.dispatchEvent(new Event('sesion-vencida'));
    }
    throw new ErrorApi(respuesta.status, cuerpo?.msg ?? 'Algo salió mal. Probá de nuevo');
  }
  return cuerpo;
}

// La API responde { msg, code, data }: las pantallas reciben solo data.
const soloDatos = async (pedido) => (await pedido).data;

export const api = {
  get: (ruta) => soloDatos(pedir('GET', ruta)),
  post: (ruta, cuerpo = {}) => soloDatos(pedir('POST', ruta, cuerpo)),
  put: (ruta, cuerpo = {}) => soloDatos(pedir('PUT', ruta, cuerpo)),
  patch: (ruta, cuerpo = {}) => soloDatos(pedir('PATCH', ruta, cuerpo)),
  delete: (ruta) => soloDatos(pedir('DELETE', ruta)),
  // Listados con ?page y ?limit: devuelve { data, paginacion }.
  pagina: (ruta) => pedir('GET', ruta),
};
