"use client";

import Link from "next/link";
import {
  BarChart3,
  Bell,
  CalendarRange,
  CarFront,
  ClipboardCheck,
  FileCheck2,
  FileSignature,
  Gauge,
  MapPinned,
  Plus,
  ReceiptText,
  Settings2,
  ShieldCheck,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { usePathname } from "next/navigation";

import { LogoutButton } from "@/components/logout-button";

const roleNavigation = {
  "super-admin": {
    label: "Super Admin",
    icon: ShieldCheck,
    links: [
      { href: "/dashboard/super-admin", label: "Governance", icon: Gauge },
      { href: "/dashboard/super-admin/security", label: "Security & audit", icon: ShieldCheck },
      { href: "/dashboard/super-admin/privacy", label: "Privacy", icon: FileCheck2 },
      { href: "/dashboard/admin", label: "Agency operations", icon: UsersRound },
      { href: "/system-setup", label: "System setup", icon: Settings2 },
    ],
  },
  admin: {
    label: "Agency Admin",
    icon: Gauge,
    links: [
      { href: "/dashboard/admin", label: "Operations", icon: Gauge },
      { href: "/dashboard/admin/catalog", label: "Catalog", icon: CarFront },
      { href: "/dashboard/admin/availability", label: "Availability", icon: CalendarRange },
      { href: "/dashboard/admin/drivers", label: "Drivers", icon: UsersRound },
      { href: "/dashboard/admin/documents", label: "Documents", icon: FileCheck2 },
      { href: "/dashboard/admin/fleet-operations", label: "Fleet GPS", icon: MapPinned },
      { href: "/dashboard/admin/maintenance", label: "Maintenance", icon: ClipboardCheck },
      { href: "/dashboard/admin/condition-reports", label: "Inspections", icon: ClipboardCheck },
      { href: "/dashboard/admin/withdrawals", label: "Payouts", icon: WalletCards },
      { href: "/dashboard/admin/cancellations", label: "Cancellations", icon: ReceiptText },
      { href: "/dashboard/admin/reports", label: "Analytics", icon: BarChart3 },
    ],
  },
  cosigner: {
    label: "Cosigner",
    icon: CarFront,
    links: [
      { href: "/dashboard/cosigner", label: "Fleet & earnings", icon: Gauge },
      { href: "/dashboard/cosigner/settlements", label: "Settlements", icon: ReceiptText },
      { href: "/dashboard/cosigner/vehicles/new", label: "Add vehicle", icon: Plus },
    ],
  },
  renter: {
    label: "Renter",
    icon: UsersRound,
    links: [
      { href: "/dashboard/renter", label: "My trips", icon: Gauge },
      { href: "/dashboard/renter/documents", label: "Requirements", icon: FileCheck2 },
      { href: "/dashboard/renter/agreements", label: "Agreements", icon: FileSignature },
      { href: "/dashboard/renter/payments", label: "Payments", icon: ReceiptText },
      { href: "/book", label: "New booking", icon: Plus },
    ],
  },
} as const;

export function WorkspaceNav() {
  const pathname = usePathname();
  const roleKey = pathname.includes("/super-admin")
    ? "super-admin"
    : pathname.includes("/admin")
      ? "admin"
      : pathname.includes("/cosigner")
        ? "cosigner"
        : "renter";
  const config = roleNavigation[roleKey];
  const RoleIcon = config.icon;

  return (
    <nav className="workspace-nav" aria-label={`${config.label} workspace`}>
      <Link className="workspace-nav__identity" href="/dashboard">
        <span><RoleIcon size={18} /></span>
        <div><small>Rent2Go workspace</small><strong>{config.label}</strong></div>
      </Link>
      <div className="workspace-nav__links">
        {config.links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== `/dashboard/${roleKey}` && pathname.startsWith(`${href}/`));
          return <Link className={active ? "is-active" : ""} href={href} key={href}><Icon size={15} /> {label}</Link>;
        })}
        <Link className={pathname === "/dashboard/notifications" ? "is-active" : ""} href="/dashboard/notifications"><Bell size={15} /> Notifications</Link>
        <Link className={pathname === "/dashboard/account-security" ? "is-active" : ""} href="/dashboard/account-security"><ShieldCheck size={15} /> Account security</Link>
        <Link className={pathname === "/dashboard/privacy" ? "is-active" : ""} href="/dashboard/privacy"><FileCheck2 size={15} /> Privacy requests</Link>
      </div>
      <LogoutButton compact />
    </nav>
  );
}
