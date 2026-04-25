import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CertiChain AI — Blockchain Certificate Platform",
  description: "Generate, mint, and verify NFT-backed certificates using AI and blockchain technology. Tamper-proof, instantly verifiable, blockchain-secured.",
  keywords: "NFT certificate, blockchain certificate, certificate verification, AI verification, digital certificate",
  openGraph: {
    title: "CertiChain AI",
    description: "Blockchain-powered certificate generation and verification",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="glow-orb glow-orb-1" />
        <div className="glow-orb glow-orb-2" />
        <div className="glow-orb glow-orb-3" />
        {children}
      </body>
    </html>
  );
}
