import type { Metadata, Viewport } from "next";
import "@fontsource-variable/podkova/index.css"; import "@fontsource-variable/hanken-grotesk/index.css"; import "./globals.css";
import World from "@/components/World"; import Header from "@/components/Header"; import Footer from "@/components/Footer"; import WhyToggle from "@/components/WhyToggle";
export const metadata: Metadata = { title: { default: "Fairish. Go outside anyway.", template: "%s | Fairish" }, description: "Blankets, bags and tees for days that can't make up their mind. Throw the blanket open, see the full price and the day it arrives. Concept project by SaifurHub.", robots: { index: false, follow: true } };
export const viewport: Viewport = { themeColor: "#4F7A22", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-GB"><body><a className="skip" href="#main">Skip to content</a><World /><Header /><main id="main">{children}</main><Footer /><WhyToggle /></body></html>;
}
