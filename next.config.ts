import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  experimental: { turbopackPluginRuntimeStrategy: 'workerThreads' },
};
export default config;
