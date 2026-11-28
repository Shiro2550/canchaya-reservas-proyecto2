# Especificación de Reglas de Negocio (SDD — Business Rules)

**Proyecto:** Sistema de Reservas Especializado de Canchas Deportivas (`CanchaYa`)  
**Curso:** Tópicos Especiales II — Prof. Regis Rivera  
**Rol Responsable:** Estudiante 1 — Product / Spec Lead (Ivan Wu)  
**Versión:** 1.1.0 (cambio de requerimiento #5 — BR-06)  
**Fecha:** Noviembre 2026  

---

## 1. Reglas Críticas del Sistema

### BR-01: Prevención Absoluta de Doble Reserva (Anticolisión) — **OBLIGATORIA**
* **Descripción:** Dos reservas para la misma cancha física nunca pueden coexistir en el mismo instante de tiempo si ambas tienen estado activo (`CONFIRMADA`).
* **Definición Matemática del Conflicto de Horario:**
  Dada una reserva existente $E$ con intervalo $[E_{start}, E_{end})$ y una nueva solicitud $N$ con intervalo $[N_{start}, N_{end})$ para la misma cancha $C$:
  $$\text{Existe Conflicto} \iff (N_{start} < E_{end}) \land (N_{end} > E_{start}) \land (E_{status} = \text{'CONFIRMADA'})$$
  > **Desde la v1.1 (BR-06):** el intervalo de la reserva existente se amplía con el margen de mantenimiento de 15 minutos:
  > $$\text{Existe Conflicto} \iff (N_{start} < E_{end} + 15) \land (N_{end} + 15 > E_{start}) \land (E_{status} = \text{'CONFIRMADA'})$$
* **Casos de Solapamiento Teórico Contemplados:**
  1. **Solapamiento Idéntico:** $N_{start} = E_{start}$ y $N_{end} = E_{end}$.
  2. **Solapamiento Interno:** $N$ está completamente contenido dentro de $E$.
  3. **Solapamiento Envolvente:** $N$ contiene completamente a $E$.
  4. **Solapamiento por Inicio:** $N_{start} < E_{start} < N_{end}$.
  5. **Solapamiento por Fin:** $N_{start} < E_{end} < N_{end}$.
* **Ámbito de Verificación:**
  * La fórmula matemática de solapamiento y sus 5 casos se comprueban de manera aislada como **pruebas unitarias de dominio** (`tests/unit/collision.test.ts`).
  * En la API REST pública, las peticiones que no inicien en hora en punto (ej. 17:30) son rechazadas previamente con **HTTP 400** por violación de horario BR-02 en la tubería de validación, por lo que a la capa de colisión BR-01 únicamente llegan slots íntegros de hora exacta, donde el conflicto se detecta y rechaza con **HTTP 409 Conflict**.
* **Acción ante Conflicto:** La transacción debe ser rechazada atómicamente, emitiendo un error HTTP `409 Conflict` con el mensaje:  
  `"La cancha solicitada no está disponible en el horario seleccionado."`
* **Excepción:** Si una reserva previa tiene estado `CANCELADA`, su intervalo horario queda liberado inmediatamente y puede ser tomado por una nueva reserva.

---

### BR-02: Rango Operativo, Modularidad de Slots y Zona Horaria
* **Zona Horaria Oficial del Complejo:** Todo el cálculo de horarios, validaciones de tiempo y restricciones se rige estrictamente bajo la zona horaria **`America/Panama` (UTC−5, sin horario de verano / DST)**. Los registros de persistencia y auditoría interna almacenan timestamps en formato UTC (ISO 8601 con sufijo `Z`).
* **Horario de Operación:** El complejo opera exclusivamente de **08:00 a 23:00** hora local de Panamá (lunes a domingo).
* **Duración y Modularidad del Turno (modificado por BR-06 en la v1.1):** Las reservas inician siempre en hora exacta (`:00`) y duran **60 o 120 minutos** (una o dos horas seguidas en una sola reserva), terminando como máximo a las 23:00.
  * Ejemplos válidos: 08:00 - 09:00 (60), 19:00 - 21:00 (120), 22:00 - 23:00 (60), 21:00 - 23:00 (120).
  * Turnos inválidos: 17:30 - 18:30 (inicio en media hora) → **HTTP 400** (`INVALID_TIME_SLOT`); 23:00 - 00:00 o 22:00 - 00:00 (terminan después del cierre) → **HTTP 400** (`OUT_OF_OPERATING_HOURS`); una duración distinta de 60 o 120 minutos (ej. 90) → **HTTP 422** (`VALIDATION_ERROR`).
* **Cálculo Servidor de `end_time`:** El cliente envía `start_time` (ej. `"18:00"`) y, opcionalmente, `duration_minutes` (`60` o `120`; si se omite, `60`). El servidor calcula `end_time = start_time + duration_minutes` (`"19:00"` o `"20:00"`).
* **Restricción de Tiempo Pasado:** No se permite crear reservas con fecha u hora de inicio anterior al timestamp actual en Panamá (`N_{start} \le Now()`). Peticiones en el pasado retornan **HTTP 400 Bad Request** con mensaje: `"No se pueden agendar reservas en fechas u horas pasadas."`.
* **Disponibilidad de Slots Pasados en el Día:** En la consulta de disponibilidad del día actual, los slots cuya hora de inicio ya haya transcurrido se devuelven con estado `PASADO` (`available: false`).
* **Límite de Anticipación Máxima (30 Días):** Un cliente puede reservar con un máximo estricto de **30 días calendario** de anticipación respecto a la fecha actual local (`booking_date \le Today() + 30`). Si la fecha supera este umbral, el sistema responde con **HTTP 400 Bad Request** con el mensaje:  
  `"No se pueden realizar reservas con más de 30 días de anticipación."`

---

### BR-03: Modelo Sin Cuenta (Guest Booking) e Identificador Único
* **Identificación del Cliente:** No existe formulario de login ni contraseña. El cliente solo provee:
  * `customer_name`: Nombre y apellido (longitud requerida: 3 a 80 caracteres).
  * `customer_phone`: Número de contacto válido. Se permiten caracteres de formato legibles (`+`, espacios, guiones y paréntesis), exigiendo entre **7 y 15 dígitos numéricos** (estándar internacional ITU-T E.164). Ejemplo: `+507 6123-4567`. Formatos con menos de 7 o más de 15 dígitos numéricos se rechazan con **HTTP 422 Unprocessable Entity**.
  * `customer_email`: Correo electrónico con formato RFC 5322 válido. Formato inválido se rechaza con **HTTP 422 Unprocessable Entity**.
* **Generación del Código Localizador (`booking_id`):**
  * Todo registro exitoso debe generar un código alfanumérico único, de alta entropía e impredecible para evitar ataques de enumeración.
  * **Formato Estándar Oficial:** Prefijo `CY-` seguido de **8 caracteres** generados con generador criptográfico seguro (CSPRNG) utilizando el alfabeto base32 sin caracteres visualmente ambiguos (excluyendo `0`, `O`, `1`, `I`):  
    Alfabeto: `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (espacio de búsqueda de $32^8 \approx 1.099 \times 10^{12}$ combinaciones).  
    Ejemplo: `CY-7K3M9QXA`.
  * Este código es la credencial exclusiva para que el cliente consulte o cancele su reserva. Se aplica limitación de tasa (*rate limiting*) en endpoints de consulta y cancelación para mitigar ataques de fuerza bruta.

---

### BR-04: Máquina de Estados de la Reserva

```mermaid
stateDiagram-v2
    [*] --> CONFIRMADA: Creación exitosa (Slot libre)
    CONFIRMADA --> CANCELADA: Cancelación solicitada con anticipación >= 2 hrs
    CONFIRMADA --> COMPLETADA: Hora fin superada en hora local (Cálculo perezoso)
    CANCELADA --> [*]
    COMPLETADA --> [*]
```

* **Estados Canónicos Únicos:** `CONFIRMADA`, `CANCELADA`, `COMPLETADA`.
* **Transiciones Válidas:**
  1. `[*] -> CONFIRMADA`: Al persistir una reserva que cumple validaciones y no colisiona.
  2. `CONFIRMADA -> CANCELADA`: Únicamente si se cumple la regla temporal de cancelación (BR-05).
  3. `CONFIRMADA -> COMPLETADA`: Evaluación perezosa (*lazy evaluation*) calculada en tiempo de lectura: cuando se consulta una reserva o la disponibilidad, si su estado en base de datos es `CONFIRMADA` y su `end_time` en hora local `America/Panama` ya transcurrió (`end_time \le Now()`), el sistema la procesa y expone como `COMPLETADA`, sin requerir procesos cron ni demonios en segundo plano.
* **Inmutabilidad:** Una reserva en estado `CANCELADA` o `COMPLETADA` es terminal y no puede ser modificada ni cancelada nuevamente (retornando **HTTP 409 Conflict** ante cualquier intento).

---

### BR-05: Ventana Temporal de Cancelación
* **Plazo Límite de Cancelación:** Un cliente puede cancelar su reserva mediante su `booking_id` siempre y cuando la solicitud ocurra con **al menos 2 horas (120 minutos)** de anticipación respecto a $N_{start}$ en hora local de Panamá.
  $$\text{Cancelación Permitida} \iff (N_{start} - \text{Timestamp Actual en Panamá}) \ge 120\text{ minutos}$$
* **Intento Tardío:** Si el cliente intenta cancelar con menos de 2 horas de anticipación, el sistema rechazará la acción devolviendo estrictamente **HTTP 400 Bad Request** con el mensaje:
  `"No es posible cancelar la reserva: el plazo límite es de 2 horas previas al inicio del turno."`

---

## 2. Canalización de Validación y Códigos HTTP Unificados

Para garantizar coherencia absoluta entre el contrato de API, la implementación y las pruebas automatizadas, las peticiones entrantes atraviesan un orden secuencial de validación estricto. La primera fase que falla determina la respuesta.

### 2.1 Creación de Reserva (`POST /api/v1/bookings`)

| Fase | Tipo de Validación | Errores Típicos | Código HTTP |
| :--- | :--- | :--- | :---: |
| **1. Esquema y Formato** | Sintaxis JSON, tipos de datos, formato de email, longitud de nombre (3-80), teléfono (7-15 dígitos), duración 60 o 120. | `customer_email` inválido, nombre vacío, campos faltantes, `duration_minutes: 90`. | **422 Unprocessable Entity** |
| **2. Reglas Temporales y Negocio** | Restricciones de BR-02 evaluadas en `America/Panama`. | Fuera de 08:00-23:00 (incluye terminar después de las 23:00), hora no exacta (ej. 17:30), fecha/hora en el pasado, fecha > 30 días. | **400 Bad Request** |
| **3. Existencia de Recurso** | Verificación en base de datos de la cancha solicitada. | `court_id` inexistente o inactiva. | **404 Not Found** |
| **4. Integridad y Concurrencia** | Regla anticolisión BR-01 con el margen de BR-06. | Cancha ya ocupada por otra reserva `CONFIRMADA`, o sin los 15 minutos de margen. | **409 Conflict** |

### 2.2 Cancelación de Reserva (`POST /api/v1/bookings/{booking_id}/cancel`)

Para cancelar, primero hay que encontrar la reserva: su hora de inicio y su estado solo se conocen después de buscarla. Por eso el orden es distinto al de la creación:

| Fase | Tipo de Validación | Errores Típicos | Código HTTP |
| :--- | :--- | :--- | :---: |
| **1. Existencia de Recurso** | Búsqueda de la reserva por su código. | `booking_id` inexistente o mal formado (ver 2.4). | **404 Not Found** |
| **2. Estado Terminal (BR-04)** | La reserva ya está `CANCELADA` o `COMPLETADA`. | Cancelar dos veces, o cancelar un turno ya jugado. | **409 Conflict** — mensaje: `"La reserva no puede cancelarse porque ya se encuentra cancelada o completada."` |
| **3. Ventana de Cancelación (BR-05)** | Faltan menos de 2 horas para el inicio. | Cancelación tardía. | **400 Bad Request** (`LATE_CANCELLATION`) |

Así, una reserva ya `CANCELADA` siempre responde **409**, aunque falten menos de 2 horas para su inicio.

### 2.3 Consulta de Disponibilidad (`GET /api/v1/courts/{id}/availability`)

La grilla usa el mismo rango de fechas que las reservas (BR-02):

| Fase | Validación | Código HTTP |
| :--- | :--- | :---: |
| **1. Formato** | `date` falta o no tiene el formato `YYYY-MM-DD`. | **422** (`VALIDATION_ERROR`) |
| **2. Rango de fechas** | Fecha anterior a hoy → `PAST_DATE_TIME`; fecha a más de 30 días → `MAX_ADVANCE_EXCEEDED`. | **400** |
| **3. Existencia** | Cancha inexistente o inactiva. | **404** (`COURT_NOT_FOUND`) |

La fecha de hoy es válida: las horas que ya transcurrieron se devuelven con estado `PASADO`.

**Estado de cada turno (v1.1, BR-06).** Se evalúa en este orden:

| Estado | Cuándo | `max_duration_minutes` |
| :--- | :--- | :---: |
| `PASADO` | Hoy, y la hora de inicio ya transcurrió | 0 |
| `OCUPADO` | Una reserva `CONFIRMADA` cubre ese turno | 0 |
| `MANTENIMIENTO` | No está ocupado, pero una reserva de 60 min ahí violaría el margen de 15 min | 0 |
| `DISPONIBLE` | Se puede reservar al menos 1 hora | 60, o 120 si también caben 2 horas seguidas (margen incluido y fin ≤ 23:00) |

### 2.4 Códigos de Reserva Mal Formados

Si el `booking_id` recibido en la URL no cumple el formato de BR-03 (por ejemplo `abc` o `cy-7k3m9qxa`), el sistema responde **404 Not Found** (`BOOKING_NOT_FOUND`), con el mismo mensaje que para un código inexistente. Así no se revela a quien intenta adivinar códigos cuál es el formato válido.

### Formato Unificado de Error (JSON)

Toda respuesta de error debe retornar la estructura estándar:
```json
{
  "error": {
    "code": "CODIGO_DE_ERROR",
    "message": "Mensaje legible y explicativo de la falla"
  }
}
```

---

### BR-06: Margen de Mantenimiento entre Turnos y Reservas de Dos Horas (Cambio de Requerimiento — v1.1)
*(Requisito curricular del Proyecto 2, punto 13: cambio introducido a mitad del desarrollo. Solicitud: issue #5, 2026-11-28 · Decisión de diseño: issue #16 · ADR-009.)*

* **BR-06A — Margen de mantenimiento de 15 minutos:** entre el fin de una reserva `CONFIRMADA` y el inicio de la siguiente en la **misma cancha** debe haber al menos **15 minutos** para limpieza y riego (y lo mismo hacia atrás).
  $$\text{Conflicto} \iff (N_{start} < E_{end} + 15) \land (N_{end} + 15 > E_{start})$$
  * Como los turnos inician en hora exacta, el turno inmediatamente **anterior** y el inmediatamente **posterior** a una reserva quedan bloqueados por mantenimiento.
  * Ejemplo: con una reserva de 18:00 a 19:00, no se puede reservar 17:00–18:00 ni 19:00–20:00. El siguiente inicio libre es 20:00 y el anterior que termina a tiempo es 16:00–17:00.
  * En otra cancha no aplica: el margen es por cancha.
  * Una violación del margen es una colisión: **HTTP 409** (`BOOKING_CONFLICT`) con el mensaje de BR-01.
* **BR-06B — Reservas de dos horas seguidas:** una reserva puede durar **60 o 120 minutos** con un solo código `booking_id`.
  * Las dos horas deben estar libres y respetar el margen con las reservas vecinas.
  * Debe terminar a más tardar a las 23:00: el último inicio para 120 minutos es 21:00.
  * La cancelación (BR-05) libera las dos horas a la vez; la ventana de 2 horas se mide contra el inicio.
  * El precio referencial que se muestra es tarifa por hora × horas reservadas (no hay cobro en línea en la v1).
* **Grilla de disponibilidad:** los turnos bloqueados por el margen se muestran con el estado `MANTENIMIENTO` (ver sección 2.3).
* La alternativa considerada en el borrador (suplemento de iluminación nocturna) se descartó.

