"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogoutButton } from "@/components/logout-button";

type HeaderUser = { fullName: string; role: "super_admin" | "admin" | "cosigner" | "renter" } | null;

const links = [
  { href: "/", label: "Home" },
  { href: "/fleet", label: "Fleet" },
  { href: "/tours", label: "Tours" },
  { href: "/recommend", label: "Trip finder" },
  { href: "/how-it-works", label: "How it works" },
];

export function SiteHeader({ user }: { user: HeaderUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="site-header__inner shell">
        <Link className="brand" href="/" aria-label="Rent2Go home" onClick={() => setOpen(false)}>
          <Image src="/logo.png" alt="VSME Travel & Tours" width={54} height={54} priority />
          <span>
            <strong>Rent2Go</strong>
            <small>by VSME Travel & Tours</small>
          </span>
        </Link>

        <button
          className="mobile-menu-button"
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav className={`main-nav ${open ? "main-nav--open" : ""}`} aria-label="Primary navigation">
          <div className="main-nav__links">
            {links.map((link) => (
              <Link
                key={link.href}
                className={pathname === link.href ? "is-active" : ""}
                href={link.href}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="main-nav__actions">
            {user ? <><Link className="button button--primary button--small" href="/dashboard" onClick={() => setOpen(false)}>My workspace</Link><LogoutButton compact /></> : <><Link className="button button--ghost button--small" href="/login" onClick={() => setOpen(false)}>Log in</Link><Link className="button button--primary button--small" href="/register" onClick={() => setOpen(false)}>Create account</Link></>}
          </div>
        </nav>
      </div>
    </header>
  );
}
