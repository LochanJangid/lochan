/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  swcMinify: true,
  compress: true,
  poweredByHeader: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  webpack: (config, { dev }) => {
    if (dev) {
      const existingIgnored = Array.isArray(config.watchOptions?.ignored)
        ? config.watchOptions.ignored
        : [];
      config.watchOptions = {
        ...config.watchOptions,
        poll: 1000,
        aggregateTimeout: 300,
        ignored: Array.from(
          new Set([
            ...existingIgnored,
            "**/.git/**",
            "**/.next/**",
            "**/.next-verify/**",
            "**/node_modules/**",
            "**/data/**",
          ])
        ),
      };
    }
    return config;
  },
};

module.exports = nextConfig;
