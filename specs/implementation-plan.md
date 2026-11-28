# Plan de Implementación y Backlog de Tareas (SDD — Implementation Plan)

**Proyecto:** Sistema de Reservas Especializado de Canchas Deportivas (`CanchaYa`)  
**Curso:** Tópicos Especiales II — Prof. Regis Rivera  
**Rol Responsable:** Estudiante 1 — Product / Spec Lead (Ivan Wu)  
**Destinatarios:** Estudiante 2 (David - Dev Lead) y Estudiante 3 (QA Lead)  
**Versión:** 1.0.0  

---

## 1. Matriz de Responsabilidades y Roles del Equipo

| Estudiante | Rol Asignado | Responsabilidades Primarias | Entregables Clave |
| :--- | :--- | :--- | :--- |
| **Estudiante 1** *(Ivan Wu)* | **Product / Spec Lead** | Requisitos, ODD, SDD, Reglas de Negocio, Criterios de Aceptación, Backlog y Gestión de Cambios de Especificación. | `specs/outcomes.md`, `specs/requirements.md`, `specs/business-rules.md`, `specs/acceptance-criteria.md`, `specs/implementation-plan.md`, `docs/decisions.md`, `docs/ai-log.md`. |
| **Estudiante 2** *(David)* | **Architecture / Dev Lead** | Definición de Stack tecnológico, Arquitectura de Software, Modelo Entidad-Relación, Contratos API e Implementación del Código Fuente. | `specs/architecture.md`, `specs/data-model.md`, `specs/api.md`, código en `src/`. |
| **Estudiante 3** | **QA / DevOps Lead** | Estrategia de Pruebas Automatizadas, Tests de Criterios de Aceptación, Test de Anticolisión (No Doble Reserva), Pipeline CI y Despliegue. | `docs/testing.md`, suites en `tests/`, workflows de integración continua. |

---

## 2. Desglose de Fases y Milestones (Backlog de Trabajo)

### Milestone 1: Especificación y Gobernanza (Liderado por Estudiante 1 - COMPLETADO)
* [x] **TASK-01:** Diagnóstico de Pain Points y Definición de Outcomes bajo ODD (`specs/outcomes.md`).
* [x] **TASK-02:** Levantamiento de Historias de Usuario, Requisitos Funcionales y No Funcionales (`specs/requirements.md`).
* [x] **TASK-03:** Modelado riguroso de Reglas de Negocio y prevención matemática de colisión (`specs/business-rules.md`).
* [x] **TASK-04:** Redacción de Criterios de Aceptación en formato Gherkin/BDD (`specs/acceptance-criteria.md`).
* [x] **TASK-05:** Inicialización del Repositorio Git y plantillas Spec-Kit (`.specify`).
* [x] **TASK-06:** Estructuración de Bitácora de Inteligencia Artificial (`docs/ai-log.md`) y Decisiones de Producto (`docs/decisions.md`).

---

### Milestone 2: Arquitectura y Diseño Técnico (Para Estudiante 2 - David)
* [x] **TASK-07:** Selección del Stack Tecnológico (Backend, Framework, Base de Datos Ligera) documentado en `specs/architecture.md` y ADR-008.
* [x] **TASK-08:** Diseño del Esquema de Datos Relacional (Tablas: `courts`, `bookings`, `booking_events`) en `specs/data-model.md`.
* [x] **TASK-09:** Especificación OpenAPI / REST Contract (`GET /courts`, `GET /courts/{id}/availability`, `POST /bookings`, `GET /bookings/{id}`, `POST /bookings/{id}/cancel`) en `specs/api.md`.
* [x] **TASK-10:** Andamiaje del proyecto en la carpeta `src/` (monorepo, API Fastify, Prisma + MySQL 8.4, React + Vite, pruebas con Vitest).

---

### Milestone 3: Implementación Core de Reservas y Reglas Críticas (Para Estudiante 2 - David)
* [x] **TASK-11:** Implementación del catálogo de canchas y cálculo de slots disponibles (08:00 - 23:00).
* [x] **TASK-12:** Implementación del endpoint de creación de reserva con generación de `booking_id` alfanumérico único.
* [x] **TASK-13:** **Implementación del algoritmo de validación de no colisión (BR-01):**
  * Validación atómica a nivel de consulta/transacción SQL:
    ```sql
    WHERE court_id = :court_id 
      AND status = 'CONFIRMADA'
      AND (:start_time < end_time AND :end_time > start_time)
    ```
