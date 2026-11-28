# Registro de Decisiones de Producto y Arquitectura (Decision Records)

**Proyecto:** Sistema de Reservas Especializado de Canchas Deportivas (`CanchaYa`)  
**Curso:** Tópicos Especiales II — Prof. Regis Rivera  
**Ubicación:** `docs/decisions.md`  

---

## Índice de Decisiones (ADRs)

* [ADR-001: Selección del Dominio Especializado — Canchas Deportivas](#adr-001-selección-del-dominio-especializado--canchas-deportivas)
* [ADR-002: Modelo de Reserva Sin Login (Guest Booking con Código Único)](#adr-002-modelo-de-reserva-sin-login-guest-booking-con-código-único)
* [ADR-003: Lógica Matemática de Anticolisión de Horarios a Nivel de Especificación](#adr-003-lógica-matemática-de-anticolisión-de-horarios-a-nivel-de-especificación)
* [ADR-004: Adopción del Ecosistema GitHub Spec-Kit y uv para SDD](#adr-004-adopción-del-ecosistema-github-spec-kit-y-uv-para-sdd)
* [ADR-005: Estrategia para el Cambio Inesperado de Requerimiento a Mitad de Ciclo](#adr-005-estrategia-para-el-cambio-inesperado-de-requerimiento-a-mitad-de-ciclo)
* [ADR-006: Módulo de Administrador y Gestión Dinámica de Canchas Fuera de Alcance en v1](#adr-006-módulo-de-administrador-y-gestión-dinámica-de-canchas-fuera-de-alcance-en-v1)
* [ADR-007: Zona Horaria Oficial (America/Panama), Unificación de Estados y Evaluación Perezosa](#adr-007-zona-horaria-oficial-americapanama-unificación-de-estados-y-evaluación-perezosa)
* [ADR-008: Stack Tecnológico TypeScript + MySQL y Decisiones del Modelo de Datos y la API](#adr-008-stack-tecnológico-typescript--mysql-y-decisiones-del-modelo-de-datos-y-la-api)
* [ADR-009: Cambio de Requerimiento — Margen de 15 Minutos y Reservas de Dos Horas](#adr-009-cambio-de-requerimiento--margen-de-15-minutos-y-reservas-de-dos-horas)

---

### ADR-001: Selección del Dominio Especializado — Canchas Deportivas
* **Estado:** Aceptado
* **Fecha:** 2026-11-09
* **Autores:** Equipo de Proyecto (Liderado por Estudiante 1 / Ivan Wu)
* **Contexto:**  
  La guía del proyecto permite seleccionar entre varias opciones (citas médicas, barberías, canchas deportivas, restaurantes, etc.). El equipo buscaba un dominio con reglas de conflicto temporal estrictas pero conceptualmente limpio para modelar en base de datos.
* **Decisión:**  
  Seleccionar el **Sistema de Reservas de Canchas Deportivas (`CanchaYa`)**.
* **Consecuencias:**  
  * *Positivas:* La regla obligatoria de no doble reserva es natural y fundamental para el negocio. Es muy intuitivo para presentar al profesor.
  * *Negativas:* Requiere definir claramente la granularidad de los turnos (bloques fijos de 60 minutos) para evitar complejidad innecesaria de microfracciones.

---

### ADR-002: Modelo de Reserva Sin Login (Guest Booking con Código Único Reforzado)
* **Estado:** Aceptado (Actualizado en Milestone 1)
* **Fecha:** 2026-11-09 (Actualizado: 2026-11-11)
* **Autores:** Ivan Wu (Product Lead) y David (Architecture Lead)
* **Contexto:**  
  Exigir cuentas con usuario, contraseña y JWT incrementa la fricción del usuario final e introduce complejidad de autenticación que desvía el foco de la evaluación (la cual premia ODD y SDD). Sin embargo, como el localizador es la única credencial para consultar y cancelar turnos, un formato corto (ej. 4 caracteres) presentaba riesgos de ataques de enumeración y fuerza bruta.
* **Decisión:**  
  Permitir que cualquier usuario reserve ingresando únicamente nombre, email y teléfono. El sistema genera un código localizador alfanumérico único (`booking_id`) con prefijo `CY-` y 8 caracteres generados con CSPRNG bajo alfabeto base32 sin caracteres ambiguos (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`), ofreciendo un espacio de más de 1 billón de combinaciones ($32^8 \approx 1.099 \times 10^{12}$). Se complementa con limitación de tasa (*rate limiting*) por IP en los endpoints de consulta y cancelación.
* **Consecuencias:**  
  * *Positivas:* Cumplimiento de Outcome OC-02 (reserva en < 60 segundos). Menor cantidad de tablas en la base de datos (se omite tabla `users`/`auth_tokens`). Alta resistencia contra intentos de adivinación de códigos.
  * *Negativas:* El usuario depende de conservar su código de reserva para cualquier reclamo o cancelación.

---

### ADR-003: Lógica Matemática de Anticolisión de Horarios a Nivel de Especificación
* **Estado:** Aceptado
* **Fecha:** 2026-11-09
* **Autores:** Ivan Wu (Product Lead)
* **Contexto:**  
  La consigna del profesor exige explícitamente: *"La regla de no permitir doble reserva debería tener obligatoriamente una prueba automatizada"*. Para que el Dev y el QA implementen la lógica sin inconsistencias, la especificación debe definir con exactitud la fórmula de detección de conflicto.
* **Decisión:**  
  Definir en `specs/business-rules.md` la condición de conflicto basada en intervalos semiabiertos:
  $$\text{Conflicto} \iff (N_{start} < E_{end}) \land (N_{end} > E_{start})$$
  para reservas donde `court_id` sea idéntico y `status = 'CONFIRMADA'`.
* **Consecuencias:**  
  * *Positivas:* Elimina cualquier margen de error en el desarrollo de David y facilita las pruebas de límites del QA Lead.

---

### ADR-004: Adopción del Ecosistema GitHub Spec-Kit y uv para SDD
* **Estado:** Aceptado
* **Fecha:** 2026-11-09
* **Autores:** Ivan Wu (Product Lead)
* **Contexto:**  
  El equipo acordó utilizar Spec-Kit de GitHub ejecutado con `uv` para estandarizar el proceso de Desarrollo Guiado por Especificaciones.
* **Decisión:**  
  Inicializar el repositorio mediante `uvx --from specify-cli specify init` y mantener la estructura exigida en el PDF del curso, incorporando plantillas de especificaciones en `.specify/`.
* **Consecuencias:**  
  * *Positivas:* Flujo de trabajo formal y trazable conforme a los estándares de ingeniería de software con IA.

---

### ADR-005: Estrategia para el Cambio Inesperado de Requerimiento a Mitad de Ciclo
* **Estado:** Aceptado
* **Fecha:** 2026-11-09
* **Autores:** Ivan Wu (Product Lead)
* **Contexto:**  
  El profesor exige introducir un cambio de requerimiento imprevisto a mitad del proyecto y documentar el ciclo completo: cambio solicitado $\rightarrow$ actualizar especificación $\rightarrow$ actualizar criterios de aceptación $\rightarrow$ actualizar tareas $\rightarrow$ modificar código $\rightarrow$ modificar pruebas $\rightarrow$ ver resultados.
* **Decisión:**  
  Diseñar con anticipación la regla de "Buffer de 15 minutos de mantenimiento entre turnos". Dicha regla será formalizada en un commit posterior una vez que el Estudiante 2 complete la primera versión funcional, asegurando evidencia clara en el historial de Git.

---

### ADR-006: Módulo de Administrador y Gestión Dinámica de Canchas Fuera de Alcance en v1
* **Estado:** Aceptado
* **Fecha:** 2026-11-11
* **Autores:** Ivan Wu (Product Lead) y David (Architecture Lead)
* **Contexto:**  
  La especificación original contemplaba un actor Administrador y la historia US-06 (visualización de agenda general y bloqueo de canchas por mantenimiento). Sin embargo, implementar un panel de administración exigiría autenticación de operadores, control de accesos o endpoints protegidos, lo cual contradice la simplicidad de RNF-02 y el enfoque "Zero-Auth Guest Booking" del proyecto v1.
* **Decisión:**  
  Declarar formalmente el módulo de administración, US-06 y la gestión dinámica de canchas como **fuera de alcance en la v1** (diferido al backlog v2). El catálogo de canchas operativas se precarga mediante datos semilla (*database seed*) directamente en MySQL / Prisma.
* **Consecuencias:**  
  * *Positivas:* Enfoque 100% centrado en la experiencia del cliente y la robustez de la regla anticolisión BR-01. Elimina complejidad de seguridad administrativa no solicitada en la rúbrica.
  * *Negativas:* El mantenimiento de canchas en v1 debe gestionarse a nivel de datos o scripts de base de datos.

---

### ADR-007: Zona Horaria Oficial (America/Panama), Unificación de Estados y Evaluación Perezosa
* **Estado:** Aceptado
* **Fecha:** 2026-11-11
* **Autores:** Ivan Wu (Product Lead) y David (Architecture Lead)
* **Contexto:**  
  Existían ambigüedades respecto a la zona horaria en la que se calculaban las 2 horas de anticipación para cancelación y la prohibición de reservas en el pasado. Además, los estados de la reserva tenían discrepancias entre documentos (`FINALIZADA` vs `COMPLETADA` vs `ACTIVA`), y no se definía el mecanismo de transición a `COMPLETADA`.
* **Decisión:**  
  1. Fijar como zona horaria oficial del complejo **`America/Panama` (UTC−5, sin DST)** para todas las reglas de negocio, apertura/cierre y cálculo de anticipación. Timestamps de persistencia y auditoría (`booking_events`) se almacenan en **UTC**.
  2. Unificar estrictamente los estados canónicos en tres: `CONFIRMADA`, `CANCELADA` y `COMPLETADA`.
  3. Implementar la transición hacia `COMPLETADA` mediante **evaluación perezosa (*lazy evaluation*) al consultar el recurso**: si una reserva `CONFIRMADA` tiene hora de fin ya superada en tiempo local de Panamá, se expone como `COMPLETADA`, eliminando la necesidad de tareas programadas (*cron jobs*) o demonios en segundo plano.
* **Consecuencias:**  
  * *Positivas:* Coherencia absoluta entre especificaciones y código; simplificación operacional del backend (RNF-02) sin workers externos.
  * *Negativas:* Requiere manejo estricto de conversión de zonas horarias en la capa de servicios (`date-fns-tz`).

---

### ADR-008: Stack Tecnológico TypeScript + MySQL y Decisiones del Modelo de Datos y la API
* **Estado:** Aceptado (PR #23)
* **Fecha:** 2026-11-15
* **Autores:** David (Architecture Lead)
* **Contexto:**  
  El PDF del curso da libertad tecnológica pero exige justificarla en `specs/architecture.md`. El equipo quería un frontend vistoso, el Dev Lead prefiere no trabajar con Python, ya contaba con MySQL 8.4 instalado y la regla BR-01 exige garantías reales de concurrencia (RNF-01).
* **Decisión:**  
  1. **Stack:** TypeScript en todo el proyecto. Backend con Fastify, Zod y Prisma sobre **MySQL 8.4**; frontend con React, Vite, Tailwind CSS y shadcn/ui; pruebas con Vitest y Supertest. Detalle en `specs/architecture.md`.
  2. **Anticolisión en dos barreras:** bloqueo `SELECT ... FOR UPDATE` de la fila de la cancha dentro de una transacción `READ COMMITTED`, más un índice único sobre la columna generada `active_slot` que impide dos reservas `CONFIRMADA` en el mismo turno.
  3. **Clave interna separada del código público:** `bookings.id` (`BIGINT`) es interno; `bookings.booking_code` (`CY-` + 8 caracteres) es el `booking_id` de la API.
  4. **Fecha y hora:** `DATE` + `TIME` en hora de Panamá para los turnos; `DATETIME(3)` en UTC para marcas técnicas y auditoría (`booking_events`).
  5. **Cancelación:** `POST /api/v1/bookings/{booking_id}/cancel`, porque cancelar cambia el estado y no elimina el registro.
  6. **Códigos de error:** el catálogo de `specs/api.md` es la fuente única; se agrega `429 RATE_LIMITED`.
* **Alternativas descartadas:**
  * *Python + FastAPI:* obliga a usar dos lenguajes junto a React.
  * *SQLite:* una sola escritura simultánea y menos adecuada para desplegar.
  * *PostgreSQL con restricción `EXCLUDE`:* la garantía más fuerte, pero agrega una dependencia que el equipo no tenía instalada.
  * *`booking_code` como clave primaria:* mezcla el identificador público con el interno.
  * *`DELETE /bookings/{id}`:* da a entender que la reserva se elimina.
* **Consecuencias:**  
  * *Positivas:* un solo lenguaje y esquemas de validación compartidos entre frontend y backend; la doble reserva queda bloqueada también a nivel de base de datos; las pruebas de concurrencia corren contra MySQL real.
  * *Negativas:* Prisma no modela columnas generadas ni `CHECK`, por lo que requieren una migración SQL manual; el equipo necesita Docker o MySQL instalado para ejecutar las pruebas de integración.

---

### ADR-009: Cambio de Requerimiento — Margen de 15 Minutos y Reservas de Dos Horas
* **Estado:** Aceptado (issue #5, decisión en #16)
* **Fecha:** 2026-11-28
* **Autores:** David (Architecture Lead), en representación del equipo
* **Contexto:**  
  A mitad del desarrollo el complejo pide (1) un margen obligatorio de 15 minutos entre partidos de la misma cancha para limpieza y riego, y (2) poder reservar dos horas seguidas en una sola reserva. Es el cambio inesperado que exige la rúbrica (punto 13) y que ADR-005 dejó planificado.
* **Opciones consideradas:**
  1. **Inicios en hora exacta + margen en la regla de colisión** (elegida): los turnos vecinos de una reserva quedan bloqueados.
  2. Inicios cada 15 minutos: aprovecha mejor la cancha, pero la grilla pasa a tener ~57 inicios y cambian casi todas las reglas y pruebas.
  3. Grilla fija cada 75 minutos: rompe la regla "hora exacta" y complica las reservas de 2 horas.
* **Decisión:**  
  Mantener los inicios en hora exacta, aplicar el margen de 15 minutos en la fórmula de BR-01 (`BOOKING_BUFFER_MINUTES = 15`) y permitir duraciones de 60 o 120 minutos (`duration_minutes`, por defecto 60). La grilla agrega el estado `MANTENIMIENTO` y el campo `max_duration_minutes`.
* **Consecuencias:**  
  * *Positivas:* cambio acotado y trazable (el código ya recibía el margen como parámetro desde ADR-003/architecture §9); compatible con los clientes existentes (`duration_minutes` es opcional); la base de datos refuerza las duraciones válidas con un `CHECK`.
  * *Negativas:* cada reserva bloquea también el turno anterior y el posterior, lo que reduce la capacidad diaria de la cancha. El escenario de aceptación "turno contiguo inmediato" cambia de 201 a 409.

