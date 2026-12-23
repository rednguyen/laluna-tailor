import type { Metadata } from "next";
import ShopCard from "@/components/ShopCard";
import DesignStudio from "@/components/DesignStudio";
import { shops, shopTiers } from "@/lib/shops";

export const metadata: Metadata = {
  title: "Tailor Services | Laluna Hoi An Riverside Hotel & Spa",
  description: "Book an appointment with Hoi An tailor shops recommended by our hotel.",
};

export default function TailorPage() {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <DesignStudio />

      <header className="mb-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-dark">
          Tailoring in Hoi An
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-brand-contrast sm:text-3xl">
          Our Recommended Tailor Shops
        </h2>
        <div aria-hidden="true" className="mx-auto mt-3 flex items-center justify-center gap-2">
          <span className="h-px w-10 bg-brand/60" />
          <span className="text-sm text-brand">✦</span>
          <span className="h-px w-10 bg-brand/60" />
        </div>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-tint px-5 py-2 text-base font-semibold text-brand-contrast shadow-sm sm:text-lg">
          Book your appointment below
          <span aria-hidden="true" className="text-brand-dark">↓</span>
        </p>
      </header>

      <div className="flex flex-col gap-10">
        {shopTiers.map((tier) => {
          const tierShops = shops.filter((shop) => shop.tier === tier.id);
          if (tierShops.length === 0) return null;
          const variant = tier.variant;
          const featured = variant === "featured";

          return (
            <section key={tier.id} aria-labelledby={`tier-${tier.id}`}>
              <div className="mb-4 flex items-center gap-3">
                <h2
                  id={`tier-${tier.id}`}
                  className={`text-sm font-semibold uppercase tracking-[0.2em] ${
                    featured ? "text-brand-dark" : "text-gray-700"
                  }`}
                >
                  <span aria-hidden="true" className={featured ? "text-brand" : "text-gray-400"}>
                    {tier.icon}
                  </span>{" "}
                  {tier.label}
                </h2>
                <div className={`h-px flex-1 ${featured ? "bg-brand/50" : "bg-gray-200"}`} />
              </div>

              {/* Featured cards are full width, medium cards a bit narrower and centred,
                  compact cards two per row, or a bit wider and centred when a tier has only one shop. */}
              <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
                {tierShops.map((shop) => (
                  <div
                    key={shop.id}
                    className={
                      variant === "compact"
                        ? tierShops.length === 1
                          ? "w-[70%] sm:w-[65%]"
                          : "w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.5rem)]"
                        : variant === "medium"
                          ? "w-[92%] sm:w-[85%]"
                          : "w-full"
                    }
                  >
                    <ShopCard shop={shop} variant={variant} />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
