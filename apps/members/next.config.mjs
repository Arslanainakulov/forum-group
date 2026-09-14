/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
    outputFileTracingIncludes: {
      "/*": ["./server/reports/fonts/Manrope-Regular.ttf"],
    },
  },
  transpilePackages: ["@forum-group/brand"],
};

export default nextConfig;
