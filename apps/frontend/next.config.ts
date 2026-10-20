import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
