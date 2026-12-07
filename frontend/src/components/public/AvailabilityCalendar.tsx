import { useState } from "react";
import { errorMessage } from "../../lib/api";
import {
  addDaysToKey,
  firstBookableWeekKey,
  formatDayLabel,
  toClinicTime,
  todayClinicKey,
} from "../../lib/clinic-time";
import { useGetAvailabilityQuery } from "../../store/appointmentsApi";
import { Alert } from "../ui/Alert";
import { Loader } from "../ui/Loader";

const DAYS_PER_WEEK = 7;
const MAX_WEEKS_AHEAD = 4;

// Calendario publico: solo dice si cada franja esta libre u ocupada, nunca de quien es el turno.
export const AvailabilityCalendar = () => {
  const currentWeek = firstBookableWeekKey(todayClinicKey());
  const [weekOffset, setWeekOffset] = useState(0);
  const from = addDaysToKey(currentWeek, weekOffset * DAYS_PER_WEEK);
  const { data, isLoading, isFetching, error } = useGetAvailabilityQuery({
    from,
    days: DAYS_PER_WEEK,
  });
  const workingDays = data?.days.filter((day) => day.slots.length > 0) ?? [];

  return (
    <section className="flex flex-col gap-6" aria-labelledby="availability-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="availability-title" className="font-display text-2xl font-bold text-slate-900">
            Turnos disponibles
          </h2>
          <p className="text-slate-500">
            Lunes a viernes de 9 a 18 hs. Para reservar, comunicate con el consultorio.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={weekOffset === 0}
            onClick={() => setWeekOffset((offset) => offset - 1)}
          >
            ← Semana anterior
          </button>
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={weekOffset >= MAX_WEEKS_AHEAD}
            onClick={() => setWeekOffset((offset) => offset + 1)}
          >
            Semana siguiente →
          </button>
        </div>
      </div>

      {isLoading && <Loader />}
      {error && <Alert>{errorMessage(error)}</Alert>}

      <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-5 ${isFetching ? "opacity-60" : ""}`}>
        {workingDays.map((day) => {
          const freeSlots = day.slots.filter((slot) => slot.available).length;
          return (
            <div key={day.date} className="flex flex-col gap-3 card p-4">
              <div>
                <h3 className="font-semibold text-slate-900 first-letter:uppercase">
                  {formatDayLabel(day.date)}
                </h3>
                <p className="text-xs text-slate-500">
                  {freeSlots === 0
                    ? "Sin turnos libres"
                    : `${freeSlots} libre${freeSlots === 1 ? "" : "s"}`}
                </p>
              </div>
              <ul className="flex flex-col gap-1.5">
                {day.slots.map((slot) => (
                  <li
                    key={slot.startsAt}
                    className={`flex justify-between rounded-md px-2.5 py-1.5 text-xs ${
                      slot.available
                        ? "bg-teal-50 font-medium text-teal-800"
                        : "bg-slate-100 text-slate-400 line-through"
                    }`}
                  >
                    <span>{toClinicTime(slot.startsAt)}</span>
                    <span>{slot.available ? "Libre" : "No disponible"}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
};
