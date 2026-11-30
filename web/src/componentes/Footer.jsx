import { Box, Container, Flex, HStack, Link, Stack, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router';
import { useSesion } from '../sesion.jsx';

export default function Footer() {
  const { usuario } = useSesion();

  // En el celular queda arriba de la barra de pestañas fija (4.5rem), que si no taparia el pie.
  return (
    <Box
      as="footer"
      borderTopWidth="1px"
      bg="bg.subtle"
      mt="auto"
      pt="8"
      pb={{ base: 'calc(6.5rem + env(safe-area-inset-bottom))', md: '8' }}
    >
      <Container maxW="6xl">
        <Flex direction={{ base: 'column', md: 'row' }} justify="space-between" align={{ base: 'start', md: 'center' }} gap="6">
          <Stack gap="1.5">
            <HStack gap="1.5" align="baseline">
              <Text fontFamily="heading" fontWeight="700" fontSize="xl" lineHeight="1" color="brand.fg" letterSpacing="-0.01em">
                Turnito
              </Text>
              <Box boxSize="2" borderRadius="full" bg="pelota.solid" aria-hidden="true" />
            </HStack>
            <Text fontSize="sm" color="fg.muted">
              Plataforma de reserva de canchas y organización de partidos deportivos.
            </Text>
            <Text fontSize="xs" color="fg.subtle">
              Metodología y Sistemas II · TUP · Cursada 2026
            </Text>
          </Stack>

          <Stack gap="2" align={{ base: 'start', md: 'end' }}>
            <HStack gap="4" fontSize="sm">
              <Link asChild color="fg.muted" _hover={{ color: 'fg' }}>
                <RouterLink to="/canchas">Canchas</RouterLink>
              </Link>
              <Link asChild color="fg.muted" _hover={{ color: 'fg' }}>
                <RouterLink to="/partidos">Partidos</RouterLink>
              </Link>
              {/* Con la sesión abierta no se ofrece "Ingresar": se manda a las reservas. */}
              <Link asChild color="fg.muted" _hover={{ color: 'fg' }}>
                {usuario ? <RouterLink to="/mis-reservas">Mis reservas</RouterLink> : <RouterLink to="/login">Ingresar</RouterLink>}
              </Link>
            </HStack>
            <Text fontSize="xs" color="fg.subtle">
              Desarrollado por Ulises Fossati, Ignacio Alvarado y Federico Marcenac.
            </Text>
          </Stack>
        </Flex>
      </Container>
    </Box>
  );
}
