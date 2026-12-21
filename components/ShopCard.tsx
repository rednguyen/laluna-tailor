"use client";

import { useState } from "react";
import Image from "next/image";
import ShopLogo from "./ShopLogo";
import ShopInfoModal from "./ShopInfoModal";
import TailorBookingModal from "./TailorBookingModal";
import { shopTiers, type Shop, type ShopCardVariant } from "@/lib/shops";
import { googleMapsUrl } from "@/lib/googleMaps";

type ShopCardProps = {
  shop: Shop;
  /**
   * "featured": tall full-width card with a gold badge (Our Premium Choice).
   * "medium": shorter full-width card with a silver badge (Highly Recommended).
   * "compact": small card for a 2-column grid (Good Value).
   */
  variant?: ShopCardVariant;
};

export default function ShopCard({ shop, variant = "compact" }: ShopCardProps) {
  const [openModal, setOpenModal] = useState<"info" | "booking" | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);
  const hasCover = !coverFailed;
  const featured = variant === "featured";
  // Full-width layouts ("featured" and "medium") share the hero styling.
  const wide = variant !== "compact";
  const tierIcon = featured ? "✦" : "◆";
  const tierLabel = shopTiers.find((t) => t.id === shop.tier)?.label;

  return (
    <div
      className={`relative flex h-full flex-col items-center overflow-hidden text-center shadow-sm ${
        featured
          ? "min-h-[22rem] justify-end gap-3 rounded-3xl p-6 shadow-lg ring-2 ring-brand/70"
          : wide
            ? "min-h-[17rem] justify-end gap-3 rounded-3xl p-5 shadow-md ring-1 ring-gray-300"
            : "gap-2 rounded-2xl border p-4"
      } ${hasCover ? "border-white/10" : "border-gray-200 bg-white"}`}
    >
      {hasCover && (
        <>
          <Image
            src={shop.coverImage}
            alt=""
            fill
            sizes={wide ? "(min-width: 768px) 736px, 100vw" : "(min-width: 640px) 360px, 50vw"}
            className="object-cover"
            onError={() => setCoverFailed(true)}
          />
          <div
            className={`absolute inset-0 bg-gradient-to-b ${
              wide ? "from-black/10 via-black/35 to-black/85" : "from-black/30 via-black/50 to-black/75"
            }`}
          />
        </>
      )}

      <div className={`relative z-10 flex w-full flex-1 flex-col items-center ${wide ? "justify-end gap-3" : "gap-2"}`}>
        {wide && tierLabel && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider shadow ${
              featured ? "bg-brand text-brand-contrast" : "bg-gradient-to-b from-white to-gray-200 text-gray-700"
            }`}
          >
            {tierIcon} {tierLabel}
          </span>
        )}
        <div className={`rounded-full shadow-md ${featured ? "ring-4 ring-brand" : wide ? "ring-4 ring-gray-200" : "ring-2 ring-white"}`}>
          <ShopLogo src={shop.logo} name={shop.name} size={featured ? 80 : wide ? 68 : 52} />
        </div>
        <h3
          className={`font-semibold ${featured ? "text-xl" : wide ? "text-lg" : "text-sm leading-snug"} ${
            hasCover ? "text-white" : "text-gray-900"
          }`}
        >
          {shop.name}
        </h3>

        <a
          href={googleMapsUrl(shop.address)}
          target="_blank"
          rel="noopener noreferrer"
          title={shop.address}
          className={`underline decoration-1 underline-offset-2 ${
            wide ? "text-sm" : "line-clamp-2 text-xs leading-snug"
          } ${hasCover ? "text-white/80 hover:text-white" : "text-gray-500 hover:text-brand-dark"}`}
        >
          {shop.address}
        </a>

        <div className={`mt-auto flex w-full gap-2 pt-2 ${wide ? "" : "flex-col"}`}>
          <button
            type="button"
            onClick={() => setOpenModal("info")}
            className={`rounded-lg border font-medium transition-all duration-150 active:scale-95 ${
              wide ? "order-1 flex-1 py-2 text-sm" : "order-2 py-1.5 text-xs"
            } ${
              hasCover
                ? "border-white text-white hover:bg-white/10 hover:shadow-sm"
                : "border-brand-dark text-brand-dark hover:bg-brand-tint/40 hover:shadow-sm"
            }`}
          >
            More Info
          </button>
          <button
            type="button"
            onClick={() => setOpenModal("booking")}
            className={`rounded-lg bg-brand font-medium text-brand-contrast transition-all duration-150 hover:bg-brand-hover hover:shadow-md active:scale-95 ${
              wide ? "order-2 flex-1 py-2 text-sm" : "order-1 py-2 text-sm"
            }`}
          >
            Book Now
          </button>
        </div>
      </div>

      {openModal === "info" && (
        <ShopInfoModal shop={shop} onClose={() => setOpenModal(null)} />
      )}
      {openModal === "booking" && (
        <TailorBookingModal shop={shop} onClose={() => setOpenModal(null)} />
      )}
    </div>
  );
}
