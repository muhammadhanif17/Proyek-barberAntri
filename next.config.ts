import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Matikan pembuatan file instruksi otomatis dari Next.js saat `npm run dev`.
  agentRules: false,
  partialPrefetching: true,
  images: {
    // Foto barbershop disimpan di Supabase Storage (bucket publik).
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