* [x] **TASK-14:** Implementación de endpoints de consulta por `booking_id` y cancelación autónoma (con validación de 2 horas previas).
* [x] **TASK-15:** Interfaz de usuario en React + Vite + Tailwind CSS + shadcn/ui (ADR-008) para el flujo completo sin login.

---

### Milestone 4: Aseguramiento de Calidad y Pruebas Automatizadas (Para Estudiante 3 - QA Lead)
* [x] **TASK-16:** Planificación de la suite de pruebas en `docs/testing.md`.
* [x] **TASK-17 (OBLIGATORIA):** Creación del test automatizado de **No Doble Reserva** en `tests/integration/conflict.test.ts`:
  * Crear reserva inicial A.
  * Intentar crear reserva B en horario coincidente $\rightarrow$ Aserción: Retornar HTTP 409 y 0 reservas duplicadas.
* [x] **TASK-18:** Pruebas de reglas de tiempo (rechazo de reservas en el pasado, fuera de horario operativo 08:00-23:00).
* [x] **TASK-19:** Pruebas de cancelación a tiempo vs cancelación tardía (< 2 horas).
* [x] **TASK-20:** Configuración de GitHub Actions para ejecución automática de pruebas en cada Push/PR.

---

### Milestone 5: Simulación Obligatoria de Cambio de Especificación (Ciclo Completo)
*(Requisito curricular de la rúbrica: introducir un cambio inesperado y mostrar evidencia de su ciclo completo)*

```mermaid
flowchart LR
    C1["1. Solicitud de Cambio"] --> C2["2. Estudiante 1: Actualiza Spec y Criterios"]
    C2 --> C3["3. Estudiante 1: Actualiza Plan"]
    C3 --> C4["4. Estudiante 2: Modifica Código"]
    C4 --> C5["5. Estudiante 3: Modifica Pruebas"]
    C5 --> C6["6. Resultados y Verificación"]
```

* **Detalle del Cambio Solicitado (issue #5, 2026-11-28):**
  * *Requerimiento A:* **Margen de mantenimiento obligatorio de 15 minutos** entre partidos de la misma cancha (BR-06A).
  * *Requerimiento B:* **Reservas de dos horas seguidas** en una sola reserva (BR-06B).
  * *Decisión de diseño (issue #16, ADR-009):* inicios en hora exacta; los turnos vecinos de una reserva quedan en `MANTENIMIENTO`; duraciones de 60 o 120 minutos.
* **Tareas del ciclo:**
  * [x] **TASK-21:** Registrar la solicitud de cambio y la decisión de diseño (comentarios en #5 y #16).
  * [x] **TASK-22:** Actualizar la especificación: BR-02, BR-06, RF-02, RF-03, `api.md` v1.3.0, `data-model.md` v1.1.0, `architecture.md` §9 y ADR-009.
  * [x] **TASK-23:** Actualizar los criterios de aceptación: escenario del turno contiguo (201 → 409) y nueva Característica 5 (8 escenarios).
  * [x] **TASK-24:** Actualizar este plan con las tareas del cambio.
  * [ ] **TASK-25:** Modificar el código: contrato compartido, dominio, servicio, grilla, migración con `CHECK` de duración y frontend (selector de 1 o 2 horas, estado `MANTENIMIENTO`).
  * [ ] **TASK-26:** Modificar las pruebas: actualizar las que cambian de resultado y agregar las de la Característica 5.
  * [ ] **TASK-27:** Ver resultados: suite completa y CI en verde, y evidencia del ciclo en `docs/cambio-requerimiento.md`.
* **Secuencia de commits evidenciables (rama `change/5-buffer-2h`):**
  1. `docs(spec)`: formalizar BR-06 y actualizar la especificación.
  2. `docs(acceptance)`: actualizar los escenarios Gherkin.
  3. `docs(plan)`: actualizar el plan y las tareas.
  4. `feat(core)` / `feat(web)`: aplicar el cambio en el código.
  5. `test(qa)`: actualizar y agregar las pruebas.
  6. `docs(change)`: resultados y evidencia del ciclo.

---

## 3. Criterio de "Listo para Pasar al Dev Lead" (Definition of Ready)
Las especificaciones entregadas por el Estudiante 1 (Ivan Wu) se declaran **LISTAS** para desarrollo cuando:
1. No existen ambigüedades sobre los parámetros de entrada y salida de las reservas.
2. La fórmula matemática para detectar conflictos de horarios está formalizada.
3. Los criterios de aceptación en Gherkin cubren casos positivos, límites y de error.
4. El backlog de tareas está priorizado y documentado.
