import app from './app.js';

const PORT = process.env.PORT ?? 3000;

app.listen(PORT, () => {
  console.log(`API escuchando en el puerto ${PORT}`);
});

// Vercel corre la API como funcion: toma la app exportada en vez de escuchar un puerto.
export default app;
