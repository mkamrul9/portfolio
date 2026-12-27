import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  // Links to the previous résumé that are already out in the world.
  async redirects() {
    return [
      {
        source: "/Resumemarch.pdf",
        destination: "/Kamrul-Islam-Resume.pdf",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
