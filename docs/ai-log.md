# Bitácora de Desarrollo Asistido por Inteligencia Artificial (AI Development Log)

**Proyecto:** Sistema de Reservas Especializado de Canchas Deportivas (`CanchaYa`)  
**Curso:** Tópicos Especiales II — Prof. Regis Rivera  
**Ubicación:** `docs/ai-log.md`  
**Estructura Requerida por la Cátedra:** Actividad | IA Utilizada | Solicitud (Prompt) | Resultado Obtenido | Decisión Tomada  

---

## Registro de Actividades

### Entrada 01: Análisis de Requerimientos y Definición de Filosofía ODD
* **Fecha:** 2026-11-09
* **Responsable:** Estudiante 1 — Product / Spec Lead (Ivan Wu)
* **Actividad:** Análisis del documento del proyecto (`DSaIA-Proyecto2.pdf`) e identificación de los outcomes clave para el sistema de reserva.
* **IA Utilizada:** Antigravity / Gemini 3.8 Flash (DeepMind Agentic Environment).
* **Solicitud (Prompt):**
  > *"Analiza el PDF del Proyecto #2 del Prof. Regis Rivera y la conversación del equipo. Extrae los requisitos para el rol de Estudiante 1 (Product / Spec Lead) y formula el marco ODD respondiendo '¿Qué resultado queremos conseguir para el usuario?' enfocado en reserva de canchas deportivas sin login."*
* **Resultado Obtenido:**
  Identificación clara de los 5 outcomes principales: Cero doble reserva, reserva sin fricción de cuentas (< 60s), código único de reserva, grilla en tiempo real y previsibilidad operativa.
* **Decisión Tomada:**
  Adoptar el enfoque de "Zero-Auth Guest Booking" (reserva rápida como invitado con localizador único) para eliminar fricción al usuario y simplificar el modelo de datos relacional sin sacrificar la seguridad de las reservas.

---

### Entrada 02: Inicialización del Andamiaje SDD con Spec-Kit
* **Fecha:** 2026-11-09
* **Responsable:** Estudiante 1 — Product / Spec Lead (Ivan Wu)
* **Actividad:** Configuración de la herramienta oficial `specify-cli` (GitHub Spec-Kit) mediante `uv`.
* **IA Utilizada:** Antigravity CLI / Gemini 3.8 Flash.
* **Solicitud (Prompt):**
  > *"Ejecuta la inicialización de Spec Kit en el repositorio utilizando `uvx --from specify-cli specify init` para generar las plantillas de constitución y flujo de trabajo SDD."*
* **Resultado Obtenido:**
  Instalación y generación automática del directorio `.specify/` con workflows, scripts de validación en PowerShell y plantillas de especificaciones.
* **Decisión Tomada:**
  Mantener la estructura canónica exigida en el PDF (`specs/` y `docs/` en la raíz) integrando el flujo de trabajo de Spec-Kit como motor de desarrollo guiado por especificaciones.

---

### Entrada 03: Formalización Matemática de la Regla Anticolisión (BR-01)
* **Fecha:** 2026-11-09
* **Responsable:** Estudiante 1 — Product / Spec Lead (Ivan Wu)
* **Actividad:** Modelado formal de las condiciones de no solapamiento temporal para evitar la doble reserva.
* **IA Utilizada:** Antigravity / Gemini 3.8 Flash.
* **Solicitud (Prompt):**
  > *"Genera la especificación rigurosa de la regla de no permitir doble reserva, incluyendo la inecuación matemática de solapamiento de intervalos de tiempo y los cinco casos borde (solapamiento total, interno, envolvente, por inicio y por fin)."*
* **Resultado Obtenido:**
  Definición formal: `(N_start < E_end) AND (N_end > E_start) AND (E_status == 'CONFIRMADA')`, acompañada de los códigos de respuesta HTTP correspondientes (409 Conflict).
