import type { Metadata } from "next";
import "@ai-experience/react/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Experience — Documentation & Playground",
  description: "Live documentation for the AI Experience library.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
