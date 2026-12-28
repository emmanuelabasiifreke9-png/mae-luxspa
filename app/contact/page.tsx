"use client";

import Link from "next/link";
import { ArrowRight, Clock3, MapPin, Phone } from "lucide-react";
import { BRAND_NAME, CONTACT_NUMBERS, SPA_ADDRESS, WHATSAPP_URL } from "@/lib/brand";

export default function ContactPage() {
  return (
    <section className="contact-page section-pad"><div className="wrap">
      <div className="contact-heading"><span className="eyebrow">WE’RE HERE FOR YOU</span><h1 className="serif">Let’s <em>connect.</em></h1><p className="body-copy">Have a question, a special request, or just want a little guidance? We’d love to hear from you.</p></div>
      <div className="contact-grid">
        <div className="contact-card"><span className="contact-icon"><MapPin size={20}/></span><span className="eyebrow">FIND YOUR WAY</span><h2 className="serif">Come visit.</h2><p className="body-copy">{SPA_ADDRESS}</p><p className="contact-small">Reach out and we’ll share the best directions for your visit.</p><a className="under-link" href={`https://maps.google.com/?q=${encodeURIComponent(SPA_ADDRESS)}`} target="_blank" rel="noreferrer">Open directions <ArrowRight size={15}/></a></div>
        <div className="contact-card"><span className="contact-icon"><Phone size={20}/></span><span className="eyebrow">A REAL PERSON, ALWAYS</span><h2 className="serif">Give us a call.</h2><p className="body-copy">{CONTACT_NUMBERS.map((number) => <span className="contact-number" key={number}><a href={`tel:${number}`}>{number}</a><br /></span>)}</p><p className="contact-small">Our team is available around the clock to help you find the right experience.</p><a className="under-link" href={WHATSAPP_URL} target="_blank" rel="noreferrer">Message {BRAND_NAME} on WhatsApp <ArrowRight size={15}/></a></div>
        <div className="contact-card"><span className="contact-icon"><Clock3 size={20}/></span><span className="eyebrow">WHENEVER YOU NEED</span><h2 className="serif">We’re always open.</h2><p className="body-copy">24 hours a day<br />7 days a week</p><p className="contact-small">Book ahead or simply walk in. We’ll make room for you.</p><Link className="under-link" href="/booking">Request an appointment <ArrowRight size={15}/></Link></div>
      </div>
      <div className="contact-bottom"><p className="serif">A little time for yourself<br /><em>is always a good idea.</em></p><Link href="/booking" className="pill-button">Reserve your moment <ArrowRight size={14}/></Link></div>
    </div>
    <style jsx>{`
      .contact-page{background:var(--paper);padding-top:82px;padding-bottom:100px}.contact-heading{text-align:center;max-width:620px;margin:0 auto 65px}.contact-heading h1{font-size:clamp(54px,7vw,78px);font-weight:400;margin:18px 0}.contact-heading h1 em{color:var(--rose)}.contact-heading p{font-size:13px}
      .contact-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}.contact-card{background:var(--cream);padding:31px 28px 34px;min-height:315px;display:flex;flex-direction:column;align-items:flex-start}.contact-icon{display:grid;place-items:center;width:43px;height:43px;border:1px solid #d4c6b3;border-radius:50%;color:var(--rose-dark);margin-bottom:25px}.contact-card h2{font-weight:400;font-size:30px;margin:9px 0}.contact-card .body-copy{font-size:16px;margin:0 0 8px}.contact-small{font-size:12px;line-height:1.7;color:var(--muted);max-width:240px;margin:0}.contact-card :global(.under-link){margin-top:auto;padding-top:20px}
      .contact-bottom{margin-top:75px;padding-top:35px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:space-between}.contact-bottom p{font-size:30px;line-height:1.3;margin:0}.contact-bottom p em{font-weight:400;color:var(--rose)}
      @media(max-width:760px){.contact-page{padding-top:60px}.contact-grid{grid-template-columns:1fr}.contact-card{min-height:270px}.contact-bottom{margin-top:50px;align-items:flex-start;gap:20px;flex-direction:column}.contact-bottom p{font-size:27px}}
    `}</style></section>
  );
}
