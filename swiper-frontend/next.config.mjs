/** @type {import('next').NextConfig} */
const nextConfig = {
    // static build so electron can serve the files directly, no server needed
    output: 'export',
    images: {
        unoptimized: true, // no server around to optimize images at runtime, so skip it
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
