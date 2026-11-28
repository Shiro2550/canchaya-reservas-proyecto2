-- Cambio de requerimiento BR-06B (issue #5): reservas de 1 o 2 horas seguidas.
-- La base rechaza cualquier duración distinta de 60 o 120 minutos aunque la aplicación fallara.
-- (Prisma no modela CHECK; el diff esquema ↔ base sigue vacío.)
ALTER TABLE bookings
  ADD CONSTRAINT chk_bookings_duration
  CHECK (TIME_TO_SEC(end_time) - TIME_TO_SEC(start_time) IN (3600, 7200));
