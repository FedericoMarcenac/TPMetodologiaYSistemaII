import { Box, Container, Flex, HStack, Link, Stack, Text } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router';

export default function Footer() {
  return (
    <Box as="footer" borderTopWidth="1px" bg="bg.subtle" mt="auto" py="8" hideBelow="md">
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
              <Link asChild color="fg.muted" _hover={{ color: 'fg' }}>
                <RouterLink to="/login">Ingresar</RouterLink>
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
