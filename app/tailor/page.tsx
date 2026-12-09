import type { Metadata } from "next";
import ShopCard from "@/components/ShopCard";
import ShopCarousel from "@/components/ShopCarousel";
import { shops, shopTiers } from "@/lib/shops";

export const metadata: Metadata = {
  title: "Tailor Services | Laluna Hoi An Riverside Hotel & Spa",
  description: "Book an appointment with our partner tailor shops in Hoi An.",
};

const tierIcons: Record<string, string> = { luxury: "✦", premium: "◆", value: "●" };

export default function TailorPage() {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <p className="mb-6 text-center text-sm text-gray-600">
        Our recommended tailor shops — book your appointment below
      </p>

      <div className="flex flex-col gap-10">
        {shopTiers.map((tier) => {
          const tierShops = shops.filter((shop) => shop.tier === tier.id);
          if (tierShops.length === 0) return null;
          const featured = tier.id === "luxury";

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

              {featured ? (
                <ShopCarousel shops={tierShops} />
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {tierShops.map((shop) => (
                    <ShopCard key={shop.id} shop={shop} variant="compact" />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
