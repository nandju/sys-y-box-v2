/** @type {import('next').NextConfig} */
const nextConfig = {
  // Les photos sont déjà compressées dans /public.
  images: {
    unoptimized: true,
  },
}

export default nextConfig
