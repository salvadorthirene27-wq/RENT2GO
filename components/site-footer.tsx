import Image from "next/image";
import Link from "next/link";
import { ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { BUSINESS } from "@/lib/catalog";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell site-footer__grid">
        <div className="site-footer__brand">
          <Image src="/logo.png" width={72} height={72} alt="VSME Travel & Tours logo" />
          <div>
            <strong>Rent2Go</strong>
            <p>Local vehicles, verified cosigned units, and memorable Bicol journeys—organized in one secure platform.</p>
          </div>
        </div>

        <div>
          <h2>Explore</h2>
          <Link href="/fleet">Browse fleet</Link>
          <Link href="/tours">Curated tours</Link>
          <Link href="/recommend">Find my best match</Link>
          <Link href="/how-it-works">Booking guide</Link>
        </div>

        <div>
          <h2>For cosigners</h2>
          <Link href="/register?role=cosigner">List a vehicle</Link>
          <Link href="/dashboard/cosigner">Cosigner workspace</Link>
          <Link href="/dashboard/admin">Agency workspace</Link>
          <Link href="/how-it-works">How the service works</Link>
        </div>

        <div>
          <h2>Contact VSME</h2>
          <a href={`tel:${BUSINESS.phone.replaceAll(" ", "")}`}>
            <Phone size={16} /> {BUSINESS.phone}
          </a>
          <a href={`mailto:${BUSINESS.email}`}>
            <Mail size={16} /> {BUSINESS.email}
          </a>
          <a href={BUSINESS.facebook} target="_blank" rel="noreferrer">
            <ExternalLink size={16} /> Facebook business page
          </a>
          <span>
            <MapPin size={16} /> {BUSINESS.address}
          </span>
        </div>
      </div>

      <div className="shell site-footer__bottom">
        <p>© {new Date().getFullYear()} VSME Travel & Tours. All rights reserved.</p>
        <div>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href={BUSINESS.facebook} target="_blank" rel="noreferrer" aria-label="VSME on Facebook">
            FB
          </a>
        </div>
      </div>
    </footer>
  );
}
