import type { ReactNode } from "react";
import "./globals.css";
import "./console.css";

export const metadata = {
  title: "Firstlook — Morning brief",
  description: "Historical operations intelligence across eight services.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
