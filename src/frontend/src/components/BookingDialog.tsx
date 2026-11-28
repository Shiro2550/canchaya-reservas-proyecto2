import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { CalendarDays, Clock, Loader2, MapPin } from "lucide-react";
import {
  BOOKING_DURATIONS,
  customerEmailSchema,
  customerNameSchema,
  customerPhoneSchema,
  type AvailabilitySlot,
  type BookingDuration,
  type CourtResponse,
} from "@canchaya/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/primitives";
import { ApiError, useCreateBooking } from "@/lib/api";
import { longDateLabel } from "@/lib/dates";
import { cn, formatMoney } from "@/lib/utils";

/** Mismas reglas que valida la API (BR-03), compartidas desde @canchaya/shared. */
const contactSchema = z.object({
  customer_name: customerNameSchema,
  customer_phone: customerPhoneSchema,
  customer_email: customerEmailSchema,
});
type ContactForm = z.infer<typeof contactSchema>;

interface Props {
  court: CourtResponse;
  date: string;
  slot: AvailabilitySlot | null;
  onClose: () => void;
}

export function BookingDialog({ court, date, slot, onClose }: Props) {
  const navigate = useNavigate();
  const createBooking = useCreateBooking();
  const form = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
    defaultValues: { customer_name: "", customer_phone: "", customer_email: "" },
    mode: "onTouched",
  });
  const { errors } = form.formState;
  // Duración de la reserva: 1 o 2 horas seguidas (BR-06B). 2 h solo si el turno lo permite.
  const [duration, setDuration] = useState<BookingDuration>(60);
  const maxDuration = slot?.max_duration_minutes ?? 60;
  useEffect(() => setDuration(60), [slot?.start_time]);
  const endTime = slot ? addMinutes(slot.start_time, duration) : "";
  const total = Number(court.hourly_rate) * (duration / 60);

  const submit = form.handleSubmit(async (contact) => {
    if (!slot) return;
    try {
      const booking = await createBooking.mutateAsync({
        court_id: court.id,
        date,
        start_time: slot.start_time,
        duration_minutes: duration,
        ...contact,
      });
      onClose();
      navigate(`/reserva/${booking.booking_id}`, { state: { justBooked: true } });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "No se pudo completar la reserva.";
      if (error instanceof ApiError && (error.code === "BOOKING_CONFLICT" || error.code === "PAST_DATE_TIME")) {
        // Otro cliente tomó el turno (o ya empezó): se cierra y la grilla se actualiza sola.
        toast.error("Ese turno ya no está disponible", { description: message });
        onClose();
        return;
      }
      toast.error("No se pudo reservar", { description: message });
    }
  });

  return (
    <Dialog
      open={slot !== null}
      onOpenChange={(open) => {
        if (!open) {
          form.reset();
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogTitle>Confirma tu reserva</DialogTitle>
        <DialogDescription>Sin crear cuenta: solo tus datos de contacto.</DialogDescription>

        {slot && (
          <dl className="mt-5 grid gap-2 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800/60">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-brand-600" />
              <dt className="sr-only">Cancha</dt>
              <dd className="font-semibold">{court.name}</dd>
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays className="size-4 text-brand-600" />
              <dt className="sr-only">Fecha</dt>
              <dd>{longDateLabel(date)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-brand-600" />
              <dt className="sr-only">Horario</dt>
              <dd>
                {slot.start_time} – {endTime} · <span className="font-semibold">{formatMoney(total)}</span>
              </dd>
            </div>
          </dl>
        )}

        {slot && (
          <fieldset className="mt-5">
            <legend className="text-sm font-medium">Duración</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Duración de la reserva">
              {BOOKING_DURATIONS.map((minutes) => {
                const allowed = minutes <= maxDuration;
                const selected = duration === minutes;
                return (
                  <button
                    key={minutes}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!allowed}
                    onClick={() => setDuration(minutes)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-40",
                      selected
                        ? "border-brand-600 bg-brand-50 font-semibold text-brand-900 dark:bg-brand-900/40 dark:text-brand-50"
                        : "border-slate-200 hover:border-brand-400 dark:border-slate-700",
                    )}
                  >
                    {minutes === 60 ? "1 hora" : "2 horas seguidas"}
                    <span className="block text-xs font-normal text-slate-500">
                      {allowed ? formatMoney(Number(court.hourly_rate) * (minutes / 60)) : "No disponible desde este turno"}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Entre partidos se dejan 15 minutos de mantenimiento de la cancha.</p>
          </fieldset>
        )}

        <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
          <Field id="customer_name" label="Nombre y apellido" error={errors.customer_name?.message}>
            <Input
              id="customer_name"
              autoComplete="name"
              placeholder="Carlos Méndez"
              aria-invalid={!!errors.customer_name}
              {...form.register("customer_name")}
            />
          </Field>
          <Field id="customer_phone" label="Teléfono" error={errors.customer_phone?.message}>
            <Input
              id="customer_phone"
              type="tel"
              autoComplete="tel"
              placeholder="+507 6123-4567"
              aria-invalid={!!errors.customer_phone}
              {...form.register("customer_phone")}
            />
          </Field>
          <Field id="customer_email" label="Correo electrónico" error={errors.customer_email?.message}>
            <Input
              id="customer_email"
              type="email"
              autoComplete="email"
              placeholder="carlos@example.com"
              aria-invalid={!!errors.customer_email}
              {...form.register("customer_email")}
            />
          </Field>

          <Button type="submit" size="lg" className="mt-2" disabled={createBooking.isPending}>
            {createBooking.isPending ? <Loader2 className="animate-spin" /> : null}
            {createBooking.isPending ? "Reservando…" : "Reservar ahora"}
          </Button>
          <p className="text-center text-xs text-slate-500">
            Podrás cancelar con tu código hasta 2 horas antes del inicio.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** "18:00" + 120 → "20:00" */
function addMinutes(time: string, minutes: number): string {
  const [hh, mm] = time.split(":").map(Number);
  const total = hh! * 60 + mm! + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
