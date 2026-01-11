import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
        pathname: '/uploads/**',
      },
    ],
  },
  // Turbopack configuration for Next.js 16
  turbopack: {},
  // Keep webpack config for when using --webpack flag
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push({
        'better-sqlite3': 'commonjs better-sqlite3',
        'sharp': 'commonjs sharp',
      });
    }
    return config;
  },
};

export default nextConfig;
