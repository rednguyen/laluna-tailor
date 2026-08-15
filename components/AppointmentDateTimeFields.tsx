"use client";

import { timeSlots, formatTimeLabel, getMinDate } from "@/lib/timeSlots";

type AppointmentDateTimeFieldsProps = {
  idPrefix: string;
  label: string;
  dateValue: string;
  timeValue: string;
  onDateChange: (value: string) => void;
  onTimeChange: (value: string) => void;
  required?: boolean;
};

export default function AppointmentDateTimeFields({
  idPrefix,
  label,
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  required = true,
}: AppointmentDateTimeFieldsProps) {
  const dateId = `${idPrefix}-date`;
  const timeId = `${idPrefix}-time`;

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-gray-700">{label}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={dateId} className="mb-1 block text-xs text-gray-500">
            Date<span className="text-red-500"> *</span>
          </label>
          <input
            id={dateId}
            type="date"
            required={required}
            min={getMinDate()}
            value={dateValue}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor={timeId} className="mb-1 block text-xs text-gray-500">
            Time<span className="text-red-500"> *</span>
          </label>
          <select
            id={timeId}
            required={required}
            value={timeValue}
            onChange={(e) => onTimeChange(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand focus:outline-none"
          >
            <option value="" disabled>
              Select a time
            </option>
            {timeSlots.map((slot) => (
              <option key={slot} value={slot}>
                {formatTimeLabel(slot)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
