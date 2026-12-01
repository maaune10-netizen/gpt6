import type { Metadata, Viewport } from "next";
import "@ai-experience/react/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Experience — Demo",
  description: "A complete ChatGPT-like experience built with the AI Experience library.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#212121" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
