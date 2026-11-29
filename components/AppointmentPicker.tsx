"use client";

import { useState } from "react";
import {
  bookableDateRange,
  joinAppointment,
  slotsForDate,
  splitAppointment,
} from "@/lib/appointment";

type AppointmentPickerProps = {
  id: string;
  /** "YYYY-MM-DDTHH:mm", or "" until both a date and a time are chosen. */
  value: string;
  onChange: (value: string) => void;
};

// Date (the phone's own date picker) + a grid of time slots. Only future slots within opening
// hours are offered; the rules live in lib/appointment.ts.
export default function AppointmentPicker({ id, value, onChange }: AppointmentPickerProps) {
  const [range] = useState(() => bookableDateRange());
  const [date, setDate] = useState(() => splitAppointment(value).date);
  const time = splitAppointment(value).time;
  const slots = date ? slotsForDate(date) : [];

  const handleDateChange = (newDate: string) => {
    setDate(newDate);
    // Keep the chosen time if it's still available on the new day.
    onChange(slotsForDate(newDate).includes(time) ? joinAppointment(newDate, time) : "");
  };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
          Appointment Date<span className="text-red-500"> *</span>
        </label>
        <input
          id={id}
          type="date"
          required
          min={range.min}
          max={range.max}
          value={date}
          onChange={(e) => handleDateChange(e.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand focus:outline-none"
        />
      </div>

      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-gray-700">
          Appointment Time<span className="text-red-500"> *</span>
        </legend>
        {!date ? (
          <p className="text-sm text-gray-500">Choose a date to see available times.</p>
        ) : slots.length === 0 ? (
          <p className="text-sm text-gray-500">
            No times available on this day. Please choose another date.
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {slots.map((slot) => {
              const selected = slot === time;
              return (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange(joinAppointment(date, slot))}
                  className={`rounded-lg border py-2 text-sm font-medium transition-all duration-150 active:scale-95 ${
                    selected
                      ? "border-brand bg-brand text-brand-contrast shadow-sm"
                      : "border-gray-300 bg-white text-gray-700 hover:border-brand hover:bg-brand-tint/40"
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        )}
      </fieldset>
    </div>
  );
}