* **Decisión Tomada:**
  Establecer esta regla como no negociable en `specs/business-rules.md` y generar escenarios Gherkin específicos en `specs/acceptance-criteria.md` para que el Estudiante 3 (QA Lead) implemente la prueba automatizada obligatoria.

---

### Entrada 04: Creación de Criterios de Aceptación en Sintaxis Gherkin
* **Fecha:** 2026-11-09
* **Responsable:** Estudiante 1 — Product / Spec Lead (Ivan Wu)
* **Actividad:** Traducción de reglas de negocio a escenarios BDD reproducibles (Given-When-Then).
* **IA Utilizada:** Antigravity / Gemini 3.8 Flash.
* **Solicitud (Prompt):**
  > *"Redacta en sintaxis Gherkin en español todos los criterios de aceptación para: 1. Conflicto de doble reserva; 2. Creación sin cuenta y validación de datos; 3. Cancelación antes y después del límite de 2 horas."*
* **Resultado Obtenido:**
  Archivo `specs/acceptance-criteria.md` con 11 escenarios BDD cubriendo flujos exitosos, de error y de borde.
* **Decisión Tomada:**
  Vincular directamente cada escenario a un futuro archivo de prueba en `tests/` para facilitar la labor del QA Lead y asegurar la cobertura exigida en la rúbrica.

---

