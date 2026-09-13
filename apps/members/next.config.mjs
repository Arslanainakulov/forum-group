/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  transpilePackages: ["@forum-group/brand"],
};

export default nextConfig;
