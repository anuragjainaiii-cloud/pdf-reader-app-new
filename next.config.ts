import type { NextConfig } from "next";

// The application uses browser APIs only, with no server routes.
// Generate a portable static deployment (out/) to avoid host-specific SSR.
const config: NextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
};
export default config;
