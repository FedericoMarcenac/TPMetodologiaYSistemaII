# Diagrama de Entidad-Relación (DER)

Este documento describe el modelo de datos de **Turnito**, implementado en PostgreSQL 16 ([`db/01-schema.sql`](../db/01-schema.sql)).

> 🖼️ **Archivo gráfico entregable:** Podés ver el diagrama vectorial de alta resolución en [`docs/der.svg`](der.svg).

## 1. Diagrama Entidad-Relación

```mermaid
erDiagram
    complejo_deportivo ||--o{ cancha : "posee (1:N)"
    complejo_deportivo ||--o{ usuario : "administra (1:N, opcional)"
    usuario ||--o{ reserva : "realiza (1:N)"
    cancha ||--o{ reserva : "es reservada (1:N)"
    reserva ||--o| partido : "se publica como (1:1)"
    usuario ||--o{ partido : "organiza (1:N)"
    partido ||--o{ participante_partido : "tiene (1:N)"
    usuario ||--o{ participante_partido : "se suma a (1:N)"

    complejo_deportivo {
        SERIAL id PK
        TEXT nombre
        TEXT direccion
        TEXT telefono
        TIME horario_apertura
        TIME horario_cierre
    }

    usuario {
        SERIAL id PK
        TEXT nombre
        TEXT apellido
        TEXT email UK
        TEXT password_hash
        TEXT rol
        INT complejo_id FK
        TIMESTAMPTZ fecha_registro
    }

    cancha {
        SERIAL id PK
        TEXT nombre
        TEXT deporte
        INT capacidad
        NUMERIC precio_por_hora
        TEXT estado
        INT complejo_id FK
    }

    reserva {
        SERIAL id PK
        TIMESTAMPTZ inicio
        TIMESTAMPTZ fin
        DATE fecha "GENERATED"
        TIME hora_inicio "GENERATED"
        TIME hora_fin "GENERATED"
        NUMERIC precio_total
        TEXT estado
        TIMESTAMPTZ creada_en
        INT usuario_id FK
        INT cancha_id FK
    }

    partido {
        SERIAL id PK
        INT reserva_id FK, UK
        TEXT deporte "TRIGGER"
        DATE fecha "TRIGGER"
        TIME hora "TRIGGER"
        INT jugadores_necesarios
        INT jugadores_actuales "TRIGGER"
        TEXT estado
        TIMESTAMPTZ creado_en
        INT creador_id FK
    }

    participante_partido {
        SERIAL id PK
        INT partido_id FK
        INT usuario_id FK
        TIMESTAMPTZ fecha_union
    }
```

## 2. Reglas de Integridad y Restricciones Principales

1. **Restricción de No Solapamiento (`EXCLUDE USING gist`)**:
   En la tabla `reserva`, no pueden coexistir dos reservas en la misma `cancha_id` cuyo rango horario `[inicio, fin)` se superponga mientras el estado no sea `cancelada`.
2. **Columnas generadas**:
   `fecha`, `hora_inicio` y `hora_fin` se calculan a partir de `inicio` y `fin` con la zona horaria `America/Argentina/Buenos_Aires`.
3. **Triggers de sincronización y control de concurrencia**:
   - `trg_partido_datos`: Completa automáticamente deporte, fecha y hora desde la reserva asociada.
   - `trg_partido_creador`: Anota automáticamente al creador del partido (`creador_id`) como primer participante.
   - `trg_participante_cambio`: Recalcula `jugadores_actuales` de forma atómica en cada alta o baja.
   - `trg_participante_cupo`: Bloquea con `FOR UPDATE` el partido antes de insertar un participante para garantizar que nunca se sobrepase `jugadores_necesarios` aún ante peticiones simultáneas.
   - `trg_reserva_cancelada`: Si una reserva se cancela, cancela automáticamente el partido asociado.
