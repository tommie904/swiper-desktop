import { createRequire } from 'node:module'

const { version } = createRequire(import.meta.url)('./package.json')

/** @type {import('next').NextConfig} */
const nextConfig = {
    // static build so electron can serve the files directly, no server needed
    output: 'export',
    // single source of truth for the version shown in the ui (titlebar, footer, splash, about)
    env: { NEXT_PUBLIC_APP_VERSION: version },
    // no server around to optimize images at runtime
    images: { unoptimized: true },
};

export default nextConfig;
