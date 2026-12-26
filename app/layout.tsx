import type { Metadata } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  ?? (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`)
  ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Test de las Líneas | Evaluación psicológica",
  description: "Plataforma para la aplicación profesional del Test de las Líneas",
  applicationName: "Test de las Líneas",
  icons: {
    icon: [{ url: "/brand/logo-mono.svg", type: "image/svg+xml" }],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/brand/logo-mono.svg",
  },
  openGraph: {
    title: "Test de las Líneas",
    description: "Evaluación psicológica profesional",
    images: [{ url: "/brand/social-card.png", width: 1200, height: 630, alt: "Test de las Líneas" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/brand/social-card.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
