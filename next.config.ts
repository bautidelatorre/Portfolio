import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 95],
    // Project images are proxied through the optimizer so the WebGL carousel
    // can read them same-origin.
    remotePatterns: [
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "**.behance.net" },
    ],
  },
  async rewrites() {
    return [
      // Serve the static workout app (public/gym.html) at the clean /gym URL
      { source: "/gym", destination: "/gym.html" },
    ];
  },
};

export default nextConfig;
