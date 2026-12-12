import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@underfolk/ai",
    "@underfolk/domain",
    "@underfolk/protocol",
    "@underfolk/renderer",
    "@underfolk/simulation-core",
  ],
  webpack: (config) => {
    // Workspace packages use ESM-style ".js" specifiers for ".ts" sources.
    config.resolve.extensionAlias = {
      ".js": [".js", ".ts", ".tsx"],
    };
    return config;
  },
};

export default nextConfig;
