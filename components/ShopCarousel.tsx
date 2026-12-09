"use client";

import { useRef, useState } from "react";
import ShopCard from "./ShopCard";
import type { Shop } from "@/lib/shops";

/** Swipeable row of featured shop cards with dot indicators. */
export default function ShopCarousel({ shops }: { shops: Shop[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  function slides() {
    return Array.from(trackRef.current?.children ?? []) as HTMLElement[];
  }

  // The active slide is the one whose left edge is closest to the track's scroll position.
  function handleScroll() {
    const track = trackRef.current;
    if (!track) return;
    const offsets = slides().map((el) => Math.abs(el.offsetLeft - track.offsetLeft - track.scrollLeft));
    setActive(offsets.indexOf(Math.min(...offsets)));
  }

  function goTo(index: number) {
    const track = trackRef.current;
    const slide = slides()[index];
    if (!track || !slide) return;
    track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: "smooth" });
  }

  return (
    <div>
      <ul
        ref={trackRef}
        onScroll={handleScroll}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2"
      >
        {shops.map((shop) => (
          <li key={shop.id} className="w-[85%] shrink-0 snap-start sm:w-[60%]">
            <ShopCard shop={shop} variant="featured" />
          </li>
        ))}
      </ul>

      {shops.length > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {shops.map((shop, i) => (
            <button
              key={shop.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show ${shop.name}`}
              aria-current={i === active}
              className={`h-2 rounded-full transition-all duration-200 ${
                i === active ? "w-6 bg-brand" : "w-2 bg-gray-300 hover:bg-gray-400"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
