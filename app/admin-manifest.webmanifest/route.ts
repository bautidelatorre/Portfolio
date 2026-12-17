// Web app manifest for the admin / CRM (see app/admin/layout.tsx).
export function GET() {
  return Response.json(
    {
      name: "Bata CRM",
      short_name: "Bata CRM",
      description: "Panel y CRM de Bautista de la Torre",
      start_url: "/admin/studios",
      scope: "/admin",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      icons: [
        { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } }
  );
}
