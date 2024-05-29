/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
          {
            protocol: 'https',
            hostname: 'icons.duckduckgo.com',
            port: '',
            pathname: '/**',
          },
        ],
      },
};

export default nextConfig;
