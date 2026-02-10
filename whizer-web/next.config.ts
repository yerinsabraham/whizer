import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',           // Static export for Firebase Hosting
  images: { unoptimized: true }, // Required for static export
  trailingSlash: true,        // Firebase expects trailing slashes
  basePath: '',               // No base path needed for Firebase
  distDir: 'out',             // Output directory for static files
};

export default nextConfig;
