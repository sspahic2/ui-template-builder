import path from "path";
import { NextConfig } from "next";
import UnoCSS from '@unocss/webpack'

const nextConfig: NextConfig = {
  webpack(config) {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "@": path.resolve(__dirname, "src"),
    };

    config.plugins.push(UnoCSS())
    return config;
  },
};

export default nextConfig;

