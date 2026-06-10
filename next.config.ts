import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'cdn.sanity.io' },
      { protocol: 'https', hostname: 'www.leagueoflegends.com' },
      { protocol: 'https', hostname: 'teamfighttactics.leagueoflegends.com' },
      { protocol: 'https', hostname: 'www.riotgames.com' },
    ],
  },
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
