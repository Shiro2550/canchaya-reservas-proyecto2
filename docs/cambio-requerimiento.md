# Evidencia del Cambio Inesperado de Requerimiento (Rúbrica, punto 13)

**Proyecto:** CanchaYa · **Milestone:** 5 — Cambio de Requerimiento · **Issues:** #5 (solicitud) y #16 (decisión de diseño)  
**Rama:** `change/5-buffer-2h` · **Fecha:** 2026-11-28  

El PDF del curso pide introducir un cambio a mitad del desarrollo y mostrar su ciclo completo: *cambio solicitado → actualizar especificación → actualizar criterios de aceptación → actualizar plan/tareas → modificar código → modificar pruebas → ver resultados.* Este documento enlaza cada paso con su evidencia en el repositorio.

---

## El cambio

Con la v1.0 ya terminada (milestones 1 a 4), el complejo pide:

1. **Margen de mantenimiento de 15 minutos** entre partidos de la misma cancha (limpieza y riego).
2. **Reservas de dos horas seguidas** en una sola reserva, además de las de 1 hora.

| | v1.0 (antes) | v1.1 (después) |
| :--- | :--- | :--- |
| Margen entre reservas | 0 min: un turno pegado a otro se podía reservar | **15 min**: el turno anterior y el posterior a una reserva quedan bloqueados |
| Duración | Siempre 60 min | **60 o 120 min** (`duration_minutes`, por defecto 60) |
| Reservar 19:00 con una reserva de 18:00–19:00 | ✅ 201 | ❌ **409** `BOOKING_CONFLICT` |
| Estados de la grilla | `DISPONIBLE`, `OCUPADO`, `PASADO` | + **`MANTENIMIENTO`** y `max_duration_minutes` |
| Base de datos | — | `CHECK` de duración 60/120 (migración nueva) |

---

## Ciclo completo y su evidencia

| Paso | Qué se hizo | Evidencia |
| :---: | :--- | :--- |
| **1. Cambio solicitado** | Solicitud formal y decisión de diseño (inicios en hora exacta, margen en la regla de colisión, 1 o 2 h) | Comentarios en el issue #5 y en el issue #16 |
| **2. Actualizar especificación** | BR-06 formalizada (A: margen, B: 2 horas); BR-01 y BR-02 actualizadas; RF-02/RF-03; `api.md` v1.3.0; `data-model.md` v1.1.0; `architecture.md` §9; **ADR-009** | Commit [`efc86db`](https://github.com/Shiro2550/canchaya-reservas-proyecto2/commit/efc86db) |
| **3. Actualizar criterios de aceptación** | El escenario "turno contiguo" pasa de **201 a 409**; escenario nuevo del siguiente turno libre; **Característica 5** con 8 escenarios (21 → 30 escenarios) | Commit [`b752ea6`](https://github.com/Shiro2550/canchaya-reservas-proyecto2/commit/b752ea6) |
| **4. Actualizar plan y tareas** | TASK-21 a TASK-27 en `implementation-plan.md` | Commit [`19af364`](https://github.com/Shiro2550/canchaya-reservas-proyecto2/commit/19af364) |
| **5. Modificar código** | `BOOKING_BUFFER_MINUTES` de 0 a 15; duraciones 60/120; `computeSlots` con `MANTENIMIENTO`; migración `20261128000000_booking_duration`; selector de 1 o 2 horas en la web | Commits [`96ea8d6`](https://github.com/Shiro2550/canchaya-reservas-proyecto2/commit/96ea8d6) y [`befd722`](https://github.com/Shiro2550/canchaya-reservas-proyecto2/commit/befd722) |
| **6. Modificar pruebas** | 2 pruebas cambian de resultado esperado; 33 pruebas nuevas (`maintenance-buffer.test.ts`, `availability.test.ts`, duración en dominio y base de datos) | Commit [`b6437d9`](https://github.com/Shiro2550/canchaya-reservas-proyecto2/commit/b6437d9) |
| **7. Ver resultados** | Suite completa en verde, local y en GitHub Actions; verificación en el navegador | Sección «Resultados» de este documento y la pestaña *Checks* del PR |

---

## Resultados

### Las pruebas detectaron el cambio
Con el código ya modificado pero **antes** de actualizar las pruebas, la suite de la v1.0 dio **99 / 101**. Fallaron exactamente los 2 escenarios cuyo resultado esperado cambió:

| Prueba de la v1.0 | Esperaba | Con el cambio |
| :--- | :--- | :--- |
| `conflict.test.ts` › autoriza el horario contiguo inmediato (19:00) | 201 | 409 (margen) |
| `booking-rules.test.ts` › grilla del día actual | 11:00 `DISPONIBLE` | 11:00 `MANTENIMIENTO` (vecina de la reserva de 12:00) |

Esto demuestra que las pruebas automatizadas protegen las reglas: ningún cambio de comportamiento pasa sin que se actualicen la especificación y los criterios.

### Después de actualizar las pruebas
| Ejecución | Resultado |
| :--- | :--- |
| Local (MySQL 8.4) | ✅ **134 / 134** pruebas en 10 archivos (eran 101 en 8) |
| Concurrencia (×3): reservas simultáneas, incluida una de 2 h contra una de 1 h que se solapan | ✅ siempre exactamente 1 confirmada |
| `prisma migrate diff` esquema ↔ base tras la migración nueva | ✅ migración vacía (sin desajustes) |
| GitHub Actions (tipos, pruebas, build, imagen Docker) | Ver la pestaña *Checks* del PR del cambio |

### Verificación en el navegador
Con una reserva de 18:00 a 19:00 en la cancha C1:
* La grilla muestra **17:00 y 19:00 en `Mantenimiento`** (ámbar), 18:00 `Ocupado`, y "hasta 2 h" en los turnos donde caben dos horas (16:00 solo admite 1 hora).
* En el turno de 20:00, el formulario permite elegir **1 hora ($60)** o **2 horas seguidas ($120, 20:00–22:00)**.

---

## Trazabilidad ODD → SDD → código → pruebas

| Outcome | Cómo lo afecta el cambio |
| :--- | :--- |
| **OC-01** Cero conflictos | Se amplía la definición de conflicto con el margen; la garantía (bloqueo + pruebas de concurrencia) se mantiene |
| **OC-04** Disponibilidad en tiempo real | La grilla informa además los turnos en mantenimiento y si caben 2 horas |
| **OC-05** Previsibilidad operativa | El complejo garantiza 15 min de mantenimiento entre partidos |
