"use client";

import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { LogoMark } from "@/components/LogoMark";
import { BRAND_NAME, CONTACT_NUMBERS, SPA_ADDRESS } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-brand">
          <div className="footer-logo"><LogoMark size={76} /></div>
          <span className="footer-brand-name serif">{BRAND_NAME}</span>
          <p className="serif">A softer place<br />to land.</p>
          <span className="footer-location">VICTORIA ISLAND · LAGOS · NIGERIA</span>
        </div>
        <div className="footer-col">
          <span className="eyebrow">Explore</span>
          <Link href="/services">Experiences</Link>
          <Link href="/about">Our story</Link>
          <Link href="/booking">Reservations</Link>
        </div>
        <div className="footer-col">
          <span className="eyebrow">Come by</span>
          <span><MapPin size={14} /> {SPA_ADDRESS}</span>
          {CONTACT_NUMBERS.map((number) => <a href={`tel:${number}`} key={number}><Phone size={14} /> {number}</a>)}
        </div>
        <div className="footer-note">
          <span className="eyebrow">A little note</span>
          <p>Here for you, day and night.<br />Appointments and walk-ins welcome, 24/7.</p>
          <Link className="footer-book" href="/booking">Find your moment <span>↗</span></Link>
        </div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {BRAND_NAME}</span><span>Made for moments that are yours.</span></div>
      <style jsx>{`
        .footer{background:#302923;color:#f8f4ec;padding:68px max(6vw,24px) 20px}
        .footer-main{width:min(1180px,100%);margin:0 auto 60px;display:grid;grid-template-columns:1.2fr .8fr 1.2fr 1fr;gap:48px}
        .footer-logo{margin-bottom:16px;color:#d4bd94}
        .footer-brand-name{font-size:24px;color:#f8f4ec}
        .footer-brand p{font-size:27px;line-height:1.25;margin:17px 0}
        .footer-location{font-size:13px;letter-spacing:.19em;color:#c0b5a8}
        .footer-col,.footer-note{display:flex;flex-direction:column;align-items:flex-start;gap:15px;padding-top:5px}
        .footer-col :global(.eyebrow),.footer-note :global(.eyebrow){color:#d4bd94;margin-bottom:5px}
        .footer-col :global(a),.footer-col span:not(.eyebrow){color:#d7cfc4;font-size:13px}
        .footer-col span:not(.eyebrow),.footer-col :global(a){display:flex;gap:10px;align-items:center}
        .footer-col :global(svg){flex:0 0 auto;color:#c6a978}
        .footer-note p{font-size:13px;line-height:1.8;color:#d7cfc4;margin:0}
        :global(.footer-book){font-size:12px;letter-spacing:.1em;text-transform:uppercase;border-bottom:1px solid #a48d6a;padding-bottom:8px;margin-top:8px}
        :global(.footer-book) span{padding-left:14px}
        .footer-bottom{max-width:1180px;margin:auto;border-top:1px solid #514940;padding-top:17px;display:flex;justify-content:space-between;color:#a89e91;font-size:13px;letter-spacing:.05em}
        @media(max-width:760px){.footer{padding:54px 24px 20px}.footer-main{grid-template-columns:1fr 1fr;gap:35px 20px}.footer-brand p{font-size:24px}.footer-bottom{gap:15px;flex-direction:column}}
      `}</style>
    </footer>
  );
}
