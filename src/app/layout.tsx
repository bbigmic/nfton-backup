import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import SpaceBackground from "@/components/SpaceBackground";

export const metadata: Metadata = {
  title: "NFTon — Layered NFT Collection Generator | SafeTon",
  description:
    "Build full NFT collections from layers (backgrounds, skins and more). Download a ready-to-use ZIP package.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full">
      <body className="relative min-h-full text-white antialiased">
        <SpaceBackground />
        <Header />
        {children}
      </body>
    </html>
  );
}
