import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  serverExternalPackages: ["@napi-rs/canvas", "pdfjs-dist", "tesseract.js"],
  async headers() {
    const noStore = [
      { key: "Cache-Control", value: "no-store, private" },
      { key: "Pragma", value: "no-cache" },
    ];
    return [
      { source: "/doctor/:path*", headers: noStore },
      { source: "/owner/:path*", headers: noStore },
      { source: "/patient/:path*", headers: noStore },
    ];
  },
};

export default nextConfig;
