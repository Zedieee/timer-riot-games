import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/tools/decay-tracker",
        destination: "/lol-decay-calculator",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
