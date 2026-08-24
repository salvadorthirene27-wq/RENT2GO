import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Building2,
  CarFront,
  FileCheck2,
  MapPinned,
  Route,
  ShieldCheck,
  Sparkles,
  UsersRound,
  WalletCards,
} from "lucide-react";

import { FleetCard } from "@/components/fleet-card";
import { TourCard } from "@/components/tour-card";
import { getPublicTours, getPublicVehicles } from "@/lib/catalog-data";

const features = [
  {
    icon: FileCheck2,
    title: "A clear booking workflow",
    copy: "Availability, requirements, documents, agreements, and approvals stay connected to one booking record.",
  },
  {
    icon: Sparkles,
    title: "Practical trip matching",
    copy: "The trip finder ranks real fleet and tour choices by group size, travel type, duration, and budget.",
  },
  {
    icon: WalletCards,
    title: "Flexible, traceable payments",
    copy: "Choose GCash QR or cash on hand, with every confirmation reviewed against an uploaded or agency-issued receipt.",
  },
  {
    icon: MapPinned,
    title: "Fleet location visibility",
    copy: "Existing GPS devices can feed live position and geofence events into the operations dashboard through Traccar.",
  },
  {
    icon: CarFront,
    title: "Condition documentation",
    copy: "Before-and-after checklists, photos, mileage, and fuel readings create a defensible vehicle handover history.",
  },
  {
    icon: BarChart3,
    title: "Owner and agency reporting",
    copy: "Bookings, revenue shares, expenses, withdrawals, and utilization are computed from recorded transactions.",
  },
];

const businessPillars = [
  {
    icon: Building2,
    title: "Rooted in Legazpi",
    copy: "A local team coordinating vehicle rentals and guided travel across Albay and the wider Bicol region.",
  },
  {
    icon: CarFront,
    title: "Flexible fleet access",
    copy: "Agency-managed and approved cosigned vehicles support solo travel, family trips, groups, and business transport.",
  },
  {
    icon: Route,
    title: "Travel beyond transport",
    copy: "Curated tours, experienced drivers, and practical route coordination help guests experience Bicol with confidence.",
  },
];

