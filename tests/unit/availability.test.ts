/**
 * CAMBIO #5 (BR-06): estado de cada turno con el margen de 15 minutos y la duración máxima.
 * Lógica pura de dominio, sin base de datos.
 */
import { describe, expect, it } from "vitest";
import { BOOKING_BUFFER_MINUTES } from "@canchaya/shared";
import { computeSlots, fitsAt } from "../../src/backend/src/domain/availability";

const h = (hh: number) => hh * 60;
const now = { date: "2026-11-20", minutes: h(14) }; // 14:00 en Panamá
const booking18to19 = [{ start: h(18), end: h(19) }];

function statusAt(slots: ReturnType<typeof computeSlots>, hour: number) {
  const slot = slots.find((s) => s.start === h(hour));
  return slot && { status: slot.status, max: slot.maxDuration };
}

describe("Margen de mantenimiento (BR-06A)", () => {
  it("el margen configurado es de 15 minutos", () => {
    expect(BOOKING_BUFFER_MINUTES).toBe(15);
  });

  it("no cabe 1 hora pegada antes ni después de una reserva", () => {
    expect(fitsAt(h(17), 60, booking18to19)).toBe(false);
    expect(fitsAt(h(19), 60, booking18to19)).toBe(false);
  });

  it("sí cabe dejando una hora libre (16:00 y 20:00)", () => {
    expect(fitsAt(h(16), 60, booking18to19)).toBe(true);
    expect(fitsAt(h(20), 60, booking18to19)).toBe(true);
  });

  it("sin margen (v1.0) los turnos contiguos sí cabían", () => {
    expect(fitsAt(h(19), 60, booking18to19, 0)).toBe(true);
  });
});

describe("Reservas de 2 horas (BR-06B)", () => {
  it("2 horas desde las 16:00 invaden el margen de la reserva de las 18:00", () => {
    expect(fitsAt(h(16), 120, booking18to19)).toBe(false);
  });

  it("2 horas desde las 15:00 terminan a las 17:00 y respetan el margen", () => {
    expect(fitsAt(h(15), 120, booking18to19)).toBe(true);
  });

  it("2 horas desde las 22:00 terminarían después del cierre", () => {
    expect(fitsAt(h(22), 120, [])).toBe(false);
    expect(fitsAt(h(21), 120, [])).toBe(true);
  });
});

describe("computeSlots(): estado y duración máxima de cada turno", () => {
  const slots = computeSlots("2026-11-20", now, booking18to19);

  it("devuelve los 15 turnos del día", () => {
    expect(slots).toHaveLength(15);
  });

  it.each([
    [10, "PASADO", 0],
    [14, "PASADO", 0],
    [15, "DISPONIBLE", 120],
    [16, "DISPONIBLE", 60],
    [17, "MANTENIMIENTO", 0],
    [18, "OCUPADO", 0],
    [19, "MANTENIMIENTO", 0],
    [20, "DISPONIBLE", 120],
    [21, "DISPONIBLE", 120],
    [22, "DISPONIBLE", 60],
  ])("a las %i:00 → %s (máx. %i min)", (hour, status, max) => {
    expect(statusAt(slots, hour)).toEqual({ status, max });
  });

  it("una reserva de 2 horas ocupa sus dos turnos y bloquea los vecinos", () => {
    const twoHours = computeSlots("2026-11-21", now, [{ start: h(10), end: h(12) }]);
    expect(statusAt(twoHours, 9)?.status).toBe("MANTENIMIENTO");
    expect(statusAt(twoHours, 10)?.status).toBe("OCUPADO");
    expect(statusAt(twoHours, 11)?.status).toBe("OCUPADO");
    expect(statusAt(twoHours, 12)?.status).toBe("MANTENIMIENTO");
    expect(statusAt(twoHours, 13)).toEqual({ status: "DISPONIBLE", max: 120 });
  });
});
