import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
