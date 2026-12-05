import { useState } from "react";
import { getErrorMessage } from "../../shared/api/errors";
import { Alert } from "../../shared/components/Alert";
import { Loader } from "../../shared/components/Loader";
import {
  addDaysToKey,
  formatDayLabel,
  firstBookableWeekKey,
  toClinicTime,
  todayClinicKey,
} from "../../shared/utils/clinicTime";
import { useGetAvailabilityQuery } from "./appointmentsApi";

const DAYS_PER_WEEK = 7;
const MAX_WEEKS_AHEAD = 4;

export function AvailabilityCalendar() {
  const currentWeek = firstBookableWeekKey(todayClinicKey());
  const [weekOffset, setWeekOffset] = useState(0);
  const from = addDaysToKey(currentWeek, weekOffset * DAYS_PER_WEEK);
  const { data, isLoading, isFetching, error } = useGetAvailabilityQuery({ from, days: DAYS_PER_WEEK });
  const workingDays = data?.days.filter((day) => day.slots.length > 0) ?? [];

  return (
    <section className="availability" aria-labelledby="availability-title">
      <div className="section-header">
        <div>
          <h2 id="availability-title">Turnos disponibles</h2>
          <p className="muted">Lunes a viernes de 9 a 18 hs. Para reservar, comunicate con el consultorio.</p>
        </div>
        <div className="week-nav">
          <button
            type="button"
            className="button button-ghost button-small"
            disabled={weekOffset === 0}
            onClick={() => setWeekOffset((offset) => offset - 1)}
          >
            ← Semana anterior
          </button>
          <button
            type="button"
            className="button button-ghost button-small"
            disabled={weekOffset >= MAX_WEEKS_AHEAD}
            onClick={() => setWeekOffset((offset) => offset + 1)}
          >
            Semana siguiente →
          </button>
        </div>
      </div>

      {isLoading && <Loader />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}

      <div className={`week-grid ${isFetching ? "is-fetching" : ""}`}>
        {workingDays.map((day) => {
          const freeSlots = day.slots.filter((slot) => slot.available).length;
          return (
            <div key={day.date} className="day-column">
              <h3>{formatDayLabel(day.date)}</h3>
              <p className="muted day-summary">
                {freeSlots === 0 ? "Sin turnos libres" : `${freeSlots} libre${freeSlots === 1 ? "" : "s"}`}
              </p>
              <ul>
                {day.slots.map((slot) => (
                  <li key={slot.startsAt} className={`slot ${slot.available ? "slot-free" : "slot-busy"}`}>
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
}
