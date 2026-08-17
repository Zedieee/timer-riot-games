import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'cdn.sanity.io' },
      { protocol: 'https', hostname: 'endofseasontracker.com' },
      { protocol: 'https', hostname: 'www.leagueoflegends.com' },
      { protocol: 'https', hostname: 'teamfighttactics.leagueoflegends.com' },
      { protocol: 'https', hostname: 'www.riotgames.com' },
      { protocol: 'https', hostname: 'merch.riotgames.com' },
      { protocol: 'https', hostname: 'cdn.shopify.com' },
      { protocol: 'https', hostname: 'images.contentstack.io' },
    ],
  },
  async redirects() {
    return [
      {
        source: "/tools/decay-tracker",
        destination: "/lol-decay-calculator",
        permanent: true,
      },
      {
        source: "/tools/games-calculator",
        destination: "/tools/rank-calculator",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
