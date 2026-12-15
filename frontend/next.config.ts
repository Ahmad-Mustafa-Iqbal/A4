import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // socket.io-client is used only in the Node.js SSE bridge route. Keeping it
  // external stops Next.js from bundling its browser build into the server.
  serverExternalPackages: ['socket.io-client'],
};

export default nextConfig;
