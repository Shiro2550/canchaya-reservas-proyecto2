# Estrategia y Plan de Pruebas Automatizadas (QA & Testing)

**Proyecto:** Sistema de Reservas Especializado de Canchas Deportivas (`CanchaYa`)  
**Curso:** Tópicos Especiales II — Prof. Regis Rivera  
**Rol Responsable:** Estudiante 3 — QA / DevOps Lead (Jacques Martinez)  
**Versión:** 1.1.0 (cambio de requerimiento #5)  
**Fecha:** 2026-11-28  
**Estado:** Vigente (issue #36, milestone 4; actualizado por el cambio #5)  

---

## 1. Objetivo

Demostrar de forma automática y repetible que CanchaYa cumple las reglas de negocio (`specs/business-rules.md`) y los criterios de aceptación (`specs/acceptance-criteria.md`), con énfasis en la regla obligatoria de la rúbrica: **no permitir doble reserva** (BR-01, OC-01).

---

## 2. Niveles de Prueba

| Nivel | Qué valida | Dónde | Base de datos |
| :--- | :--- | :--- | :--- |
| **Unitarias** | Reglas de dominio puras: solapamiento BR-01, horario BR-02, código BR-03, estados y cancelación BR-04/BR-05, zona horaria | `tests/unit/` | No |
| **Integración** | La API completa (`buildApp()` + `inject()`) con MySQL 8.4 real: endpoints, orden de validación, códigos HTTP, concurrencia, auditoría | `tests/integration/` | `canchaya_test` |
| **Concurrencia** | Peticiones simultáneas contra la misma cancha y turno | `tests/integration/conflict.test.ts`, `cancellation.test.ts` | `canchaya_test` |
| **Contrato de datos** | Restricciones de la base (índice único, `CHECK`, UTC) aunque la aplicación fallara | `tests/integration/foundation.test.ts` | `canchaya_test` |
| **Manual / exploratoria** | Flujo completo en el navegador y en Docker | Recorrido del README (sección 7) | Desarrollo |

**Técnicas usadas:**
* **Reloj inyectable (`fixedClock`)**: fija "la hora actual" (por ejemplo 14:00 del 2026-11-20 en Panamá) para probar BR-02 y BR-05 de forma determinista.
* **Base exclusiva `canchaya_test`**: se migra antes de la suite y se limpia antes de cada prueba. Las pruebas se niegan a correr si apunta a la base de desarrollo.
* **Ejecución en serie de los archivos de integración** (`fileParallelism: false`), porque comparten la base.

---

## 3. Alcance Obligatorio (Rúbrica) y Archivos

| # | Prueba exigida | Archivo | Pruebas |
| :---: | :--- | :--- | :---: |
| 1 | **No doble reserva (OBLIGATORIA)**: 10 solicitudes simultáneas por el mismo turno → exactamente 1 con 201 y 9 con 409 | `tests/integration/conflict.test.ts` | 8 |
| 2 | Algoritmo anticolisión: 5 casos teóricos + contiguos + margen | `tests/unit/collision.test.ts` | 10 |
| 3 | Reglas críticas de horario, validaciones de usuario (422), catálogo y grilla | `tests/integration/booking-rules.test.ts` | 26 |
| 4 | Consulta, cancelación (2 h), estados terminales, cancelaciones simultáneas y límite de intentos (429) | `tests/integration/cancellation.test.ts` | 11 |
| 5 | Reglas de dominio: zona horaria, BR-02 (con duración), estado perezoso, BR-05, código | `tests/unit/booking-rules.test.ts` | 21 |
| 6 | Base de datos: fechas sin desplazamiento, UTC, índice único, `CHECK` (incluido el de duración) | `tests/integration/foundation.test.ts` | 8 |
| 7 | Base técnica: reloj, alfabeto y formato del código, catálogo de errores | `tests/unit/foundation.test.ts` | 14 |
| 8 | Modo producción: la API sirve la web y las rutas de la SPA | `tests/integration/web-static.test.ts` | 7 |
| 9 | **Cambio #5 (BR-06):** margen de 15 min, reservas de 2 h, grilla con `MANTENIMIENTO`, concurrencia 2 h vs 1 h | `tests/integration/maintenance-buffer.test.ts` | 10 |
| 10 | **Cambio #5 (BR-06):** `fitsAt` y `computeSlots` (estado y duración máxima de cada turno) | `tests/unit/availability.test.ts` | 19 |
| | **Total** | | **134** |

---

## 4. Matriz de Trazabilidad: Criterios de Aceptación → Pruebas

Cada uno de los **30 escenarios** Gherkin de `specs/acceptance-criteria.md` tiene al menos una prueba automatizada.

| Característica | Escenario | Prueba que lo verifica |
| :--- | :--- | :--- |
| **1. Doble reserva** | Mismo horario exacto → 409 | `conflict.test.ts` › rechaza la reserva en el mismo horario exacto con 409 |
| | Hora no exacta (17:30) → 400 | `conflict.test.ts` › rechaza una hora no exacta (17:30) con 400 |
| | Horario contiguo inmediato → **409** *(modificado por el cambio #5; en la v1.0 era 201)* | `conflict.test.ts` › rechaza el horario contiguo inmediato (19:00) con 409 por el margen |
| | Siguiente turno libre después del margen → 201 | `conflict.test.ts` › autoriza el siguiente turno libre después del margen (20:00) |
| | Otra cancha, mismo horario → 201 | `conflict.test.ts` › autoriza la misma hora en otra cancha (C2) |
| | Horario de una reserva cancelada → 201 | `conflict.test.ts` › permite tomar el horario de una reserva que fue cancelada |
| **2. Reserva sin login** | Datos válidos → 201, `booking_id` y `end_time` | `booking-rules.test.ts` › crea la reserva con datos válidos… |
| | Correo inválido → 422 | `booking-rules.test.ts` › rechaza correo inválido con 422 |
| | Teléfono con menos de 7 dígitos → 422 | `booking-rules.test.ts` › rechaza teléfono con menos de 7 dígitos con 422 |
| | Fuera del horario operativo → 400 | `booking-rules.test.ts` › rechaza 06:00 / 23:00 con 400 |
| | Fecha u hora pasada → 400 | `booking-rules.test.ts` › rechaza una hora pasada en Panamá con 400 |
| | Más de 30 días → 400 | `booking-rules.test.ts` › rechaza a 32 días (2026-12-22) con 400 |
| | Exactamente 30 días → 201 | `booking-rules.test.ts` › acepta una reserva exactamente a 30 días |
| **3. Consulta y cancelación** | Consulta por código → 200 | `cancellation.test.ts` › devuelve la reserva confirmada… |
| | Código inexistente → 404 | `cancellation.test.ts` › responde 404 … para un código inexistente |
| | Código mal formado → 404 | `cancellation.test.ts` › responde 404 … para un código mal formado |
| | Cancelación a tiempo → 200 y turno libre | `cancellation.test.ts` › cancela a tiempo (4 horas antes)… |
| | Cancelación tardía → 400 | `cancellation.test.ts` › rechaza la cancelación tardía (45 minutos antes)… |
| | Reserva ya cancelada → 409 | `cancellation.test.ts` › rechaza cancelar una reserva ya cancelada con 409… |
| **4. Grilla** | Día actual: horas `PASADO` y `OCUPADO` | `booking-rules.test.ts` › el día actual (10:30) marca PASADO… |
| | Fecha pasada → 400 | `booking-rules.test.ts` › rechaza una fecha pasada |
| | Más de 30 días → 400 | `booking-rules.test.ts` › rechaza más de 30 días |
| **5. Margen y 2 horas (cambio #5)** | Turno inmediatamente anterior → 409 | `maintenance-buffer.test.ts` › rechaza el turno inmediatamente anterior (17:00) |
| | El margen es por cancha → 201 | `maintenance-buffer.test.ts` › el margen es por cancha: C2 a las 19:00 se acepta |
| | Reserva de 2 horas → 201 con un solo código | `maintenance-buffer.test.ts` › acepta una reserva de 2 horas seguidas (15:00–17:00) |
| | 2 horas que invaden el margen → 409 | `maintenance-buffer.test.ts` › rechaza 2 horas desde las 16:00… |
| | 2 horas después del cierre → 400 | `maintenance-buffer.test.ts` › rechaza 2 horas desde las 22:00… |
| | Duración no permitida → 422 | `maintenance-buffer.test.ts` › rechaza una duración de 90 minutos con 422 |
| | Grilla con `MANTENIMIENTO` y duración máxima | `maintenance-buffer.test.ts` › la grilla muestra OCUPADO, MANTENIMIENTO… |
| | Cancelar 2 horas libera ambas horas | `maintenance-buffer.test.ts` › cancelar una reserva de 2 horas libera ambas horas |

**Cobertura de reglas de negocio:** BR-01 (unitarias + integración + concurrencia + índice único), BR-02 (unitarias + integración), BR-03 (formato, alfabeto, CSPRNG, `CHECK`), BR-04 (estado perezoso, estados terminales), BR-05 (ventana de 2 h, orden 404 → 409 → 400), BR-06 (margen de 15 min, duraciones 60/120, grilla con `MANTENIMIENTO`, concurrencia y `CHECK` de duración).

---

## 5. Cómo Ejecutar

```bash
npm test                 # toda la suite (requiere MySQL; ver README, sección 7)
npx vitest run tests/integration/conflict.test.ts   # solo la prueba obligatoria
npm run test:watch       # modo observación mientras se programa
```

Requisitos: MySQL 8.4 con la base `canchaya_test` y `TEST_DATABASE_URL` en `.env`. La migración de la base de pruebas se aplica sola antes de empezar.

---

## 6. Integración Continua (GitHub Actions)

Archivo: `.github/workflows/ci.yml`. Se ejecuta en cada push a `main` y en cada Pull Request.

| Job | Pasos |
| :--- | :--- |
| **Tipos, pruebas y build** | MySQL 8.4 como servicio → crear bases (`docker/mysql/init.sql`) → `npm ci` → `npm run typecheck` → `npm run db:deploy` → `npm test` → build de la web |
| **Imagen Docker** | `docker build` de la imagen de la aplicación |

Un PR solo debería fusionarse con ambos jobs en verde.

---

## 7. Resultados

| Fecha | Ejecución | Resultado |
| :--- | :--- | :--- |
| 2026-11-28 | Local, tras el cambio #5 | ✅ 134 / 134 pruebas, 10 archivos (repetición ×3 de las de concurrencia sin fallos) |
| 2026-11-28 | Local, código del cambio #5 con las pruebas de la v1.0 | ⚠️ 99 / 101: fallan justo los 2 escenarios cuyo resultado esperado cambió (turno contiguo y grilla) |
| 2026-11-28 | Local (MySQL 8.4), antes del cambio | ✅ 101 / 101 pruebas, 8 archivos |
| 2026-11-15 | Local contra el MySQL de Docker | ✅ 101 / 101 |
| 2026-11-15 | Repetición ×5 de las pruebas de concurrencia | ✅ sin fallos intermitentes |

---

## 8. Fuera de Alcance en la v1

* Pruebas E2E en navegador (Playwright): el flujo del navegador se verificó manualmente siguiendo el recorrido del README.
* Medición automática de OC-02 (< 60 s por reserva) y de RNF-03 (< 200 ms).
