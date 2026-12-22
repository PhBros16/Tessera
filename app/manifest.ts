import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tessera",
    short_name: "Tessera",
    description: "Inglês e italiano, uma peça de cada vez.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FBF6EA",
    theme_color: "#FBF6EA",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
