import type { ReactNode } from "react";
import "./globals.css";
import "./console.css";
import "@fontsource/geist/latin-400.css";
import "@fontsource/geist/latin-500.css";
import "@fontsource/geist/latin-600.css";
import "@fontsource/geist/latin-700.css";
import "@fontsource/geist-mono/latin-400.css";
import "./operations-map.css";

export const metadata = {
  title: "Firstlook — Morning brief",
  description: "Historical operations intelligence across eight services.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
