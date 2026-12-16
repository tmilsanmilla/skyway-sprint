import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: '/transfer.html',
      headers: [
        { key: 'Content-Security-Policy', value: "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Cache-Control', value: 'no-store' },
      ],
    }, {
      source: '/practice/device/approve.html',
      headers: [
        { key: 'Content-Security-Policy', value: "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors https://pixel-pulse-websites.vercel.app; object-src 'none'; base-uri 'none'; form-action 'none'" },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Cache-Control', value: 'no-store' },
      ],
    }, {
      source: '/practice/classic/index.html',
      headers: [
        { key: 'Content-Security-Policy', value: "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src https://skyway-sprint.vercel.app/api/guest/access; frame-src 'none'; frame-ancestors https://pixel-pulse-websites.vercel.app; base-uri 'none'; form-action 'none'" },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Cache-Control', value: 'no-store' },
      ],
    }];
  },
};

export default nextConfig;
