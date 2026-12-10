import type { Metadata } from "next";
import ShopCard from "@/components/ShopCard";
import { shops, shopTiers } from "@/lib/shops";

export const metadata: Metadata = {
  title: "Tailor Services | Laluna Hoi An Riverside Hotel & Spa",
  description: "Book an appointment with our partner tailor shops in Hoi An.",
};

const tierIcons: Record<string, string> = { luxury: "✦", premium: "◆", value: "●" };

export default function TailorPage() {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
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
        <p className="mt-3 text-sm text-gray-600">Book your appointment below</p>
      </header>

      <div className="flex flex-col gap-10">
        {shopTiers.map((tier) => {
          const tierShops = shops.filter((shop) => shop.tier === tier.id);
          if (tierShops.length === 0) return null;
          const featured = tier.id === "luxury";
          const variant = featured ? "featured" : tier.id === "premium" ? "medium" : "compact";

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
                    {tierIcons[tier.id]}
                  </span>{" "}
                  {tier.label}
                </h2>
                <div className={`h-px flex-1 ${featured ? "bg-brand/50" : "bg-gray-200"}`} />
              </div>

              {/* Compact cards sit two per row; a card left on its own is centred. */}
              <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
                {tierShops.map((shop) => (
                  <div
                    key={shop.id}
                    className={variant === "compact" ? "w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.5rem)]" : "w-full"}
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
