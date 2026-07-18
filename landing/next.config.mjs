import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // This app lives in a subdirectory of a larger repo; pin tracing to itself
  // so Next doesn't pick up the parent workspace's lockfile.
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
