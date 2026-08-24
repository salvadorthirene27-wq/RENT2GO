import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = { title: "How it works" };
const steps = [
  ["01", "Choose or describe the trip", "Browse the fleet and tours or use the trip finder. Enter actual dates, pickup, destination, guests, and service type."],
  ["02", "Create a booking request", "The system checks recorded availability and creates a traceable request. VSME reviews the unit, route, rate, delivery, deposit, and driver arrangement."],
  ["03", "Submit the right requirements", "Short-term self-drive rentals require the approved IDs and payment/deposit; longer arrangements add barangay, PNP, and NBI clearances according to VSME policy."],
  ["04", "Approve, pay, and sign", "Authorized staff approve documents. The customer signs the generated rental agreement, then pays through the agency GCash QR or on site. Staff verify the receipt before confirming the booking."],
  ["05", "Document the handover", "The driver or authorized staff records condition photos, fuel, mileage, and notes at release and return. GPS data can support active-trip oversight."],
  ["06", "Close and account for the trip", "Final balances, damage or additional charges, cosigner revenue share, and operational reports are produced from the booking ledger."],
] as const;

export default function HowItWorksPage() {
  return <><section className="page-hero"><div className="page-hero__inner shell"><p className="eyebrow">The complete service flow</p><h1 className="display-title">Every handoff has a record.</h1><p>Rent2Go connects inquiry, verification, payment, vehicle release, active-trip operations, return, and settlement without removing VSME’s required human approvals.</p></div></section><section className="section section--white"><div className="shell process-list" data-stagger>{steps.map(([number, title, copy]) => <article className="process-step" key={number} data-reveal="left"><span>{number}</span><div><h2>{title}</h2><p>{copy}</p></div><CheckCircle2 aria-hidden="true" /></article>)}<div className="cta-band" data-reveal="scale"><div><h2>Ready to begin? <span>Choose the first step.</span></h2><p>Find a vehicle, explore a tour, or let the trip finder narrow the options.</p></div><Link className="button button--white" href="/fleet">Browse vehicles <ArrowRight size={18} /></Link></div></div></section></>;
}
