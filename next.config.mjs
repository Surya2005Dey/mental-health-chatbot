/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  // Old sign-in addresses now point at the one set of pages.
  async redirects() {
    return [
      { source: "/auth/login", destination: "/login", permanent: false },
      { source: "/auth/sign-up", destination: "/register", permanent: false },
      { source: "/auth/sign-up-success", destination: "/register/success", permanent: false },
    ]
  },
}

export default nextConfig
