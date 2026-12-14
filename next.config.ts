import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Local demo database only (see src/lib/db.ts). Kept out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Dev only: lets a phone on the same Wi-Fi (http://192.168.x.x:3000) open the app for testing.
  allowedDevOrigins: ["192.168.*.*"],
  turbopack: { root: __dirname },
};

export default nextConfig;
