import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BerkasBeres",
    short_name: "BerkasBeres",
    description: "Check your documents before you go to the kelurahan, then book an arrival time.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f5fa",
    theme_color: "#f2541b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
