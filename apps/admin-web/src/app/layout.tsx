import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WARBA TRADERS — Super Admin & Digital Identity Console",
  description:
    "Unified retail operations, OCR purchase bill verification, loyalty rewards, and digital staff ID management for WARBA TRADERS, Pullaloor, Calicut.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
