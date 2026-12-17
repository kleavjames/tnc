import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "True North Church Admin",
    short_name: "TNC Admin",
    description:
      "Sign in to the True North Church admin portal to manage sermons and articles.",
    start_url: "/",
    display: "standalone",
    background_color: "#efece4",
    theme_color: "#546a2e",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
