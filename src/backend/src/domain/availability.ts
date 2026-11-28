/**
 * Estado de cada turno de la grilla (RF-02) con el margen de mantenimiento y las
 * reservas de dos horas del cambio de requerimiento BR-06 (#5). Lógica pura, sin base de datos.
 */
import { BOOKING_BUFFER_MINUTES, BOOKING_DURATIONS, SLOT_MINUTES, type SlotStatus } from "@canchaya/shared";
import { overlaps, type Interval } from "./collision";
import { CLOSING_MINUTES, slotStarts } from "./schedule";
import type { LocalMoment } from "./time";

export interface SlotView {
  start: number;
  end: number;
  status: SlotStatus;
  /** Duración máxima reservable desde este inicio (0 si no está disponible). */
  maxDuration: number;
}

/** ¿Cabe una reserva de `duration` minutos desde `start`, respetando el cierre y el margen? */
export function fitsAt(start: number, duration: number, taken: Interval[], buffer = BOOKING_BUFFER_MINUTES): boolean {
  if (start + duration > CLOSING_MINUTES) return false;
  const requested = { start, end: start + duration };
  return !taken.some((existing) => overlaps(requested, existing, buffer));
}

/**
 * Orden de evaluación (business-rules.md 2.3): PASADO → OCUPADO → MANTENIMIENTO → DISPONIBLE.
 * `taken` son los intervalos de las reservas CONFIRMADAS del día en esa cancha.
 */
export function computeSlots(date: string, now: LocalMoment, taken: Interval[], buffer = BOOKING_BUFFER_MINUTES): SlotView[] {
  return slotStarts().map((start) => {
    const end = start + SLOT_MINUTES;
    if (date === now.date && start <= now.minutes) return { start, end, status: "PASADO", maxDuration: 0 };
    if (taken.some((t) => overlaps({ start, end }, t))) return { start, end, status: "OCUPADO", maxDuration: 0 };
    if (!fitsAt(start, SLOT_MINUTES, taken, buffer)) return { start, end, status: "MANTENIMIENTO", maxDuration: 0 };
    const maxDuration = Math.max(...BOOKING_DURATIONS.filter((d) => fitsAt(start, d, taken, buffer)));
    return { start, end, status: "DISPONIBLE", maxDuration };
  });
}
