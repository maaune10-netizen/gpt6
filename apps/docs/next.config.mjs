/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@ai-experience/core",
    "@ai-experience/react",
    "@ai-experience/primitives",
    "@ai-experience/tokens",
    "@ai-experience/adapters",
  ],
};

export default nextConfig;
