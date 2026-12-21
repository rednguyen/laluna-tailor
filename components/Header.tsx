import HotelLogo from "./HotelLogo";

export default function Header() {
  return (
    <header className="px-6 pt-8 pb-2 text-center">
      <HotelLogo />
      {/* Only the logo shows; the name stays for screen readers and search engines. */}
      <h1 className="sr-only">Laluna Hoi An Riverside Hotel &amp; Spa</h1>
    </header>
  );
}
