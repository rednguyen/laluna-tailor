"use client";

import { useState } from "react";
import Modal from "./Modal";
import AppointmentPicker from "./AppointmentPicker";
import { tailorBookingFormFields } from "@/lib/formFields";
import type { Shop } from "@/lib/shops";

type TailorBookingModalProps = {
  shop: Shop;
  onClose: () => void;
};

type Status = "idle" | "submitting" | "success" | "error";

export default function TailorBookingModal({ shop, onClose }: TailorBookingModalProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(tailorBookingFormFields.map((field) => [field.name, ""]))
  );
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.appointmentTime) {
      setErrorMessage("Please choose an appointment time.");
      setStatus("error");
      return;
    }
    setStatus("submitting");
    setErrorMessage(null);

    try {
      const res = await fetch("/api/tailor-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, shopId: shop.id, shopName: shop.name }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong. Please try again.");
      }

      setStatus("success");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <Modal title="You're all set!" onClose={onClose}>
        <p className="text-gray-700">
          Your appointment request for <strong>{shop.name}</strong> has been sent. A confirmation
          has been emailed to <strong>{values.email}</strong>, and our team will follow up shortly.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-lg bg-brand py-2 font-medium text-brand-contrast transition-all duration-150 hover:bg-brand-hover hover:shadow-md active:scale-95"
        >
          Close
        </button>
      </Modal>
    );
  }

  return (
    <Modal title={`Book Now — ${shop.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {tailorBookingFormFields.map((field) =>
          field.type === "appointment" ? (
            <AppointmentPicker
              key={field.name}
              id={field.name}
              value={values[field.name]}
              onChange={(value) => handleChange(field.name, value)}
            />
          ) : (
          <div key={field.name}>
            <label
              htmlFor={field.name}
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              {field.label}
              {field.required && <span className="text-red-500"> *</span>}
            </label>
            {field.type === "textarea" ? (
              <textarea
                id={field.name}
                required={field.required}
                placeholder={field.placeholder}
                value={values[field.name]}
                onChange={(e) => handleChange(field.name, e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand focus:outline-none"
              />
            ) : (
              <input
                id={field.name}
                type={field.type}
                required={field.required}
                placeholder={field.placeholder}
                value={values[field.name]}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand focus:outline-none"
              />
            )}
          </div>
          )
        )}

        {status === "error" && (
          <p className="text-sm text-red-600">{errorMessage}</p>
        )}

        <button
          type="submit"
          disabled={status === "submitting"}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2 font-medium text-brand-contrast transition-all duration-150 hover:bg-brand-hover hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
        >
          {status === "submitting" && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-contrast/30 border-t-brand-contrast" />
          )}
          {status === "submitting" ? "Sending..." : "Book Now"}
        </button>
      </form>
    </Modal>
  );
}
