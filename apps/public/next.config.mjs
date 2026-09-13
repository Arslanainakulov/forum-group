/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const origin = process.env.CONTRACTS_BACKEND_ORIGIN;
    return origin ? [{ source: "/api/contracts/:path*", destination: `${origin}/api/contracts/:path*` }] : [];
  },
  transpilePackages: ["@forum-group/brand"],
};

export default nextConfig;
