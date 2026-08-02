/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',            // static export → Cloudflare Pages `out/`
  images: { unoptimized: true } // Pages serves images directly; use explicit dims + AVIF/WebP
};
export default nextConfig;
