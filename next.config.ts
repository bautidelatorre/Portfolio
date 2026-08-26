import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      // Serve the static workout app (public/gym.html) at the clean /gym URL
      { source: "/gym", destination: "/gym.html" },
    ];
  },
};

export default nextConfig;
