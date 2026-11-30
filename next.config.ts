import type { NextConfig } from "next";
import { securityHeaders } from "./src/server/security-headers";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Standard routes, no version numbers: the story is /story, the board is /schedule, /people
  // and /requests, and / is the landing page with the decisions. Every old link still lands.
  redirects() {
    const to = (source: string, destination: string) => ({ source, destination, permanent: false });
    return [
      to("/v6", "/story"),
      to("/v5", "/story"),
      to("/v4", "/story"),
      to("/v4/:path*", "/story"),
      to("/v3", "/story"),
      to("/v3/:path*", "/:path*"),
      to("/v2", "/story"),
      to("/v2/:path*", "/:path*"),
      to("/board", "/schedule"),
      to("/system", "/"),
      to("/decisions", "/"),
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
