import type { NextConfig } from "next";
import { juegos } from "./lib/juegos";

const nextConfig: NextConfig = {
  // Cada minijuego es una página estática en public/juegos/<slug>/, sin el
  // diseño ni los menús del resto de la web.
  async rewrites() {
    return juegos.map(({ slug }) => ({
      source: `/juegos/${slug}`,
      destination: `/juegos/${slug}/index.html`,
    }));
  },
};

export default nextConfig;
