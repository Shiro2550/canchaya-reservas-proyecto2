# Especificación de Contrato de API (SDD — API Contract)

**Proyecto:** Sistema de Reservas Especializado de Canchas Deportivas (`CanchaYa`)  
**Curso:** Tópicos Especiales II — Prof. Regis Rivera  
**Rol Responsable:** Estudiante 2 — Architecture / Development Lead (David)  
**Versión:** 1.3.0 (cambio de requerimiento #5 — BR-06)  
**Fecha:** 2026-11-15  
**Estado:** v1.2.0 aprobada (PR #24); v1.3.0 en revisión (issue #5)  

---

> [!NOTE]  
> Contrato REST de la v1. La documentación interactiva (OpenAPI) generada desde el código está en `http://127.0.0.1:3000/docs` al ejecutar la API. Define los endpoints que cumplen los casos de uso de `specs/requirements.md` con las reglas de `specs/business-rules.md`. La correspondencia entre campos de la API y columnas de la base de datos está en `specs/data-model.md` (sección 6). Todas las rutas tienen el prefijo `/api/v1` y usan JSON.

## 1. Endpoints de Canchas y Disponibilidad

### `GET /api/v1/courts`
* **Descripción:** Retorna el catálogo de canchas disponibles.
* **Respuesta 200 OK:** Lista de canchas activas con ID, nombre, deporte y tarifa. El filtro por deporte (US-01) se hace en el frontend.
  ```json
  [
    { "id": "C1", "name": "Cancha 1 - Fútbol 7 Sintético", "sport": "FUTBOL_7", "hourly_rate": "60.00" },
    { "id": "C2", "name": "Cancha 2 - Pádel", "sport": "PADEL", "hourly_rate": "30.00" }
  ]
  ```
  Valores de `sport`: `FUTBOL_7`, `PADEL`, `TENIS`, `BASQUETBOL`. `hourly_rate` se envía como texto decimal para no perder precisión.

### `GET /api/v1/courts/{id}/availability?date=YYYY-MM-DD`
* **Descripción:** Retorna la grilla de slots discretos de 60 min (08:00 a 23:00 en zona horaria America/Panama) para una fecha dada, indicando el estado de cada horario: `DISPONIBLE`, `OCUPADO`, `MANTENIMIENTO` (bloqueado por el margen de 15 min, BR-06) o `PASADO` (horas del día actual que ya transcurrieron), y la duración máxima que se puede reservar desde ese inicio (`max_duration_minutes`: 0, 60 o 120).
* **Respuesta 200 OK:**
  ```json
  [
    { "start_time": "08:00", "end_time": "09:00", "status": "PASADO", "available": false, "max_duration_minutes": 0 },
    { "start_time": "10:00", "end_time": "11:00", "status": "DISPONIBLE", "available": true, "max_duration_minutes": 120 },
    { "start_time": "16:00", "end_time": "17:00", "status": "DISPONIBLE", "available": true, "max_duration_minutes": 60 },
    { "start_time": "17:00", "end_time": "18:00", "status": "MANTENIMIENTO", "available": false, "max_duration_minutes": 0 },
    { "start_time": "18:00", "end_time": "19:00", "status": "OCUPADO", "available": false, "max_duration_minutes": 0 },
    { "start_time": "19:00", "end_time": "20:00", "status": "MANTENIMIENTO", "available": false, "max_duration_minutes": 0 }
  ]
  ```
  *(Ejemplo con una reserva de 18:00 a 19:00: los turnos de 17:00 y 19:00 quedan en `MANTENIMIENTO`, y desde las 16:00 solo cabe 1 hora.)*
* **Rango de fechas:** de hoy a hoy + 30 días, en hora de Panamá (BR-02, `specs/business-rules.md` sección 2.3).
* **Respuesta 400 Bad Request:** Fecha anterior a hoy (`PAST_DATE_TIME`) o a más de 30 días (`MAX_ADVANCE_EXCEEDED`).
* **Respuesta 404 Not Found:** La cancha no existe o está inactiva (`COURT_NOT_FOUND`).
* **Respuesta 422 Unprocessable Entity:** El parámetro `date` falta o no tiene el formato `YYYY-MM-DD` (`VALIDATION_ERROR`).

---

## 2. Endpoints de Reservas

### `POST /api/v1/bookings`
* **Descripción:** Intenta registrar una nueva reserva sin login. El cliente envía `start_time` y `duration_minutes` (`60` o `120`, opcional, por defecto `60`); el servidor calcula `end_time = start_time + duration_minutes` y valida reglas de horario (BR-02) y anticolisión con el margen de 15 minutos (BR-01 + BR-06).
* **Cuerpo de Solicitud (JSON):**
  ```json
  {
    "court_id": "C1",
    "date": "2026-11-20",
    "start_time": "18:00",
    "duration_minutes": 120,
    "customer_name": "Carlos Méndez",
    "customer_email": "carlos@example.com",
    "customer_phone": "+507 6123-4567"
  }
  ```
* **Respuesta 201 Created:** Retorna el `booking_id` generado, el nombre de la cancha (`court_name`, para mostrarlo en la confirmación) (formato `CY-` + 8 caracteres criptográficos base32), `end_time` calculado y el estado inicial `CONFIRMADA`.
  ```json
  {
    "booking_id": "CY-7K3M9QXA",
    "court_id": "C1",
    "court_name": "Cancha 1 - Fútbol 7 Sintético",
    "date": "2026-11-20",
    "start_time": "18:00",
    "end_time": "20:00",
    "duration_minutes": 120,
    "customer_name": "Carlos Méndez",
    "customer_email": "carlos@example.com",
    "customer_phone": "+507 6123-4567",
    "status": "CONFIRMADA",
    "created_at": "2026-11-11T21:00:00Z"
  }
  ```
* **Respuesta 400 Bad Request:** Violación de reglas de tiempo (fuera de rango 08:00-23:00 o terminaría después de las 23:00, hora no exacta ej. 17:30, fecha pasada o fecha > 30 días).
* **Respuesta 409 Conflict:** Cuando el horario solicitado colisiona con una reserva existente activa (`CONFIRMADA`) o no respeta los 15 minutos de margen (BR-06).
* **Respuesta 422 Unprocessable Entity:** Formato de email inválido, nombre fuera de rango (3-80), teléfono fuera de 7-15 dígitos numéricos o `duration_minutes` distinto de 60 y 120.

### `GET /api/v1/bookings/{booking_id}`
* **Descripción:** Consulta el estado y detalle de una reserva mediante su código localizador. Si la reserva estaba `CONFIRMADA` pero su hora de fin ya pasó en hora de Panamá, se retorna como `COMPLETADA` mediante evaluación perezosa.
* **Respuesta 200 OK:** Datos de la reserva y estado (`CONFIRMADA`, `CANCELADA` o `COMPLETADA`).
* **Respuesta 404 Not Found:** Código inexistente o mal formado (`BOOKING_NOT_FOUND`); ambos casos devuelven el mismo mensaje (`specs/business-rules.md` sección 2.4).
* **Respuesta 429 Too Many Requests:** Demasiados intentos de consulta desde la misma IP (`RATE_LIMITED`).

### `POST /api/v1/bookings/{booking_id}/cancel`
* **Descripción:** Solicita la cancelación de la reserva aplicando la regla BR-05 (anticipación $\ge$ 2 horas respecto a `start_time` en hora local de Panamá). No requiere cuerpo.
* **Por qué `POST .../cancel` y no `DELETE`:** cancelar no elimina la reserva; cambia su estado a `CANCELADA` y la conserva para consulta y auditoría. `DELETE` daría a entender que el recurso desaparece.
* **Respuesta 200 OK:** Reserva cancelada con éxito; retorna la reserva con estado `CANCELADA` y el slot queda libre inmediatamente.
* **Respuesta 400 Bad Request:** Cancelación tardía rechazada (`LATE_CANCELLATION`, anticipación menor a 2 horas).
* **Respuesta 404 Not Found:** Reserva inexistente o código mal formado (`BOOKING_NOT_FOUND`).
* **Respuesta 409 Conflict:** Intento de cancelar una reserva ya `CANCELADA` o `COMPLETADA` (`INVALID_STATE_TRANSITION`).
* **Respuesta 429 Too Many Requests:** Demasiados intentos desde la misma IP (`RATE_LIMITED`).
* **Orden de validación:** 404 → 409 → 400 (`specs/business-rules.md` sección 2.2).

---

## 3. Formato Estándar de Respuestas de Error

Todas las respuestas de error (4xx y 5xx) siguen la estructura homogénea:

```json
{
  "error": {
    "code": "STRING_ERROR_CODE",
    "message": "Descripción clara del motivo del rechazo."
  }
}
```

### Catálogo de Códigos de Error Principales

| Código HTTP | Error Code (`code`) | Causa |
| :--- | :--- | :--- |
| **400** | `OUT_OF_OPERATING_HOURS` | Solicitud fuera del rango 08:00 - 23:00. |
| **400** | `INVALID_TIME_SLOT` | Hora de inicio no exacta (no termina en `:00`). |
| **400** | `PAST_DATE_TIME` | Fecha u hora de inicio anterior a la hora actual del complejo (también al consultar la grilla de una fecha pasada). |
| **400** | `MAX_ADVANCE_EXCEEDED` | Fecha solicitada a más de 30 días de anticipación (al reservar o al consultar la grilla). |
| **400** | `LATE_CANCELLATION` | Intento de cancelación con menos de 2 horas de anticipación. |
| **404** | `COURT_NOT_FOUND` | El ID de cancha no existe o está inactiva. |
| **404** | `BOOKING_NOT_FOUND` | El `booking_id` no existe en el sistema o no tiene el formato válido. |
| **404** | `ROUTE_NOT_FOUND` | La ruta solicitada no existe en la API (error técnico). |
| **409** | `BOOKING_CONFLICT` | Solapamiento con otra reserva confirmada en la misma cancha (BR-01). |
| **409** | `INVALID_STATE_TRANSITION`| Intento de cancelar una reserva ya cancelada o completada. |
| **422** | `VALIDATION_ERROR` | Falla en esquema de entrada (email inválido, nombre < 3 chars, teléfono no cumple 7-15 dígitos). |
| **429** | `RATE_LIMITED` | Demasiados intentos de consulta o cancelación por código desde la misma IP (protección contra adivinación de códigos, ADR-002). |
| **500** | `INTERNAL_ERROR` | Error inesperado del servidor; el detalle solo queda en los logs. |
