"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import DesignRequestModal from "./DesignRequestModal";
import GarmentPreview from "./GarmentPreview";
import {
  defaultDesign,
  designImagePath,
  designLabel,
  designPhotoPath,
  garments,
  resolveDesign,
  wornPhoto,
  type Design,
  type ResolvedDesign,
} from "@/lib/designStudio";

type View = "mannequin" | "worn";

export default function DesignStudio() {
  const [design, setDesign] = useState<Design>(() => defaultDesign());
  const [view, setView] = useState<View>("mannequin");
  const [sending, setSending] = useState(false);
  // The catalog always contains the ids set below, so this never falls back in practice.
  const resolved = useMemo<ResolvedDesign>(
    () => resolveDesign(design) ?? resolveDesign(defaultDesign())!,
    [design]
  );
  const { garment, style } = resolved;
  const worn = wornPhoto(resolved);
  const showWorn = view === "worn" && worn !== null;

  // Load every colour of this style (and its worn photo) in the background, so switching
  // colours or views is instant instead of blinking while the next picture downloads.
  useEffect(() => {
    const sources = garment.colors
      .map((color) => designPhotoPath({ garment, style, color }))
      .concat(garment.colors.map((color) => wornPhoto({ garment, style, color })?.src ?? null));
    for (const src of sources) {
      if (src) new window.Image().src = src;
    }
  }, [garment, style]);

  return (
    <section
      aria-labelledby="design-studio-title"
      className="mb-10 rounded-3xl bg-white p-5 shadow-md ring-1 ring-brand/40 sm:p-6"
    >
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-dark">
          ✦ Design Studio
        </p>
        <h2
          id="design-studio-title"
          className="mt-1 text-2xl font-semibold text-brand-contrast sm:text-3xl"
        >
          Design Your Outfit
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Pick a garment, a style and a colour, then send your design to one of our tailors.
        </p>
      </div>

      {/* Garment */}
      <div role="tablist" aria-label="Garment" className="mt-5 grid grid-cols-4 gap-2">
        {garments.map((g) => {
          const selected = g.id === garment.id;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setDesign(defaultDesign(g))}
              className={`rounded-xl px-2 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-95 ${
                selected
                  ? "bg-brand text-brand-contrast shadow-md"
                  : "bg-white text-gray-800 ring-1 ring-gray-300 hover:bg-brand-50 hover:ring-brand"
              }`}
            >
              {g.name}
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:items-start">
        {/* Preview */}
        <div className="mx-auto flex w-full max-w-xs flex-col items-center sm:max-w-none">
          <div className="relative w-full overflow-hidden rounded-2xl bg-brand-50 ring-1 ring-brand-tint">
            {showWorn ? (
              <Image
                src={worn.src}
                alt={`${style.name} ${garment.name} worn by a model, shown in ${worn.color.name}`}
                width={750}
                height={1200}
                sizes="(min-width: 640px) 320px, 80vw"
                unoptimized
                className="h-auto w-full"
              />
            ) : (
              <GarmentPreview design={resolved} sizes="(min-width: 640px) 320px, 80vw" />
            )}

            {worn && (
              <div
                role="group"
                aria-label="Picture"
                className="absolute inset-x-0 top-2 flex justify-center"
              >
                <div className="flex rounded-full bg-white/90 p-0.5 text-xs font-semibold shadow ring-1 ring-black/5 backdrop-blur">
                  {(["mannequin", "worn"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={view === v}
                      onClick={() => setView(v)}
                      className={`rounded-full px-3 py-1 transition-colors duration-150 ${
                        view === v ? "bg-brand-contrast text-white" : "text-gray-700 hover:text-brand-dark"
                      }`}
                    >
                      {v === "mannequin" ? "Your colour" : "See it worn"}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p className="mt-2 text-center text-sm font-semibold text-brand-contrast" aria-live="polite">
            {designLabel(resolved)}
          </p>
          <p className="mt-0.5 text-center text-xs text-gray-500">
            {showWorn && worn.color.id !== resolved.color.id
              ? `Worn photo shown in ${worn.color.name}. `
              : ""}
            Illustration only: your tailor will show you real fabrics.
          </p>
        </div>

        <div className="flex flex-col gap-5">
          {/* Style */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-gray-700">Style</legend>
            <div className="flex flex-wrap gap-2">
              {garment.styles.map((s) => {
                const selected = s.id === style.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDesign((d) => ({ ...d, style: s.id }))}
                    className={`rounded-full px-3.5 py-1.5 text-sm transition-all duration-150 active:scale-95 ${
                      selected
                        ? "bg-brand-contrast font-semibold text-white"
                        : "bg-white text-gray-700 ring-1 ring-gray-300 hover:ring-brand"
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Colour */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-gray-700">
              Colour: <span className="font-semibold text-brand-contrast">{resolved.color.name}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {garment.colors.map((c) => {
                const selected = c.id === resolved.color.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={c.name}
                    title={c.name}
                    onClick={() => {
                      setDesign((d) => ({ ...d, color: c.id }));
                      setView("mannequin"); // show the colour they just picked
                    }}
                    style={{ backgroundColor: c.hex }}
                    className={`h-8 w-8 rounded-full border border-black/15 transition-all duration-150 active:scale-90 ${
                      selected ? "ring-2 ring-brand-dark ring-offset-2" : "hover:scale-110"
                    }`}
                  />
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setSending(true)}
              className="flex-1 rounded-lg bg-brand py-2.5 text-sm font-semibold text-brand-contrast transition-all duration-150 hover:bg-brand-hover hover:shadow-md active:scale-95"
            >
              Send this design to a tailor
            </button>
            <a
              href={designImagePath(design)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-brand-dark px-4 py-2.5 text-center text-sm font-medium text-brand-dark transition-all duration-150 hover:bg-brand-tint/40 active:scale-95"
            >
              Save image
            </a>
          </div>
        </div>
      </div>

      {sending && <DesignRequestModal design={design} onClose={() => setSending(false)} />}
    </section>
  );
}
