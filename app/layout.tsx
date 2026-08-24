import type { Metadata } from "next";
import { MotionObserver } from "@/components/motion-observer";
import { PageTransition } from "@/components/page-transition";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: {
    default: "Rent2Go by VSME Travel & Tours",
    template: "%s · Rent2Go",
  },
  description:
    "Book verified vehicle rentals and curated Bicol tour packages with VSME Travel & Tours in Legazpi City, Albay.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  openGraph: {
    title: "Rent2Go by VSME Travel & Tours",
    description: "Real rides, trusted local service, and curated Bicol journeys.",
    images: ["/mayon_experience.jpg"],
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <MotionObserver />
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <SiteHeader user={user ? { fullName: user.fullName, role: user.role } : null} />
        <main id="main-content"><PageTransition>{children}</PageTransition></main>
        <SiteFooter />
      </body>
    </html>
  );
}
