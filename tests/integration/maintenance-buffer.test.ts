/**
 * CAMBIO DE REQUERIMIENTO #5 — Característica 5 de specs/acceptance-criteria.md (BR-06):
 * margen de 15 minutos entre partidos y reservas de dos horas seguidas, contra MySQL real.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "../../src/backend/src/db/client";
import { createBooking, makeApp } from "../helpers/api";
import { createTestPrisma, resetDatabase } from "../helpers/db";

let prisma: PrismaClient;
let app: FastifyInstance; // 14:00 del 2026-11-20 en Panamá

beforeAll(async () => {
  prisma = createTestPrisma();
  app = await makeApp(prisma);
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
});

type Slot = { start_time: string; status: string; available: boolean; max_duration_minutes: number };
async function grid(court: string, date = "2026-11-20"): Promise<Record<string, Slot>> {
  const res = await app.inject({ method: "GET", url: `/api/v1/courts/${court}/availability?date=${date}` });
  expect(res.statusCode).toBe(200);
  return Object.fromEntries((res.json() as Slot[]).map((s) => [s.start_time, s]));
}

describe("Característica 5: Margen de mantenimiento y reservas de dos horas (BR-06)", () => {
  // Antecedentes: C1 tiene una reserva confirmada de 18:00 a 19:00 el 2026-11-20.
  beforeEach(async () => {
    await resetDatabase(prisma);
    expect((await createBooking(app, { start_time: "18:00" })).statusCode).toBe(201);
  });

  it("rechaza el turno inmediatamente anterior (17:00) con 409", async () => {
    const res = await createBooking(app, { start_time: "17:00", duration_minutes: 60 });
    expect(res.statusCode).toBe(409);
    expect(res.json().error).toEqual({
      code: "BOOKING_CONFLICT",
      message: "La cancha solicitada no está disponible en el horario seleccionado.",
    });
  });

  it("el margen es por cancha: C2 a las 19:00 se acepta", async () => {
    const res = await createBooking(app, { court_id: "C2", start_time: "19:00", duration_minutes: 60 });
    expect(res.statusCode).toBe(201);
  });

  it("acepta una reserva de 2 horas seguidas (15:00–17:00) con un solo código", async () => {
    const res = await createBooking(app, { start_time: "15:00", duration_minutes: 120 });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ start_time: "15:00", end_time: "17:00", duration_minutes: 120, status: "CONFIRMADA" });
    expect(await prisma.booking.count({ where: { courtId: "C1", status: "CONFIRMADA" } })).toBe(2);

    const consulta = await app.inject({ method: "GET", url: `/api/v1/bookings/${res.json().booking_id}` });
    expect(consulta.json()).toMatchObject({ end_time: "17:00", duration_minutes: 120 });
  });

  it("rechaza 2 horas desde las 16:00 porque terminarían a las 18:00 sin margen", async () => {
    const res = await createBooking(app, { start_time: "16:00", duration_minutes: 120 });
    expect(res.statusCode).toBe(409);
    expect(await prisma.booking.count()).toBe(1);
  });

  it("rechaza 2 horas desde las 22:00 porque terminarían después del cierre (400)", async () => {
    const res = await createBooking(app, { court_id: "C2", start_time: "22:00", duration_minutes: 120 });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("OUT_OF_OPERATING_HOURS");
  });

  it("rechaza una duración de 90 minutos con 422", async () => {
    const res = await createBooking(app, { court_id: "C2", start_time: "10:00", duration_minutes: 90 });
    expect(res.statusCode).toBe(422);
    expect(res.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("la grilla muestra OCUPADO, MANTENIMIENTO en los vecinos y la duración máxima", async () => {
    const g = await grid("C1");
    expect(g["18:00"]).toMatchObject({ status: "OCUPADO", available: false, max_duration_minutes: 0 });
    expect(g["17:00"]).toMatchObject({ status: "MANTENIMIENTO", available: false, max_duration_minutes: 0 });
    expect(g["19:00"]).toMatchObject({ status: "MANTENIMIENTO", available: false, max_duration_minutes: 0 });
    expect(g["16:00"]).toMatchObject({ status: "DISPONIBLE", max_duration_minutes: 60 });
    expect(g["20:00"]).toMatchObject({ status: "DISPONIBLE", max_duration_minutes: 120 });
    expect(g["22:00"]).toMatchObject({ status: "DISPONIBLE", max_duration_minutes: 60 });
  });

  it("cancelar una reserva de 2 horas libera ambas horas", async () => {
    // Al día siguiente: hoy a las 10:00 ya pasó según el reloj de la prueba (14:00).
    const created = await createBooking(app, { court_id: "C2", date: "2026-11-21", start_time: "10:00", duration_minutes: 120 });
    expect(created.statusCode).toBe(201);
    let g = await grid("C2", "2026-11-21");
    expect([g["10:00"]?.status, g["11:00"]?.status]).toEqual(["OCUPADO", "OCUPADO"]);

    const cancel = await app.inject({ method: "POST", url: `/api/v1/bookings/${created.json().booking_id}/cancel` });
    expect(cancel.statusCode).toBe(200);
    g = await grid("C2", "2026-11-21");
    expect([g["10:00"]?.status, g["11:00"]?.status]).toEqual(["DISPONIBLE", "DISPONIBLE"]);
  });

  it("sin la reserva de las 18:00, el turno contiguo vuelve a estar disponible (el margen depende de las reservas confirmadas)", async () => {
    const [b] = await prisma.booking.findMany({ where: { courtId: "C1" } });
    await app.inject({ method: "POST", url: `/api/v1/bookings/${b!.bookingCode}/cancel` });
    const res = await createBooking(app, { start_time: "19:00" });
    expect(res.statusCode).toBe(201);
  });
});

describe("Concurrencia con reservas de 2 horas", () => {
  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  it("una reserva de 2 h y una de 1 h que se solapan, enviadas a la vez: solo una se confirma", async () => {
    const results = await Promise.all([
      createBooking(app, { start_time: "19:00", duration_minutes: 120, customer_name: "Equipo A" }),
      createBooking(app, { start_time: "20:00", duration_minutes: 60, customer_name: "Equipo B" }),
    ]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([201, 409]);
    expect(await prisma.booking.count({ where: { status: "CONFIRMADA" } })).toBe(1);
  });
});