### Entrada 05: Resolución de Inconsistencias de Especificaciones (Milestone 1)
* **Fecha:** 2026-11-11
* **Responsable:** Estudiante 1 — Product / Spec Lead (Ivan Wu)
* **Actividad:** Análisis y resolución integral de las 13 inconsistencias detectadas en la revisión de especificaciones del Dev Lead (Milestone 1: issues #6, #7, #8, #9, #10, #11, #12, #13, #15, #17, #18, #19, #20).
* **IA Utilizada:** Antigravity / Gemini 3.8 Flash (DeepMind Agentic Environment).
* **Solicitud (Prompt):**
  > *"Analiza el milestone 1 y resuelve todas las inconsistencias de especificación reportadas: unificar estados canónicos (CONFIRMADA, CANCELADA, COMPLETADA), clarificar orden de validación y solapamiento, calcular end_time en servidor, fijar códigos HTTP unificados (422, 400, 404, 409), reforzar formato booking_id a 8 caracteres criptográficos, marcar admin fuera de alcance v1 (ADR-006), definir zona horaria America/Panama y evaluación perezosa (ADR-007), unificar nombres de tests en TypeScript, incluir Básquetbol en RF-01, clarificar validación de teléfono (7-15 dígitos), agregar estado PASADO a la grilla y agregar escenarios BDD para límite de 30 días."*
* **Resultado Obtenido:**
  Actualización coordinada de `specs/requirements.md`, `specs/business-rules.md`, `specs/acceptance-criteria.md`, `specs/api.md`, `specs/architecture.md`, `specs/implementation-plan.md`, `docs/decisions.md` (ADR-006, ADR-007), `docs/testing.md` y `README.md`.
* **Decisión Tomada:**
  Formalizar el pipeline de validación en 4 fases, fijar un formato estándar de error JSON, adoptar evaluación perezosa para el estado COMPLETADA sin daemons y estandarizar la convención de pruebas automatizadas a TypeScript (Vitest + Fastify).

---

### Entrada 06: Revisión de Especificaciones y Propuesta de Stack Tecnológico
* **Fecha:** 2026-11-11
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** Lectura completa del repositorio (README, `specs/`, `docs/`, configuración de Spec-Kit y `DSaIA-Proyecto2.pdf`) para entender el estado del proyecto, detectar inconsistencias entre especificaciones y elegir el stack.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5.
* **Solicitud (Prompt):**
  > *"Revisa el README y las especificaciones del proyecto (Spec-Kit / SDD), dime qué vamos a hacer según los requisitos y la arquitectura, y propónme un stack si no está definido. No hagas ningún cambio, solo lee, no asumas y pregúntame si no entiendes."*
* **Resultado Obtenido:**
  Resumen del estado por rol, 15 inconsistencias detectadas en las especificaciones (estados, códigos HTTP, `end_time`, formato del `booking_id`, zona horaria, alcance del administrador, entre otras) y comparación de stacks. Se descartó Python (dos lenguajes junto a React) y SQLite (una sola escritura simultánea), explicando además que la base de datos vive en el servidor y no en el dispositivo de cada cliente.
* **Decisión Tomada:**
  Adoptar **TypeScript en todo el proyecto**: Fastify + Zod + Prisma + **MySQL 8.4** en el backend y **React + Vite + Tailwind + shadcn/ui** en el frontend. El módulo de administrador queda fuera de la v1.

---

### Entrada 07: Especificación de la Arquitectura de Software
* **Fecha:** 2026-11-11
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** Redacción de `specs/architecture.md` (TASK-07) en la rama `feature/architecture-dev-lead`.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5.
* **Solicitud (Prompt):**
  > *"Confirmo TypeScript + React + MySQL como stack para empezar architecture.md."*
* **Resultado Obtenido:**
  Documento con stack y versiones verificadas en npm, diagrama de capas (presentación → servicios → dominio → persistencia), estructura de `src/` y `tests/`, diagrama de secuencia de creación de reserva, mecanismo anticolisión con dos barreras (bloqueo `SELECT ... FOR UPDATE` de la cancha y un índice único sobre reservas confirmadas), orden de validación, manejo del tiempo con reloj inyectable, seguridad del `booking_id`, preparación para el buffer de 15 minutos y pasos de ejecución local.
* **Decisión Tomada:**
  Marcar como `[PENDIENTE PL]` todo lo que dependía del Product Lead y no implementar nada hasta resolver las inconsistencias. Commit `c4e7920` subido a la rama sin abrir PR, porque el issue #2 aún requería `data-model.md` y `api.md`.

---

### Entrada 08: Registro de Inconsistencias como Issues y Organización en Milestones
* **Fecha:** 2026-11-11
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** Publicación de las inconsistencias detectadas como issues de GitHub y creación de milestones reales para ordenar el backlog del equipo.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, usando GitHub CLI (`gh`).
* **Solicitud (Prompt):**
  > *"Prepárame una lista de cómo arreglamos esas inconsistencias (como issues en GitHub)."* y luego: *"Créalos y acomoda los milestones; el #14 va en el mío."*
* **Resultado Obtenido:**
  15 issues (#6 a #20), cada uno con problema, propuesta y archivos afectados. 5 milestones: *Corrección de Inconsistencias de Specs*, *Arquitectura y Diseño Técnico* (#2, #14), *Implementación Core* (#3), *Pruebas Automatizadas y CI* (#4) y *Cambio de Requerimiento: Buffer 15 min* (#5, #16).
* **Decisión Tomada:**
  Cada PR debe cerrar un issue concreto y abrirse solo con el trabajo completo, para conservar la trazabilidad issue → PR → commit que exige la rúbrica. El #16 (convivencia del buffer con los turnos de hora exacta) se pospone al milestone del cambio de requerimiento.

---

### Entrada 09: Verificación de la Resolución de Inconsistencias (Milestone 1)
* **Fecha:** 2026-11-15
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** Revisión del commit `e58a2ec` del Product Lead y de los comentarios de cierre de los 13 issues del milestone 1, sin modificar archivos.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5.
* **Solicitud (Prompt):**
  > *"Ya cerraron todas las issues, dime qué se hizo y qué se solucionó, no edites nada, y partamos de ahí."*
* **Resultado Obtenido:**
  Confirmación de que las 13 inconsistencias se resolvieron (ADR-006 y ADR-007 incluidos) y detección de pendientes: códigos de error distintos entre `architecture.md` y `api.md`, marcas `[PENDIENTE PL]` restantes, `data-model.md` desactualizado, orden de validación al cancelar, ejemplos de `booking_id` fuera del alfabeto definido y endpoint de cancelación sin decidir.
* **Decisión Tomada:**
  Abrir una rama nueva para completar el milestone 2 (`data-model.md`, alineación de `architecture.md` y `api.md`, ADR del stack) y reportar al Product Lead los puntos que le corresponden.

---

### Entrada 10: Modelo de Datos, Alineación del Contrato API y ADR del Stack (Milestone 2)
* **Fecha:** 2026-11-15
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** Completar el diseño técnico del milestone 2 siguiendo el flujo issue → rama → PR: issue #21 (Dev Lead) e issue #22 (pendientes para el Product Lead), rama `feature/21-data-model-api`.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, usando GitHub CLI (`gh`).
* **Solicitud (Prompt):**
  > *"Aplica las opciones recomendadas y conviértelo en una rama; siempre haz un issue y asígnalo a la milestone correspondiente; luego crea la PR a partir de ese issue con lo que se resolvió."*
* **Resultado Obtenido:**
  * `specs/data-model.md`: diagrama entidad-relación, tablas `courts`, `bookings` y `booking_events` (#14), índices, columna generada `active_slot`, restricciones `CHECK`, datos semilla y DDL de referencia para MySQL 8.4.
  * `specs/architecture.md` (v1.1.0): códigos de error unificados con `api.md`, cancha inactiva → 404, orden de validación al cancelar, `429 RATE_LIMITED` y sin marcas `[PENDIENTE PL]`.
  * `specs/api.md` (v1.1.0): cancelación con `POST /api/v1/bookings/{booking_id}/cancel`, `429 RATE_LIMITED` y respuestas de error de la disponibilidad.
  * `docs/decisions.md`: ADR-008. `specs/implementation-plan.md`: TASK-07 a TASK-09 marcadas como completadas.
* **Decisión Tomada:**
  Opciones recomendadas por el Dev Lead: catálogo de errores de `api.md` como fuente única; `POST .../cancel` en lugar de `DELETE`; clave interna `BIGINT` separada de `booking_code`; `DATE` + `TIME` en hora de Panamá con marcas técnicas en UTC; `COMPLETADA` calculado al leer sin escribir en `GET`. El DDL no se ejecutó todavía contra MySQL; se validará al crear el esquema de Prisma (TASK-10).

---

### Entrada 11: Validación del DDL en MySQL y Cierre de Pendientes de Especificación (Issue #22)
* **Fecha:** 2026-11-15
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** Tras fusionar el PR #23 (cierra #21 y #14), validar el DDL de `specs/data-model.md` en MySQL local y resolver el issue #22 en la rama `feature/22-spec-cancel-order-ids`, con revisión pendiente del Product Lead.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, usando GitHub CLI (`gh`) y el cliente `mysql`.
* **Solicitud (Prompt):**
  > *"Adelante, el issue 2 resolvámoslo. Ivan terminó, me toca a mí."* Aclaraciones: el límite de anticipación se mantiene en 30 días y el Dev Lead resuelve #22.
* **Resultado Obtenido:**
  * **DDL validado en MySQL 8.4.13** en una base temporal que se eliminó al terminar: 10 comprobaciones correctas. Se rechazan la doble reserva confirmada en el mismo turno (error 1062 del índice `uq_bookings_active_slot`), los códigos fuera del alfabeto o en minúsculas, los horarios fuera de 08:00–23:00, una cancelación sin `cancelled_at` y una cancha inexistente. Se aceptan el mismo turno en otra cancha y volver a reservar un turno cancelado. La consulta de solapamiento usa el índice `idx_bookings_court_date_status`.
  * `specs/business-rules.md`: secciones 2.1 a 2.4 con el orden de validación para crear (422 → 400 → 404 → 409), para cancelar (404 → 409 → 400), el rango de fechas de la grilla y la respuesta 404 para códigos mal formados.
  * `specs/acceptance-criteria.md`: ejemplos de `booking_id` válidos según el alfabeto de BR-03, escenarios de código mal formado y de cancelar una reserva ya cancelada, y una nueva Característica 4 para la grilla de disponibilidad.
  * `specs/outcomes.md`, `specs/api.md` (v1.2.0) y `specs/architecture.md` alineados con esas reglas.
* **Decisión Tomada:**
  Mantener el máximo de 30 días también para consultar la grilla; responder 404 a códigos mal formados para no revelar el formato válido; y, para cancelar, buscar primero la reserva y después validar su estado y el plazo. Con esto se completa el milestone 2 (#2).

---

### Entrada 12: Revisión de Consistencia con los Outcomes ODD y Ajustes de Documentación (Issue #25)
* **Fecha:** 2026-11-15
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** Auditoría de `main` tras los PR #23 y #24: cruce de los 5 outcomes ODD con requisitos, reglas, modelo de datos, API y criterios de aceptación; búsqueda de contradicciones entre documentos (estados, días de anticipación, endpoints, códigos de error, teléfono, archivos de prueba).
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, usando GitHub CLI (`gh`).
* **Solicitud (Prompt):**
  > *"Revisa antes de avanzar si todo está bien y si las aprobaciones concuerdan con todas las especificaciones y los ODD, o si hay algo fuera de lugar."* Luego: *"Varios trabajos por issue, actualiza y vamos al código."*
* **Resultado Obtenido:**
  Los 5 outcomes quedan cubiertos y las reglas técnicas coinciden entre documentos. Se detectaron 10 detalles: los PR #23 y #24 se fusionaron sin revisión registrada en GitHub; el milestone 2 seguía abierto; `outcomes.md` mencionaba envío por correo; `data-model.md` citaba un endpoint inexistente; RNF-02 y TASK-15 no reflejaban el stack; a `testing.md` le faltaban los casos nuevos; el README estaba desactualizado; OC-02 y OC-04 no tienen forma de medirse en el sistema; y la constitución de Spec-Kit seguía vacía.
* **Decisión Tomada:**
  Corregir en el issue #25 los puntos de documentación (outcomes, data-model, api, RNF-02, TASK-15, testing, README). Dejar al Product Lead la validación de OC-02/OC-04 y la constitución, y pedir revisión formal en GitHub para los próximos PR.

---

### Entrada 13: Andamiaje del Proyecto y Base de Datos (Milestone 3, Issue #27)
* **Fecha:** 2026-11-15
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** TASK-10: crear el monorepo ejecutable (shared, backend, frontend), el esquema de Prisma con la migración inicial sobre MySQL 8.4 y la infraestructura de pruebas. Antes se crearon los issues del milestone 3 agrupando trabajos: #27 (andamiaje), #28 (API core, TASK-11 a TASK-14) y #29 (interfaz React, TASK-15).
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, con npm, Prisma CLI, el cliente `mysql` y el navegador integrado.
* **Solicitud (Prompt):**
  > *"Varios trabajos por issue, actualiza y vamos al código, que es el milestone 3."*
* **Resultado Obtenido:**
  * Monorepo con npm workspaces y versiones fijadas: TypeScript 7.0.2, Fastify 5.12, Prisma 7.10.1 con el adaptador `mariadb`, Zod 4.6, React 19.3, Vite 8.3, Tailwind 4.3 y Vitest 5.1.
  * Backend: `buildApp()` con reloj inyectable, validación de variables de entorno, manejador único de errores con el formato `{error:{code,message}}` y `GET /api/v1/health`. La sesión de MySQL se fija en UTC.
  * Base de datos: migración inicial escrita a mano con el DDL de `data-model.md`. `prisma migrate diff` contra la base devuelve una migración vacía (el esquema de Prisma y la base coinciden) y el seed carga C1–C4.
  * Pruebas: 21 pruebas en verde (unitarias y de integración contra `canchaya_test`). Comprueban que fecha y hora se guardan sin desplazamiento de zona horaria, que `created_at` queda en UTC, que el índice único bloquea la doble reserva (P2002), que un turno cancelado se libera y que el `CHECK` rechaza códigos inválidos.
  * Verificación manual: `npm run dev` levanta la API y la web; la pantalla inicial muestra "API y base de datos disponibles" a través del proxy de Vite.
* **Decisión Tomada:**
  Ejecutar el backend con `tsx` en desarrollo y producción (sin compilar a JavaScript), porque Prisma 7 genera el cliente en TypeScript. Las pruebas usan una base exclusiva y se niegan a correr si apunta a la base de desarrollo. Los scripts de instalación de `esbuild`, `prisma` y `@prisma/engines` quedan aprobados en `package.json` (`allowScripts`, npm 11).

---

### Entrada 14: API Core — Catálogo, Disponibilidad, Reservas y Cancelación (Issue #28)
* **Fecha:** 2026-11-15
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** TASK-11 a TASK-14: implementar la API REST de `specs/api.md` con las reglas de `specs/business-rules.md` y sus pruebas automatizadas.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5.
* **Solicitud (Prompt):**
  > *"Ya se aprobaron todos los merge, ¿ahora qué sigue? Por cierto, el sitio aún no hace nada, no tiene botones; solo hiciste la vista, ¿no?"* (Se continúa con la API core antes de las pantallas.)
* **Resultado Obtenido:**
  * **Dominio puro** (sin base de datos): conversión de zona horaria Panamá↔UTC, reglas de horario BR-02, función `overlaps()` de BR-01 con el margen de BR-06 como parámetro, generación CSPRNG del código, estado `COMPLETADA` calculado al leer y orden de cancelación 409 → 400.
  * **Endpoints:** `GET /courts`, `GET /courts/{id}/availability` (`DISPONIBLE`/`OCUPADO`/`PASADO`), `POST /bookings`, `GET /bookings/{booking_id}` y `POST /bookings/{booking_id}/cancel`, más la documentación OpenAPI en `/docs`.
  * **Anticolisión con dos barreras:** transacción `READ COMMITTED` con `SELECT ... FOR UPDATE` sobre la cancha y la fórmula de BR-01; si aun así el índice único `uq_bookings_active_slot` se dispara, se responde 409. Auditoría `CREATED`/`CANCELLED` en la misma transacción. Límite de intentos (429) en las rutas por código.
  * **Pruebas:** 94 en verde (7 archivos con los nombres de `docs/testing.md`): los 5 casos teóricos de BR-01, las Características 1 a 4 de Gherkin y concurrencia real (10 reservas simultáneas por el mismo turno → exactamente 1 confirmada y 9 con 409; dos cancelaciones simultáneas → 200 y 409). Las pruebas de concurrencia se repitieron 5 veces sin fallos.
  * **Verificación manual** contra la base de desarrollo: reservar, repetir (409), ver el turno `OCUPADO`, consultar y cancelar.
* **Decisión Tomada:**
  La respuesta de reserva incluye `court_name` (agregado a `api.md`) para que la confirmación muestre la cancha. Un `end_time` enviado por el cliente se ignora. Las pruebas de integración quedan como base para el QA Lead (milestone 4), que puede ampliarlas y conectarlas a CI.

---

### Entrada 15: Interfaz Web en React — Flujo Completo sin Login (Issue #29)
* **Fecha:** 2026-11-15
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** TASK-15: construir las pantallas del flujo de reserva sobre la API core y probarlas en el navegador.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, con el navegador integrado para la verificación.
* **Solicitud (Prompt):**
  > *"Bien, vamos con el 29."* (Antes: *"El sitio aún no hace nada, no tiene botones."*)
* **Resultado Obtenido:**
  * Pantallas: catálogo con filtro por deporte; grilla de disponibilidad con selector de 31 días (se refresca cada 30 s); formulario de reserva en un modal con validación en vivo; confirmación con el código y botón de copiar; consulta y cancelación con diálogo de confirmación; búsqueda por código. Diseño responsivo con modo claro y oscuro.
  * Stack: React Router 8, TanStack Query 5, react-hook-form + Zod (los mismos esquemas de `@canchaya/shared` que valida la API), componentes al estilo shadcn/ui sobre Radix, Motion y Sonner.
  * Verificado en el navegador contra la API real: grilla del día con horas `PASADO`, errores de validación en vivo, reserva creada (pantalla de confirmación), cancelación, conflicto 409 simulado con otra reserva por la API (aviso y grilla actualizada a "Ocupado"), búsqueda en minúsculas y código inexistente.
  * Corrección encontrada al probar: la API leía la variable genérica `PORT`, que el entorno de vista previa fijaba en 5173 (el puerto de la web). Se renombró a `API_PORT` / `API_HOST`.
* **Decisión Tomada:**
  Componentes propios al estilo shadcn/ui en lugar de su CLI (sin dependencia del registro remoto). La regla de 2 horas se refleja en la interfaz, pero la decisión final sigue en el servidor. El servido del frontend compilado por Fastify en producción queda pendiente para el despliegue.

---

### Entrada 16: Imagen Docker, docker-compose Completo e Instrucciones de Ejecución (Issue #34)
* **Fecha:** 2026-11-15
* **Responsable:** Estudiante 2 — Architecture / Development Lead (David)
* **Actividad:** Contenerizar la aplicación, probar el `docker-compose` de punta a punta y documentar en el README cómo ejecutar el proyecto con Docker y con npm.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, con Docker 29 / Compose v5 y el navegador integrado.
* **Solicitud (Prompt):**
  > *"Haz una issue más con una PR más, que es probar el docker-compose y la imagen y contenedor que se crea; crea los pasos para crear el contenedor o la imagen a partir de un archivo de instrucciones (README) y así correr todo bien. Hazlo todo."*
* **Resultado Obtenido:**
  * `Dockerfile` multi-etapa y `docker/entrypoint.sh` (migraciones → canchas → API). La API sirve la web compilada y devuelve `index.html` en las rutas de la SPA (7 pruebas nuevas; 101 en total).
  * `docker-compose.yml` con `mysql` y `app`, healthchecks y puertos configurables (`MYSQL_PORT`, `APP_PORT`). `.dockerignore` y `.gitattributes` (scripts con finales LF para quien clone en Windows).
  * Verificación: ambos contenedores `healthy`; reservar, 409, grilla, cancelar, `/docs` y rutas de la SPA en `http://localhost:8080`; auditoría en UTC; los datos persisten tras reiniciar la app.
  * **Fallo encontrado y corregido:** al correr las pruebas desde el equipo contra el MySQL de Docker (puerto 3307), el motor de migraciones de Prisma pasaba de TCP al socket `/var/run/mysqld/mysqld.sock`, que en el equipo pertenece al MySQL local, y migraba la base equivocada. El contenedor ahora usa el socket `canchaya-docker.sock`; con eso, las 101 pruebas pasan contra el MySQL de Docker.
  * La preparación de la base de pruebas ahora funciona en Windows (`npx` mediante la shell) y muestra un mensaje claro si MySQL no está disponible.
* **Decisión Tomada:**
  La opción con Docker es la recomendada para que QA y el profesor prueben sin instalar Node ni MySQL; la de npm queda para desarrollo. La imagen pesa ~1,1 GB porque conserva las dependencias de desarrollo (`tsx`, Prisma CLI) con las que corre la API; se puede reducir más adelante.

---

### Entrada 17: Integración Continua y Plan de Pruebas (Milestone 4, Issue #36)
* **Fecha:** 2026-11-28
* **Responsable:** Estudiante 3 — QA / DevOps Lead (Jacques Martinez), ejecutado con asistencia de IA desde la cuenta del Dev Lead
* **Actividad:** Auditoría del proyecto frente a los 13 requisitos del PDF, configuración de GitHub Actions y redacción del plan de pruebas con trazabilidad (TASK-16 a TASK-20).
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, usando GitHub CLI (`gh`).
* **Solicitud (Prompt):**
  > *"Verifica todo el proyecto y lo que tenemos en los milestones de GitHub, ya que solo faltaba la parte de test; lista un plan de acción para terminar los requerimientos mínimos de la entrega."* Luego: *"Hazlas tú y que queden a mi nombre; revisa los PR y avísame para aprobarlos."*
* **Resultado Obtenido:**
  * Auditoría: 101 pruebas en verde, tipos y build correctos. Faltaban el CI, `docs/testing.md` (seguía como plantilla), la revisión formal de los PR y el cambio de requerimiento obligatorio (punto 13 del PDF).
  * `.github/workflows/ci.yml`: MySQL 8.4 como servicio, `npm ci`, verificación de tipos, migraciones, pruebas y build de la web, más un job que construye la imagen Docker.
  * `docs/testing.md`: niveles de prueba, técnicas (reloj inyectable, base exclusiva), alcance de la rúbrica por archivo (101 pruebas) y **matriz de los 21 escenarios Gherkin con su prueba** (todos cubiertos).
  * README con Jacques Martinez como Estudiante 3; TASK-16 a TASK-20 marcadas como completadas.
* **Decisión Tomada:**
  Las pruebas que escribió el Dev Lead durante el milestone 3 cubren los criterios de aceptación, así que el milestone 4 se centra en automatizar su ejecución (CI) y documentar la trazabilidad. Las pruebas E2E con navegador quedan fuera de la v1.

---

### Entrada 18: Cambio Inesperado de Requerimiento — Margen de 15 Minutos y Reservas de 2 Horas (Milestone 5, Issue #5)
* **Fecha:** 2026-11-28
* **Responsable:** Todo el equipo (Product, Dev y QA), ejecutado con asistencia de IA desde la cuenta del Dev Lead
* **Actividad:** Ciclo completo del cambio exigido por la rúbrica (punto 13): solicitud → especificación → criterios de aceptación → plan → código → pruebas → resultados, con un commit identificable por paso en la rama `change/5-buffer-2h`.
* **IA Utilizada:** Claude Code (aplicación de escritorio) — Claude Opus 5.5, con GitHub CLI, Prisma CLI y el navegador integrado.
* **Solicitud (Prompt):**
  > *"Intervalo de 15 minutos y que se pueda usar dos horas seguidas en una sola reservación."* Aclaraciones: inicios en hora exacta y duraciones de 1 o 2 horas.
* **Resultado Obtenido:**
  * Especificación v1.1: BR-06 (A: margen, B: 2 horas), BR-01/BR-02, RF-02/RF-03, `api.md` v1.3.0, `data-model.md` v1.1.0 y ADR-009. Criterios: el turno contiguo pasa de 201 a 409 y se agrega la Característica 5 (30 escenarios en total).
  * Código: margen de 0 a 15 min, duraciones 60/120, estado de grilla `MANTENIMIENTO` y `max_duration_minutes`, migración con `CHECK` de duración y selector de 1 o 2 horas con precio total en la web.
  * **Evidencia de protección:** con el código cambiado y las pruebas de la v1.0, la suite dio 99/101; fallaron justo los 2 escenarios cuyo resultado esperado cambió. Tras actualizar las pruebas: **134/134** (33 nuevas), concurrencia estable ×3 y diff de Prisma vacío.
  * Verificación en el navegador: turnos vecinos en "Mantenimiento" y selector 1 h ($60) / 2 h ($120). Se corrigió el encabezado de la cancha, que seguía diciendo "turnos de 60 minutos".
  * `docs/cambio-requerimiento.md` reúne el ciclo con enlaces a cada commit.
* **Decisión Tomada:**
  Mantener los inicios en hora exacta (ADR-009), aunque cada reserva bloquee los turnos vecinos, porque el cambio queda acotado, es compatible con los clientes existentes (`duration_minutes` es opcional) y su trazabilidad es fácil de demostrar en la presentación.

---

*(Nuevas entradas se añadirán conforme los Estudiantes 2 y 3 avancen en arquitectura, implementación y testing, o cuando se aplique el cambio inesperado de requerimiento).*