export default async function HomePage() {
  const [featuredVehicles, featuredTours] = await Promise.all([getPublicVehicles(3), getPublicTours(3)]);
  return (
    <>
      <section className="hero" aria-labelledby="home-title">
        <div className="hero__topline"><span>Rent2Go / VSME</span><span>Legazpi City · Since 2014</span></div>
        <div className="hero__layout">
          <div className="hero__content">
            <span className="hero__eyebrow"><Route size={15} /> Travel and rentals across Bicol</span>
            <h1 id="home-title"><span className="hero__line">Drive farther.</span><span className="hero__line hero__line--accent">Travel smarter.</span></h1>
            <p className="hero__copy">
              Trusted vehicles, curated Bicol experiences, and a complete digital booking journey—operated by the local team behind VSME Travel & Tours.
            </p>
            <div className="hero__actions">
              <Link className="button button--mint" href="/fleet">Explore the fleet <ArrowRight size={18} /></Link>
              <Link className="button button--outline-white" href="/recommend">Find my best match</Link>
            </div>
          </div>
          <aside className="hero-specs" aria-label="Rent2Go service details">
            <p>Built for the complete journey</p>
            <div><strong>50+</strong><span>Vehicle network</span></div>
            <div><strong>10+</strong><span>Years of local service</span></div>
            <div><strong>01</strong><span>Operational record</span></div>
            <Link href="/how-it-works">View the service flow <ArrowRight size={16} /></Link>
          </aside>
        </div>
        <span className="hero__scroll">Scroll to discover <i /></span>
      </section>

      <section className="trust-strip" aria-label="Business highlights" data-reveal="rise">
        <div className="trust-strip__inner shell">
          <div className="trust-item"><CarFront size={28} /><div><strong>50+ vehicle network</strong><span>VSME-managed and approved cosigned units</span></div></div>
          <div className="trust-item"><ShieldCheck size={28} /><div><strong>Verified requirements</strong><span>Documents reviewed before release</span></div></div>
          <div className="trust-item"><UsersRound size={28} /><div><strong>Driver or self-drive</strong><span>Options matched to your trip</span></div></div>
          <div className="trust-item"><MapPinned size={28} /><div><strong>Based in Legazpi</strong><span>Bicol and partner Manila routes</span></div></div>
        </div>
      </section>

      <section className="section section--white">
        <div className="shell business-story">
          <div className="business-story__intro" data-reveal="left"><p className="eyebrow">VSME Travel & Tours</p><h2>Local knowledge behind every journey.</h2><p>Since 2014, VSME has helped residents, families, visitors, and organizations arrange dependable transport and memorable trips from its Legazpi City base.</p><Link className="button button--primary" href="/how-it-works">Discover our service <ArrowRight size={17} /></Link></div>
          <div className="business-story__pillars" data-stagger>{businessPillars.map(({ icon: Icon, title, copy }) => <article key={title} data-reveal="card"><span><Icon size={22} /></span><div><h3>{title}</h3><p>{copy}</p></div></article>)}</div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="shell">
          <div className="section-heading" data-reveal="heading">
            <p className="eyebrow">Connected operations</p>
            <h2>A booking system that continues beyond checkout</h2>
            <p>Every capability supports a real VSME workflow—from the first inquiry to vehicle return, settlement, and reporting.</p>
          </div>
          <div className="feature-grid" data-stagger>
            {features.map(({ icon: Icon, title, copy }) => (
              <article className="feature-card" key={title} data-reveal="card" data-interactive>
                <span className="feature-card__icon"><Icon size={25} /></span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--white">
        <div className="shell">
          <div className="section-heading" data-reveal="heading">
            <p className="eyebrow">Featured fleet</p>
            <h2>A vehicle for the way you travel</h2>
            <p>Choose from VSME-managed vehicles and approved cosigned units. Final availability is verified for your dates.</p>
          </div>
          <div className="fleet-grid" data-stagger>
            {featuredVehicles.map((vehicle) => <FleetCard vehicle={vehicle} key={vehicle.id} />)}
          </div>
          <div className="section-action" data-reveal="scale"><Link className="button button--primary" href="/fleet">Browse the full fleet <ArrowRight size={18} /></Link></div>
        </div>
      </section>

      <section className="section section--dark">
        <div className="shell editorial-split">
          <div className="editorial-split__image" data-reveal="left">
            <Image src="/premium_fleet.png" alt="VSME vehicles with Mayon Volcano" fill sizes="(max-width: 720px) 100vw, 48vw" />
          </div>
          <div className="editorial-split__content" data-reveal="right">
            <p className="eyebrow">Local service, digital clarity</p>
            <h2>Real people still make the trip happen.</h2>
            <p>Technology organizes the details; VSME’s team reviews requirements, confirms the right vehicle, coordinates the driver or self-drive handover, and responds when plans change.</p>
            <div className="check-list">
              <span><BadgeCheck size={18} /> Human approval for safety-critical decisions</span>
              <span><BadgeCheck size={18} /> Recorded actions and status history</span>
              <span><BadgeCheck size={18} /> Direct support from the Legazpi team</span>
            </div>
            <Link className="button button--mint" href="/how-it-works">See how booking works <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>

      <section className="section section--white">
        <div className="shell">
          <div className="section-heading" data-reveal="heading">
            <p className="eyebrow">Bicol experiences</p>
            <h2>Let the destination lead</h2>
            <p>Curated routes connect transport, local guides, and memorable places into one bookable experience.</p>
          </div>
          <div className="tour-grid" data-stagger>
            {featuredTours.map((tour) => <TourCard tour={tour} key={tour.id} />)}
          </div>
          <div className="cta-band" data-reveal="scale">
            <div><h2>Not sure what fits? <span>Start with your trip.</span></h2><p>Share your group size, budget, duration, and travel style. The trip finder will explain why each option suits you.</p></div>
            <Link className="button button--white" href="/recommend">Open trip finder <Sparkles size={18} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
