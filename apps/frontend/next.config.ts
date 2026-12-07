import type { NextConfig } from "next";

// URL de l'API NestJS, lue au build (sur Vercel : variable API_URL)
const apiUrl = process.env.API_URL ?? "http://localhost:3001";

const nextConfig: NextConfig = {
  // Proxy : /backend/* est relayé vers l'API. Le cookie httpOnly est posé sur
  // le domaine du front, ce qui évite les cookies tiers bloqués par les
  // navigateurs quand front et API sont sur deux domaines différents.
  rewrites() {
    return [{ source: "/backend/:path*", destination: `${apiUrl}/:path*` }];
  },
  redirects() {
    return [
      // Ancien nom de la page des campagnes : garde les liens et favoris
      // existants (la query string est conservée)
      {
        source: "/campaign-announcement/:path*",
        destination: "/campaign-opened/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
