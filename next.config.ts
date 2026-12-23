import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: lets a phone on the same Wi-Fi open `npm run dev` at http://<this PC's IP>:3000.
  // Without it Next blocks the page's scripts from other devices, so buttons don't work.
  // Update the IP if your PC's local address changes (ipconfig → IPv4 Address).
  allowedDevOrigins: ["192.168.1.67"],

  async redirects() {
    return [
      // The combo package section isn't ready, so the homepage (a picker between
      // tailor and combo) sends guests straight to the tailor shops for now.
      // Temporary (307), so browsers don't cache it: delete this to bring the homepage back.
      { source: "/", destination: "/tailor", permanent: false },
    ];
  },
};

export default nextConfig;
