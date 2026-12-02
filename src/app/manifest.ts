import type { MetadataRoute } from "next";

// Next.js serwuje to automatycznie pod /manifest.webmanifest i linkuje w <head>.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VEXAL",
    short_name: "VEXAL",
    description: "System operacyjny serwisu okienno-drzwiowego i automatyki.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#1e2128",
    theme_color: "#1e2128",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
