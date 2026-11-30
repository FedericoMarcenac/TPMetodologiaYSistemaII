import { useState } from 'react';
import { Alert, Button, Field, Input, Link, Stack, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router';
import { api } from '../api.js';
import PantallaAcceso from '../componentes/PantallaAcceso.jsx';

export default function RecuperarContrasena() {
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState(null);

  async function enviar(e) {
    e.preventDefault();
    if (!email) return;
    setEnviando(true);
    setError(null);
    try {
      // La API simula el envio (prototipo) y responde lo mismo exista o no el email.
      await api.post('/auth/recuperar', { email: email.trim() });
      setEnviado(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PantallaAcceso
      titulo="Recuperar contraseña"
      bajada="Ingresá tu email y te enviaremos las instrucciones para restablecer tu acceso."
      pie={
        <Text>
          ¿Te acordaste de la contraseña?{' '}
          <Link asChild color="brand.fg" fontWeight="600">
            <RouterLink to="/login">Iniciá sesión</RouterLink>
          </Link>
        </Text>
      }
    >
      {enviado ? (
        <Stack gap="4">
          <Alert.Root status="success" borderRadius="lg">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>¡Correo enviado!</Alert.Title>
              <Alert.Description>
                Si existe una cuenta registrada con <strong>{email}</strong>, recibirás un enlace para crear una nueva contraseña en los próximos minutos.
              </Alert.Description>
            </Alert.Content>
          </Alert.Root>
          <Button asChild size="lg" variant="outline" mt="2">
            <RouterLink to="/login">Volver al login</RouterLink>
          </Button>
        </Stack>
      ) : (
        <form onSubmit={enviar} noValidate>
          <Stack gap="4">
            {error && (
              <Alert.Root status="error" borderRadius="lg" role="alert">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Description>{error}</Alert.Description>
                </Alert.Content>
              </Alert.Root>
            )}
            <Field.Root required>
              <Field.Label>Email registrado</Field.Label>
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                size="lg"
                placeholder="ejemplo@turnito.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field.Root>

            <Button
              type="submit"
              size="lg"
              loading={enviando}
              loadingText="Enviando instrucciones"
              disabled={!email}
            >
              Enviar instrucciones
            </Button>
          </Stack>
        </form>
      )}
    </PantallaAcceso>
  );
}
