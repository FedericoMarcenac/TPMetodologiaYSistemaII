import express from 'express';
import cors from 'cors';
import salud from './routes/salud.js';
import auth from './routes/auth.js';
import administracion from './routes/administracion.js';
import complejos from './routes/complejos.js';
import canchas from './routes/canchas.js';
import reservas from './routes/reservas.js';
import partidos from './routes/partidos.js';
import { manejarErrores, rutaInexistente } from './middlewares/errores.js';


const app = express();

// En produccion solo se aceptan pedidos del front publicado (CORS_ORIGIN, separados por coma); en local, de cualquier origen.
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true }));

// Todas las respuestas salen con la misma forma: { msg, code, data }, y los listados paginados suman paginacion.
// Va antes de express.json para que el 400 de un JSON mal formado tambien salga asi.
app.use((req, res, next) => {
  const enviar = res.json.bind(res);
  res.json = (cuerpo) => {
    if (res.statusCode >= 400) return enviar({ msg: cuerpo.error, code: res.statusCode });
    if (cuerpo?.totalPages !== undefined) {
      const { data, ...paginacion } = cuerpo;
      return enviar({ msg: 'Ok', code: res.statusCode, data, paginacion });
    }
    return enviar({ msg: 'Ok', code: res.statusCode, data: cuerpo });
  };
  next();
});

app.use(express.json());

app.use('/api/salud', salud);
app.use('/api/auth', auth);
app.use('/api/admin', administracion);
app.use('/api/complejos', complejos);
app.use('/api/canchas', canchas);
app.use('/api/reservas', reservas);
app.use('/api/partidos', partidos);

app.use(rutaInexistente);
app.use(manejarErrores);

export default app;
