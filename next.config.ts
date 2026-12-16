import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Jaga @libsql/client sebagai dependency Node eksternal agar tidak dibundle ulang oleh bundler Next.js
  serverExternalPackages: ["@libsql/client"],
};

export default nextConfig;
