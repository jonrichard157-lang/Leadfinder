import type { Metadata, Viewport } from "next";
import "./globals.css";

const TITLE = "OrbeLead — Encontre empresas que precisam do seu serviço";
const DESCRIPTION =
  "Plataforma de prospecção comercial para freelancers, desenvolvedores e agências digitais. Encontre empresas locais sem website.";

export const metadata: Metadata = {
  // Base das URLs absolutas da prévia (og:image precisa de URL completa).
  metadataBase: new URL(process.env.APP_URL || "https://orbelead.com.br"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    siteName: "OrbeLead",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1437",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Poppins:wght@600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
