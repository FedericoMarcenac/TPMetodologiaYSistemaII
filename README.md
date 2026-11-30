# Turnito

**Integrantes del Proyecto:**
- Ulises Fossati
- Ignacio Alvarado
- Federico Marcenac

Plataforma web para **reservar canchas deportivas y organizar partidos entre jugadores**. Permite gestionar complejos deportivos, canchas de fútbol, básquet y pádel, y reservas por turno. Además, cualquier reserva puede publicarse como **partido abierto** para que otros usuarios se sumen y completen los equipos.

> **Estado (30/11/2026):** la API está completa (autenticación, complejos, canchas, disponibilidad, reservas, partidos y administración), tiene 101 tests automáticos y está publicada: front en https://turnito-web.vercel.app y API en https://turnito-api.vercel.app. En el front funcionan todas las pantallas: el registro y el login, el inicio, las canchas con su grilla de turnos, las reservas (reservar, ver y cancelar), los partidos (ver, publicar, sumarse y bajarse), el perfil y el panel de administración.

## Entregables de la Cátedra (Metodología y Sistemas II)

El proyecto cumple con los requerimientos solicitados para la entrega del prototipo:

| Entregable | Ubicación / Estado | Descripción |
|---|---|---|
| **Manejo de ramas** | `main`, `dev` y una rama `feature/...` por ticket | `main` es producción y `dev` desarrollo. Cada rama `feature/...` es de una sola persona y entra a `dev` por un PR que revisa otro integrante. Las ramas no se borran al mergear, así queda el trabajo de cada uno |
| **Variables de entorno** | [`api/sample.env`](api/sample.env) y [`web/sample.env`](web/sample.env) | Variables de ejemplo para levantar sin Docker: se copian a `.env`, que está ignorado en `.gitignore` |
| **Colección de Postman** | [`docs/turnito.postman_collection.json`](docs/turnito.postman_collection.json), con los entornos [`local`](docs/turnito-local.postman_environment.json) y [`dev`](docs/turnito-dev.postman_environment.json) | JSON v2.1 con carpetas por entidad/alumno. Se corre entera en orden: cada pedido guarda los tokens y los ids que usan los siguientes, las fechas se calculan solas y las bajas van al final. Se importan los tres archivos y se elige el entorno: `local` (Docker) o `dev` (API publicada) |
| **Diagrama Entidad-Relación (DER)** | [`docs/der.svg`](docs/der.svg) y [`docs/diagrama-entidad-relacion.md`](docs/diagrama-entidad-relacion.md) | Diagrama gráfico en alta resolución con las 6 tablas, PKs, FKs, restricciones GiST y triggers |
| **Tablero de tickets** | [GitHub Projects](https://github.com/users/ulisesfossati/projects/1) | Tickets de cada integrante (U: Ulises, F: Federico, N: Ignacio), con su PR |
| **Deploy** | Front: https://turnito-web.vercel.app · API: https://turnito-api.vercel.app · base Postgres en Neon | Ver [Deploy](#deploy) |
| **Usuarios de prueba** | Sección [Usuarios de ejemplo](#usuarios-de-ejemplo) | Credenciales para roles `administrador` y `jugador` |
| **Requerimientos globales** | Header, Footer, Menú, Perfil, Login, Registro, Recuperar Contraseña | Incluye pantalla de recuperación de contraseña y footer |
| **Requerimientos por alumno** | Canchas (Ulises), Reservas (Federico), Partidos (Ignacio) | Listados con búsqueda textual, paginación, selector de registros, visualización en formulario y reporte exportable a Excel (CSV) y PDF |

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React + Vite + Chakra UI v3 |
| Backend | Node.js + Express 5 + `pg` (sin ORM) |
| Base de datos | PostgreSQL 16 |
| Autenticación | JWT + bcryptjs |
| Contenedores | Docker / Docker Compose |

## Cómo levantarlo

Único requisito: **Docker Desktop** instalado. No hace falta instalar Node ni PostgreSQL.

```bash
git clone https://github.com/FedericoMarcenac/TPMetodologiaYSistemaII
cd TPMetodologiaYSistemaII
docker compose up
```

Y abrir **http://localhost:5173**.

**Sin Docker para la API y el front** (hace falta Node 22 o más; la base sigue en Docker):

```bash
docker compose up -d db
cd api && cp sample.env .env && npm ci && npm run dev    # API en el 3000, lee el .env sola
cd web && npm ci && npm run dev                          # en otra terminal: front en el 5173
```

**Si ya lo tenías clonado**, traé lo último y volvé a construir, así se instalan las librerías nuevas y la base se crea con el esquema actual:

```bash
git pull
docker compose down -v && docker compose up --build -V
```

| Servicio | Puerto | Descripción |
|---|---|---|
| `web` | 5173 | Frontend React (Vite) |
| `api` | 3000 | API REST (Express). `GET /api/salud` confirma que está conectada a la base |
| `db` | 5434 | PostgreSQL, con el esquema y los datos de ejemplo ya cargados |

### Otros comandos

```bash
docker compose up -d      # levantar en segundo plano
docker compose down       # bajar
docker compose down -v    # bajar y BORRAR la base (para recrearla desde cero)
```

> La base solo ejecuta `db/01-schema.sql` y `db/02-seed.sql` **la primera vez** que se crea. Si modificás alguno de esos archivos, hay que correr `docker compose down -v && docker compose up` para que se vuelvan a aplicar.

### Consultar la base a mano

```bash
docker compose exec db psql -U turnito -d turnito
```

### Si el puerto está ocupado

Si al levantar aparece `port is already allocated`, hay otro programa usando ese puerto. Se cambia el número de la **izquierda** en `docker-compose.yml` (por ejemplo `"5175:5173"`) y listo.

### Si la página dice "No se pudo conectar con el servidor"

El front anda pero la API no está levantada. `docker compose ps` tiene que mostrar `api` en estado `Up`; si no, `docker compose logs api` dice por qué. Casi siempre es una copia vieja: se arregla con los dos comandos de [Si ya lo tenías clonado](#cómo-levantarlo).

## Qué hay hecho

```text
TPMetodologiaYSistemaII/
├── docker-compose.yml ── Levanta la base, la API y el frontend con un comando
│
├── db/
│   ├── 01-schema.sql ── Las 6 tablas, restricciones y triggers
│   └── 02-seed.sql ── Datos de ejemplo (2 complejos, 6 canchas, 4 usuarios)
│
├── docs/
│   ├── turnito.postman_collection.json ── Colección de Postman completa por entidad/alumno
│   ├── turnito-local.postman_environment.json ── Entorno de Postman para la API en Docker
│   ├── turnito-dev.postman_environment.json ── Entorno de Postman para la API publicada
│   ├── der.svg ── Diagrama Entidad-Relación (DER) gráfico en alta resolución
│   ├── diagrama-entidad-relacion.md ── Documentación del DER y restricciones
│   ├── decisiones-diseño.md ── Análisis de diseño del Taller II (reglas en la base)
│   ├── arquitectura.md ── Capas, patrones de diseño y diagramas de la API y el front
│   ├── casos-de-test.md ── Qué prueba cada test y por qué se eligió
│   └── calidad.md ── Revisión con ESLint: qué encontró y qué se cambió
│
├── web/ ── React + Vite + Chakra
│   ├── Dockerfile
│   ├── vite.config.js ── Proxy de /api hacia la API
│   └── src/
│       ├── main.jsx
│       ├── App.jsx ── Todas las rutas de la aplicación
│       ├── api.js ── Cliente de la API (manda el token)
│       ├── sesion.jsx ── Usuario logueado: useSesion()
│       ├── useCarga.js ── Pide datos y devuelve cargando, error y datos
│       ├── tema.js ── Colores, tipografías y modo oscuro
│       ├── modoColor.js ── Cambia entre modo claro y oscuro y lo recuerda
│       ├── partidos.js ── Nombres de los deportes y formato de fechas
│       ├── componentes/ ── Layout, RutaProtegida, estados de carga, confirmaciones y formularios
│       └── paginas/ ── Una pantalla por archivo
│
└── api/ ── API REST con Express
    ├── Dockerfile
    ├── sample.env ── Variables de ejemplo: se copia a .env para levantarla sin Docker
    ├── vercel.json ── Preset de Express para publicarla en Vercel
    ├── src/
    │   ├── index.js ── Levanta el servidor
    │   ├── app.js ── Arma la cadena de middlewares y rutas
    │   ├── db.js ── Pool de conexiones a PostgreSQL (uno solo)
    │   ├── errores.js ── HttpError y traducción de errores de la base
    │   ├── validar.js ── Chequeo de datos obligatorios
    │   ├── middlewares/ ── Sesión, rol y manejo central de errores
    │   ├── routes/ ── Reciben el pedido y responden JSON
    │   ├── services/ ── Reglas de negocio
    │   └── repositories/ ── Todo el SQL
    └── test/ ── Tests automáticos (node:test + supertest)
```

### Usuarios de ejemplo

Todos con la contraseña `turnito123`:

| Email | Rol |
|---|---|
| `admin@turnito.com` | administrador |
| `jugador@turnito.com` | jugador |
| `fede@turnito.com` | jugador |
| `lucia@turnito.com` | jugador |

## API

Todas las rutas empiezan con `/api` y responden JSON con la misma forma, que se arma en un solo lugar (`src/app.js`):

```json
{ "msg": "Ok", "code": 200, "data": { "id": 1, "nombre": "Cancha 1" } }
```

Los listados que reciben `page` y `limit` suman la paginación, y los errores traen el mensaje en `msg`:

```json
{ "msg": "Ok", "code": 200, "data": [], "paginacion": { "total": 6, "page": 1, "limit": 10, "totalPages": 1 } }
{ "msg": "Ese turno ya está reservado", "code": 409 }
```

Los listados de canchas, partidos y mis reservas aceptan `page`, `limit`, `sortBy`, `order` (`asc` o `desc`) y `q` (búsqueda de texto). Sin `page` y `limit` devuelven todo. Por ejemplo: `/api/canchas?page=1&limit=10&sortBy=precio_por_hora&order=desc&q=padel`.

En local la API acepta pedidos de cualquier origen; en producción, solo del dominio que diga `CORS_ORIGIN`.

> Los patrones de diseño (Repository, Service Layer, Chain of Responsibility, Singleton, Facade, Observer y Proxy de protección), con su porqué y los diagramas, están en [`docs/arquitectura.md`](docs/arquitectura.md).

### Capas

Cada pedido recorre tres capas, y cada una tiene una sola tarea:

| Capa | Carpeta | Qué hace |
|---|---|---|
| Rutas | `src/routes/` | Leen el pedido (`req.params`, `req.body`) y responden JSON. No tienen SQL ni reglas |
| Servicios | `src/services/` | Las reglas de negocio: validar, calcular, decidir quién puede hacer qué |
| Repositorios | `src/repositories/` | Todo el SQL, siempre con parámetros `$1`, `$2` |

Así recorre las capas un pedido real, `PATCH /api/reservas/:id/cancelar`:

```js
// src/app.js
app.use('/api/reservas', reservas);

// src/routes/reservas.js
router.use(requireAuth);
router.patch('/:id/cancelar', async (req, res) => {
  res.json(await reservaService.cancelar(req.usuario, req.params.id));
});

// src/services/reservaService.js
export async function cancelar(usuario, id) {
  const reserva = await reservaRepository.buscarPorId(Number(id) || 0);
  if (!reserva) throw new HttpError(404, 'No existe esa reserva');
  if (reserva.usuario_id !== usuario.id) throw new HttpError(403, 'Esa reserva no es tuya');
  if (reserva.estado === 'cancelada') throw new HttpError(409, 'Esa reserva ya está cancelada');
  if (reserva.inicio <= new Date()) throw new HttpError(400, 'No se puede cancelar una reserva que ya empezó');
  return reservaRepository.cancelar(reserva.id);
}

// src/repositories/reservaRepository.js
export async function buscarPorId(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM reserva r WHERE r.id = $1`, [id]);
  return rows[0];
}
```

Un endpoint nuevo sigue el mismo camino: la consulta en el repositorio, la regla en el servicio, la ruta y una línea en `app.js`.

No hace falta `try/catch` en las rutas: Express 5 manda cualquier error al manejador central (`src/middlewares/errores.js`).

### Autenticación

| Método | Ruta | Acceso | Qué hace |
|---|---|---|---|
| `POST` | `/api/auth/registrar` | libre | Body `{ nombre, apellido, email, password, telefono? }`. Crea siempre un jugador y devuelve `{ token, usuario }` |
| `POST` | `/api/auth/login` | libre | Body `{ email, password }`. Devuelve `{ token, usuario }` |
| `GET` | `/api/auth/yo` | sesión | El usuario logueado |
| `POST` | `/api/auth/recuperar` | libre | Body `{ email }`. Simula el envío del mail para recuperar la contraseña: responde 200 exista o no el email, para no revelar quién tiene cuenta. 400 sin email |

El token se manda en cada pedido como `Authorization: Bearer <token>` y dura 7 días. Para proteger una ruta:

```js
import { requireAuth, requireRol } from '../middlewares/auth.js';

router.post('/', requireAuth, async (req, res) => { /* req.usuario = { id, rol, complejo_id } */ });
router.put('/:id', requireAuth, requireRol('administrador'), async (req, res) => { /* ... */ });
```

Cada middleware puede cortar el pedido (401 sin sesión, 403 sin el rol) antes de que llegue a la ruta.

### Administración

Todas piden sesión de **administrador**. El complejo sale del token, nunca del pedido: cada administrador ve y edita solo el suyo.

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/api/admin/complejo` | Datos del complejo propio |
| `GET` | `/api/admin/canchas` | Canchas del complejo |
| `POST` | `/api/admin/canchas` | Body `{ nombre, deporte, capacidad, precio_por_hora, estado? }`. `estado` arranca en `disponible` |
| `PUT` | `/api/admin/canchas/:id` | Mismo body. 403 si la cancha es de otro complejo |
| `DELETE` | `/api/admin/canchas/:id` | Baja lógica: la cancha queda `inactiva` y deja de aparecer en el listado público. Sus reservas y partidos se conservan |
| `GET` | `/api/admin/reservas?fecha=AAAA-MM-DD` | Reservas del día (hoy si no se manda fecha), con quién reservó y si tienen partido |

### Complejos, canchas y disponibilidad

Todas libres, sin sesión.

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/api/complejos` | Complejos con su horario de apertura y cierre |
| `GET` | `/api/canchas?deporte=&complejo_id=` | Canchas con el nombre del complejo, sin las inactivas. Los filtros son opcionales; uno inválido da 400. `q` busca en el nombre, el complejo y el deporte |
| `GET` | `/api/canchas/:id` | Una cancha con el horario de su complejo |
| `GET` | `/api/canchas/:id/disponibilidad?fecha=AAAA-MM-DD` | Turnos de una hora del día, desde la apertura hasta el cierre: `[{ hora: "19:00", estado: "libre" }]`. El estado es `libre`, `ocupado` o `pasado`; una cancha en mantenimiento no ofrece turnos libres |

### Reservas

Todas piden sesión.

| Método | Ruta | Qué hace |
|---|---|---|
| `POST` | `/api/reservas` | Body `{ cancha_id, fecha, hora }`, con la hora en punto. El fin (una hora después) y el precio los pone la API. 409 si el turno ya está ocupado o la cancha no está disponible; 400 si el turno ya pasó o está fuera del horario del complejo |
| `GET` | `/api/reservas/mias` | Mis reservas, con la cancha, el complejo y el `partido_id` si tienen partido |
| `GET` | `/api/reservas/:id` | Una reserva propia con su cancha y complejo. 403 si es de otro |
| `PATCH` | `/api/reservas/:id` | Body `{ fecha, hora }`. Cambia el turno de una reserva propia, futura y sin partido. 409 si el turno nuevo está ocupado |
| `PATCH` | `/api/reservas/:id/cancelar` | Cancela una reserva propia que todavía no empezó. Si tenía partido, el trigger de la base lo cancela también |

Que dos reservas no se superpongan lo garantiza la base con la restricción `EXCLUDE`, no un `SELECT` previo: ver [Reservas sin superposición](#reservas-sin-superposición).

### Partidos

| Método | Ruta | Acceso | Qué hace |
|---|---|---|---|
| `GET` | `/api/partidos?deporte=&cancha_id=&complejo_id=` | libre | Partidos abiertos, con lugar y que todavía no empezaron, ordenados por horario. Los filtros son opcionales |
| `GET` | `/api/partidos/:id` | libre | Un partido con sus `participantes` (nombre y apellido) |
| `POST` | `/api/partidos` | sesión | Body `{ reserva_id, jugadores_necesarios }`. Publica una reserva propia, confirmada y futura. Los jugadores van de 2 a la capacidad de la cancha. El creador queda anotado solo |
| `PATCH` | `/api/partidos/:id` | sesión | Body `{ jugadores_necesarios }`. Solo el creador, con el partido abierto y sin empezar. Va de los ya anotados a la capacidad de la cancha; 409 si alguien se sumó mientras tanto y el cupo quedaba corto |
| `DELETE` | `/api/partidos/:id` | sesión | Baja lógica: el creador cancela el partido (`estado = 'cancelado'`) y la reserva sigue confirmada. 400 si ya estaba cancelado o ya empezó |
| `POST` | `/api/partidos/:id/participantes` | sesión | Sumarse. 409 si ya estás anotado o si no queda lugar |
| `DELETE` | `/api/partidos/:id/participantes` | sesión | Bajarse. El creador no puede (403): tiene que cancelar la reserva |

Cada partido trae `completo`, calculado como `jugadores_actuales >= jugadores_necesarios`. Los que publican, se suman o se bajan devuelven el partido actualizado, con los participantes.

El cupo no se controla en el código: el trigger de la base bloquea la fila del partido antes de anotar a alguien, así que si dos personas piden el último lugar a la vez, entra una sola.

### Errores

El manejador central traduce los errores de la base que son reglas de negocio:

| Código de PostgreSQL | Cuándo pasa | Respuesta |
|---|---|---|
| `23P01` | Dos reservas de la misma cancha se superponen | 409 |
| `23505` | Email repetido, reserva que ya tiene partido, alguien que se suma dos veces | 409 |
| `23514` sin restricción | El trigger de cupo: el partido ya no tiene lugar | 409 |
| `23514` con restricción | Un `CHECK` de una tabla (por ejemplo, capacidad 0) | 400 |
| `23503` | Referencia a algo que no existe | 400 |
| `40P01` | Dos pedidos al mismo turno a la vez se traban entre sí y la base corta uno | 409 |

Para cortar un pedido desde un servicio: `throw new HttpError(404, 'mensaje')`. Cualquier otro error devuelve 500.

`db.js` ya convierte los `NUMERIC` (precios) a número y deja las fechas `DATE` como texto `YYYY-MM-DD`.

### Tests

```bash
docker compose exec api npm test
```

Corren contra la base de Docker. Las pruebas que escriben en la base lo hacen dentro de una transacción que se deshace al final, o crean sus propios datos y los borran al terminar, así que no ensucian los datos de ejemplo.

Las reservas del seed se ubican en días relativos al día en que se creó la base. Si la base tiene más de un día, algunos tests fallan por las fechas: recreala con `docker compose down -v` y `docker compose up -d` antes de correrlos. Qué prueba cada test y por qué está en [`docs/casos-de-test.md`](docs/casos-de-test.md).

### Lint

```bash
docker compose exec api npm run lint
docker compose exec web npm run lint
```

ESLint con las reglas recomendadas (y las de hooks de React en el front). Qué encontró la primera pasada y qué se cambió: [`docs/calidad.md`](docs/calidad.md).

## Frontend

Las pantallas viven en `web/src/paginas/`, una por archivo, y están todas conectadas en `App.jsx`.

| Ruta | Archivo | Acceso |
|---|---|---|
| `/` | `Inicio.jsx` | libre |
| `/login`, `/registro` | `Login.jsx`, `Registro.jsx` | libre |
| `/canchas`, `/canchas/:id` | `Canchas.jsx`, `Cancha.jsx` | libre |
| `/partidos`, `/partidos/:id` | `Partidos.jsx`, `Partido.jsx` | libre |
| `/mis-reservas`, `/partidos/nuevo`, `/perfil` | `MisReservas.jsx`, `PublicarPartido.jsx`, `Perfil.jsx` | sesión |
| `/admin` | `Administracion.jsx` | administrador |

Sin sesión, las rutas protegidas mandan al login; un jugador que entra a `/admin` vuelve al inicio.

### Diseño

- **Colores:** verde de cancha (`colorPalette="brand"`, el de todos los componentes por defecto) para las acciones, y naranja de pelota (`colorPalette="pelota"`) para lo que pide atención, como los lugares que faltan en un partido. El fondo queda neutro. Están definidos en `web/src/tema.js`.
- **Tipografía:** Barlow Condensed para títulos y Barlow para el resto.
- **Modo oscuro:** sigue al sistema y se puede cambiar con el botón de la luna (el sol, en modo oscuro); queda guardado.
- **Celular primero:** en pantallas chicas la navegación es una barra de pestañas abajo.

Componentes que usa cada pantalla, con ejemplos en vivo en **http://localhost:5173/componentes**:

| Componente | Archivo | Para qué |
|---|---|---|
| `Encabezado` | `componentes/estados.jsx` | Título de la pantalla, con descripción y un botón opcional |
| `Cargando` | `componentes/estados.jsx` | Mientras llegan los datos |
| `ErrorCarga` | `componentes/estados.jsx` | Si falló la carga, con botón para reintentar |
| `ListaVacia` | `componentes/estados.jsx` | Cuando no hay resultados: explica qué hacer |
| `ConfirmarAccion` | `componentes/ConfirmarAccion.jsx` | Antes de cancelar o borrar algo; muestra el error de la API si falla |
| `avisar()` | `componentes/avisos.jsx` | Aviso corto después de una acción ("Reserva confirmada") |
| `useCarga()` | `useCarga.js` | Pide los datos y devuelve `{ datos, cargando, error, recargar }` |

Una pantalla típica, simplificada:

```jsx
export default function MisReservas() {
  const { datos, cargando, error, recargar } = useCarga(() => api.get('/reservas/mias'), []);
  return (
    <>
      <Encabezado titulo="Mis reservas" />
      {cargando && <Cargando />}
      {error && <ErrorCarga error={error} onReintentar={recargar} />}
      {datos?.length === 0 && <ListaVacia titulo="Todavía no reservaste" />}
      {datos?.map((r) => /* ... */)}
    </>
  );
}
```

Los íconos son de [Lucide](https://lucide.dev/icons): `import { CalendarX } from 'lucide-react'`.

### Llamar a la API

```jsx
import { api, ErrorApi } from '../api.js';
import { useSesion } from '../sesion.jsx';

const canchas = await api.get('/canchas?deporte=futbol');              // devuelve solo data
const { data, paginacion } = await api.pagina('/canchas?page=2&limit=5'); // listados paginados
await api.post('/reservas', { cancha_id: 1, fecha: '2026-11-25', hora: '19:00' });

try {
  await api.post(`/partidos/${id}/participantes`);
} catch (e) {
  if (e instanceof ErrorApi && e.status === 409) {
    // e.message trae el texto de la API, por ejemplo "El partido ya no tiene lugar"
  }
}

const { usuario, entrar, salir } = useSesion();   // usuario es null si no hay sesión
```

`api.js` agrega el token solo y, si la API responde 401 porque la sesión venció, la cierra. Las rutas van sin `/api` adelante: en local Vite reenvía `/api` a la API. Si la API responde con error, `e.message` trae su `msg`.

> Si alguien agrega una librería al front o a la API, los demás tienen que levantar con `docker compose up --build -V`. El `-V` reinstala `node_modules` dentro del contenedor; sin él queda la versión vieja y aparece `Failed to resolve import`.

## Deploy

- **Front:** https://turnito-web.vercel.app, en Vercel (proyecto `turnito-web`, carpeta `web`, preset Vite) con `VITE_API_URL=https://turnito-api.vercel.app`. `web/vercel.json` manda todas las rutas a `index.html`, así recargar `/partidos/3` no da 404.
- **API:** https://turnito-api.vercel.app, en Vercel (proyecto `turnito-api`, carpeta `api`). `src/index.js` exporta la app y Vercel la corre como función de Express.
- **Base:** Postgres en Neon (São Paulo), conectada al proyecto de Vercel, que le pone `DATABASE_URL`. Tiene cargados `db/01-schema.sql` y `db/02-seed.sql`, y la zona horaria de Buenos Aires.
- **Variables en Vercel:** en la API, `DATABASE_URL`, `JWT_SECRET` y `CORS_ORIGIN=https://turnito-web.vercel.app` (pedidos de otro origen no reciben permiso de CORS); en el front, `VITE_API_URL`.
- **Publicar:** `cd api && vercel deploy --prod` y `cd web && vercel deploy --prod`.
- **Recrear la base antes de una demo** (el seed ubica las reservas y los partidos en días relativos al día en que se carga):

```bash
# Las claves se bajan fuera del repo para no commitearlas por error.
(cd api && vercel env pull /tmp/turnito-produccion.env --environment=production)
source /tmp/turnito-produccion.env
psql "$DATABASE_URL_UNPOOLED" -c 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
psql "$DATABASE_URL_UNPOOLED" -f db/01-schema.sql -f db/02-seed.sql
rm /tmp/turnito-produccion.env
```

## Base de datos

Implementa las 6 entidades del documento del proyecto: `complejo_deportivo`, `usuario`, `cancha`, `reserva`, `partido` y `participante_partido`.

### Decisiones de diseño

> El análisis completo (diagnóstico, alternativas, decisión y trade-offs) está en [`docs/decisiones-diseño.md`](docs/decisiones-diseño.md).

- **La contraseña se guarda hasheada** con bcrypt, nunca en texto plano. Por eso la columna se llama `password_hash`.
- **`reserva` guarda un rango `inicio`–`fin` de tipo `TIMESTAMPTZ`** en lugar de tres columnas sueltas. Los atributos `fecha`, `hora_inicio` y `hora_fin` del documento existen igual, pero como **columnas generadas**: se calculan solas y no pueden quedar desincronizadas.
- **`precio_total` queda congelado en la reserva.** Si el complejo cambia la tarifa, las reservas ya hechas conservan el precio que se cobró.
- **`usuario.complejo_id`** se agregó al modelo original para saber de qué complejo es administrador un usuario. Sin eso, cualquier admin podría editar las canchas de cualquier complejo.
- **Cinco triggers** cuidan los datos derivados y las reglas de los partidos: uno completa `deporte`, `fecha` y `hora` del partido desde su reserva; otro anota al creador como primer participante; el tercero recalcula `jugadores_actuales` cada vez que alguien se suma o se baja (que el partido está lleno no se guarda: se calcula comparando `jugadores_actuales` con `jugadores_necesarios`); el cuarto cancela el partido cuando se cancela su reserva; y el quinto bloquea el partido antes de anotar a alguien, para que no se pase del cupo.

### Reservas sin superposición

Evitar que dos personas reserven la misma cancha en el mismo horario **no se puede resolver consultando antes de insertar**: entre la consulta que verifica que el turno está libre y el `INSERT` que lo ocupa, otro pedido puede meterse. El resultado serían dos reservas confirmadas sobre el mismo turno.

La solución está en el esquema, con una restricción de exclusión de PostgreSQL:

```sql
CONSTRAINT reserva_sin_solape EXCLUDE USING gist (
  cancha_id                    WITH =,
  tstzrange(inicio, fin, '[)') WITH &&
) WHERE (estado <> 'cancelada')
```

No pueden coexistir dos filas con **la misma cancha** y cuyos **rangos horarios se superpongan**, salvo que la reserva esté cancelada. La base rechaza el insert con el código `23P01`, sin importar cuántos pedidos lleguen a la vez.

Comportamiento verificado:

| Caso | Resultado |
|---|---|
| Mismo turno exacto | Rechazado |
| Solape parcial (19:30–20:30 sobre 19:00–20:00) | Rechazado |
| Turno pegado (21:00–22:00 después de 20:00–21:00) | Aceptado |
| Mismo horario en otra cancha | Aceptado |
| Turno liberado tras cancelar | Aceptado |

## Próximos pasos

- [x] **API**: proyecto Express con conexión a la base y manejo de errores
- [x] **Autenticación**: registro, login con JWT y middleware de sesión, con sus pantallas
- [x] **Partidos**: API y pantallas para ver, publicar, sumarse y bajarse
- [x] **Panel de administración**: API y pantalla con la agenda del día y las canchas
- [x] **Inicio y perfil**
- [x] **Calidad**: ESLint en la API y el front ([`docs/calidad.md`](docs/calidad.md)) y casos de test justificados ([`docs/casos-de-test.md`](docs/casos-de-test.md))
- [x] **Tests de partidos** (N8)
- [x] **Documento**: sección 7 (Partidos) de [`docs/arquitectura.md`](docs/arquitectura.md) (N9)
- [x] **Reservas**: API y pantallas de canchas, grilla de turnos y mis reservas (F5, F6, F7)
- [x] **Tests de reservas** (F8)
- [x] **Documento**: sección 6 (Reservas) de [`docs/arquitectura.md`](docs/arquitectura.md) (F9)
- [x] **Prototipo**: respuesta unificada, CORS, listados paginados en la API, baja lógica de canchas y deploy de la API (U13 a U17)

## Notas

- Las credenciales de PostgreSQL (`turnito` / `turnito`) son valores de desarrollo.
- Todos los turnos duran **una hora y empiezan en hora en punto**. Esa decisión permite generar la grilla de horarios a partir del horario de apertura y cierre del complejo, sin necesidad de una tabla de disponibilidad.
- Los horarios se manejan en la zona `America/Argentina/Buenos_Aires`, configurada en los contenedores de PostgreSQL y de la API y en la base de producción.
- Proyecto desarrollado en el marco de la materia Metodología de Sistemas 2.
