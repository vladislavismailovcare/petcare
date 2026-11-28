import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // фото к отметке на карте сжимается в браузере до ~400 КБ; запас на остальные поля формы
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  webpack(config, { dev }) {
    // the SQLite file changes on every form; without this the dev server reloads mid-request
    if (dev) config.watchOptions = { ...config.watchOptions, ignored: /[\\/](node_modules|\.git|\.next)[\\/]|\.db(-journal|-wal|-shm)?$/ };
    return config;
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
