import Image from "next/image";

/**
 * Bottom-of-page Hoi An riverside photo, as on the printed shopping guide:
 * the page's cream background fades into the sunset sky.
 */
export default function RiverScene() {
  return (
    <div aria-hidden="true" className="relative mt-10 h-56 w-full overflow-hidden sm:h-72">
      <Image
        src="/hoi-an-river.jpg"
        alt=""
        fill
        sizes="100vw"
        className="object-cover object-[center_60%]"
      />
      <div className="absolute inset-x-0 top-0 h-3/5 bg-gradient-to-b from-brand-50 via-brand-50/70 to-transparent" />
    </div>
  );
}
