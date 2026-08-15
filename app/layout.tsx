import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import "maplibre-gl/dist/maplibre-gl.css";


const baseMetadata: Metadata = {
  title: {
    default: "BOL — Bakken Oil Logistics",
    template: "%s · BOL",
  },
  description:
    "The operating network for Bakken workforce, intelligence and transportation capacity.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const incomingHeaders = await headers();
  const host = incomingHeaders.get("x-forwarded-host") ?? incomingHeaders.get("host") ?? "localhost:3000";
  const protocol = incomingHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;
  const description = "See where produced water becomes a trucking constraint after pipeline and disposal infrastructure are accounted for.";
  return {
    ...baseMetadata,
    metadataBase: new URL(origin),
    openGraph: {
      title: "Bakken Radar — Oilfield Logistics Intelligence",
      description,
      images: [{ url: `${origin}/og.png`, width: 1728, height: 909, alt: "Bakken Radar logistics intelligence map of western North Dakota" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Bakken Radar — Oilfield Logistics Intelligence",
      description,
      images: [`${origin}/og.png`],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#06131d",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
