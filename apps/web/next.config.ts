import type { NextConfig } from "next";

const gatewayTarget =
  process.env.INTERNAL_API_URL || "http://localhost:4000";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "motion", "date-fns"],
  },
  async rewrites() {
    if (process.env.VERCEL && !process.env.INTERNAL_API_URL) {
      return [];
    }
    return [
      { source: "/api/health", destination: `${gatewayTarget}/api/health` },
      { source: "/api/telemetry", destination: `${gatewayTarget}/api/telemetry` },
      { source: "/api/telemetry/:path*", destination: `${gatewayTarget}/api/telemetry/:path*` },
      { source: "/api/relay", destination: `${gatewayTarget}/api/relay` },
      { source: "/api/relay/:path*", destination: `${gatewayTarget}/api/relay/:path*` },
      { source: "/api/devices", destination: `${gatewayTarget}/api/devices` },
      { source: "/api/devices/:path*", destination: `${gatewayTarget}/api/devices/:path*` },
      { source: "/api/activity", destination: `${gatewayTarget}/api/activity` },
      { source: "/api/activity/:path*", destination: `${gatewayTarget}/api/activity/:path*` },
    ];
  },
};

export default nextConfig;
