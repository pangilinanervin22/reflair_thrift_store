/** @type {import('next').NextConfig} */

const securityHeaders = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig = {
    poweredByHeader: false,
    images: {
        // Vercel bills one Image Transformation per cache MISS/STALE, and every
        // (src × width × quality × format) combination is its own cache entry.
        // These settings keep the Hobby quota (5K/month) out of reach:
        //
        // UploadThing answers with `max-age=86400`, so without this every variant
        // of every product photo was re-transformed daily. Uploads get a fresh
        // key per file (a changed photo is a new URL), so a long TTL never serves
        // a stale picture. Vercel uses max(upstream max-age, minimumCacheTTL).
        minimumCacheTTL: 2678400, // 31 days
        // srcset widths. Defaults are 15 widths up to 3840px; the layout never
        // needs more than ~1900px and the sources rarely exceed it. Keep these a
        // subset of Next's defaults so variants already in Vercel's cache stay hits.
        deviceSizes: [640, 828, 1200, 1920],
        imageSizes: [256, 384],
        // Only q=75 is used; every extra quality is another full set of variants
        // that anyone can request through /_next/image.
        qualities: [75],
        remotePatterns: [
            // Legacy UploadThing host — existing product images live here
            { protocol: 'https', hostname: 'utfs.io', pathname: '/f/**' },
            // UploadThing v7 serves new uploads from <appId>.ufs.sh
            { protocol: 'https', hostname: '*.ufs.sh', pathname: '/f/**' },
        ],
    },
    async headers() {
        return [{ source: '/:path*', headers: securityHeaders }];
    },
}

module.exports = nextConfig
