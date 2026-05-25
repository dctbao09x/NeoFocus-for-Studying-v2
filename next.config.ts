import type { NextConfig } from 'next';

const githubPagesBasePath =
  process.env.GITHUB_PAGES === 'true' ? '/NeoFocus-for-Studying-v1' : '';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath: githubPagesBasePath,
  assetPrefix: githubPagesBasePath ? `${githubPagesBasePath}/` : undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
