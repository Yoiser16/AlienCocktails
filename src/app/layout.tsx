import type { Metadata, Viewport } from "next";
import { Kaushan_Script, Manrope, Unbounded } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  weight: ["700", "900"],
  display: "swap",
});

const kaushan = Kaushan_Script({
  variable: "--font-kaushan",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  openGraph: { type: "website", locale: "es_CO", siteName: "Alien Ice Cocktails" },
  title: {
    default: "Alien Ice Cocktails | Granizados de otro planeta en Niquía",
    template: "%s | Alien Ice Cocktails",
  },
  description:
    "Abduce tu granizado: pide a domicilio, para recoger o desde tu mesa en Alien Ice Cocktails, Niquía (Bello).",
};

export const viewport: Viewport = {
  themeColor: "#000a14",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-CO"
      className={`${unbounded.variable} ${kaushan.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
