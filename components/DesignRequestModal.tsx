"use client";

import { useState } from "react";
import Modal from "./Modal";
import GarmentPreview from "./GarmentPreview";
import { designRequestFormFields } from "@/lib/formFields";
import { shops, shopTiers } from "@/lib/shops";
import { designLabel, resolveDesign, type Design } from "@/lib/designStudio";

type DesignRequestModalProps = {
  design: Design;
  onClose: () => void;
};

// Shops in the order the tailor page lists them (by tier).
const shopsByTier = shopTiers.flatMap((tier) => shops.filter((s) => s.tier === tier.id));

type Status = "idle" | "submitting" | "success" | "error";

/**
 * "Send this design to a tailor": the guest picks one or more shops and sends the design as a
 * reference, with no appointment. Each shop gets it in Zalo; the guest gets one email per shop.
 */
export default function DesignRequestModal({ design, onClose }: DesignRequestModalProps) {
  const resolved = resolveDesign(design);
  const [shopIds, setShopIds] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(designRequestFormFields.map((field) => [field.name, ""]))
  );
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Kept in tier order, whatever order they were ticked in.
  const chosenShops = shopsByTier.filter((s) => shopIds.includes(s.id));

  const toggleShop = (id: string) =>
    setShopIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (shopIds.length === 0) {
      setErrorMessage("Please choose at least one tailor shop.");
      setStatus("error");
      return;
    }
    setStatus("submitting");
    setErrorMessage(null);

    try {
      const res = await fetch("/api/design-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, shopIds: chosenShops.map((s) => s.id), design }),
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
    const names = chosenShops.map((s) => s.name);
    const list =
      names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
    return (
      <Modal title="Design sent!" onClose={onClose}>
        <p className="text-gray-700">
          Your design has been sent to <strong>{list}</strong>.{" "}
          {names.length > 1 ? "A confirmation for each shop has" : "A confirmation has"} been
          emailed to <strong>{values.email}</strong>. When you&apos;re ready, book a fitting with
          any shop below.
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
    <Modal title="Send Your Design to Tailors" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {resolved && (
          <div className="flex items-center gap-3 rounded-xl bg-brand-50 p-3 ring-1 ring-brand-tint">
            <div className="w-16 shrink-0 overflow-hidden rounded-lg">
              <GarmentPreview design={resolved} sizes="64px" />
            </div>
            <div className="text-sm">
              <p className="text-gray-500">Your design</p>
              <p className="font-semibold text-brand-contrast">{designLabel(resolved)}</p>
            </div>
          </div>
        )}

        <fieldset>
          <legend className="mb-1 block text-sm font-medium text-gray-700">
            Tailor Shops<span className="text-red-500"> *</span>
          </legend>
          <p className="mb-2 text-xs text-gray-500">
            Pick one or more. Each shop gets your design to look at; no appointment is booked.
          </p>
          <div className="space-y-1.5">
            {shopsByTier.map((s) => {
              const checked = shopIds.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm ring-1 transition-colors duration-150 ${
                    checked ? "bg-brand-50 ring-brand" : "bg-white ring-gray-300 hover:ring-brand"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleShop(s.id)}
                    className="h-4 w-4 accent-brand-dark"
                  />
                  <span className="text-gray-900">{s.name}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {designRequestFormFields.map((field) => (
          <div key={field.name}>
            <label htmlFor={field.name} className="mb-1 block text-sm font-medium text-gray-700">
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
        ))}

        {status === "error" && <p className="text-sm text-red-600">{errorMessage}</p>}

        <button
          type="submit"
          disabled={status === "submitting"}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2 font-medium text-brand-contrast transition-all duration-150 hover:bg-brand-hover hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
        >
          {status === "submitting" && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-contrast/30 border-t-brand-contrast" />
          )}
          {status === "submitting"
            ? "Sending..."
            : shopIds.length > 1
              ? `Send Design to ${shopIds.length} Shops`
              : "Send Design"}
        </button>
      </form>
    </Modal>
  );
}
