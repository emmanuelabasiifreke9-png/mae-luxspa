"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { LogoMark } from "@/components/LogoMark";
import { BRAND_NAME } from "@/lib/brand";

const links = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Experiences" },
  { href: "/about", label: "Our story" },
  { href: "/contact", label: "Visit us" },
  { href: "/account", label: "My account" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <div className="topline">OPEN 24 HOURS · VICTORIA ISLAND, LAGOS<span className="topline-extra">&nbsp;· YOUR MOMENT, YOUR WAY</span></div>
      <header className="site-header">
        <Link className="brand" href="/" aria-label={`${BRAND_NAME} home`}>
          <LogoMark size={52} />
          <span className="brand-name">{BRAND_NAME}</span>
        </Link>
        <nav className={open ? "nav-links nav-open" : "nav-links"} aria-label="Main navigation">
          {links.map((link) => (
            <Link
              aria-current={pathname === link.href ? "page" : undefined}
              className={pathname === link.href ? "nav-active" : ""}
              href={link.href}
              key={link.href}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <Link className="nav-book" href="/booking" onClick={() => setOpen(false)}>Reserve a moment <span>↗</span></Link>
        </nav>
        <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>
      <style jsx>{`
        .topline{height:30px;display:flex;align-items:center;justify-content:center;background:#302923;color:#e8dfd3;font-size:13px;letter-spacing:.18em}
        .site-header{height:84px;padding:0 6vw;display:flex;align-items:center;justify-content:space-between;background:var(--paper);border-bottom:1px solid var(--paper);position:relative;z-index:20}
        :global(.brand){display:flex;align-items:center;gap:11px;color:var(--rose-dark)}
        .brand-name{font-family:Georgia,"Times New Roman",serif;font-size:25px;letter-spacing:-.04em;color:var(--ink)}
        .nav-links{display:flex;align-items:center;gap:35px}
        .nav-links :global(a){font-size:13px;color:#000;transition:color .2s}
        .nav-links :global(a:hover),.nav-links :global(.nav-active){color:#000}
        .nav-links :global(.nav-book){padding:14px 18px;border:1px solid #000;color:#000;font-size:12px;letter-spacing:.08em;text-transform:uppercase}
        :global(.nav-book) :global(span){padding-left:9px}
        .menu-toggle{display:none;border:0;background:transparent;color:var(--ink);padding:8px}
        @media(max-width:760px){.site-header{height:72px;padding:0 22px}.brand-name{font-size:21px}.menu-toggle{display:block}.nav-links{display:none;position:absolute;top:72px;left:0;right:0;background:var(--paper);padding:25px 22px 30px;border-bottom:1px solid var(--line);flex-direction:column;align-items:stretch;gap:0}.nav-links.nav-open{display:flex}.nav-links :global(a){padding:14px 0;border-bottom:1px solid var(--line)}.nav-links :global(.nav-book){margin-top:15px;text-align:center;padding:15px}.topline{font-size:11px;letter-spacing:.12em}.topline-extra{display:none}}
      `}</style>
    </>
  );
}
