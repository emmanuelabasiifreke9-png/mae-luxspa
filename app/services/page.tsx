"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import { motion } from "framer-motion";
import { services } from "@/lib/services";

export default function ServicesPage() {
  return (
    <>
      <section className="services-hero"><span className="eyebrow">THOUGHTFUL CARE, BEAUTIFULLY DONE</span><h1 className="serif">Experiences for<br /><em>how you feel.</em></h1><p className="body-copy">Explore all 17 signature rituals. Every treatment is available at our Victoria Island spa or as a mobile service.</p></section>
      <section className="service-list section-pad"><div className="wrap services-wrap">{services.map((service,i)=><motion.article className="service-card" key={service.title} initial={{ borderColor: "transparent" }} whileInView={{ borderColor: "var(--rose-dark)" }} viewport={{ once: false, amount: .25 }} transition={{ duration: .3 }}>
        <div className="service-photo"><Image alt={`${service.title} spa treatment`} src={service.image.startsWith("/") ? service.image : `https://${service.image.startsWith("premium_photo-") ? "plus.unsplash.com" : "images.unsplash.com"}/${service.image}?auto=format&fit=crop&w=900&q=82`} fill sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw" className="image-cover" /></div>
        <div className="service-content"><span className="eyebrow">{service.category} · {String(i+1).padStart(2, "0")}</span><h2 className="serif">{service.title}</h2><p className="body-copy">{service.description}</p><div className="service-meta"><span><Clock3 size={14} /> {service.duration}</span></div><Link href={`/booking?service=${encodeURIComponent(service.title)}`} className="under-link">Reserve this experience <ArrowRight size={15} /></Link></div>
      </motion.article>)}</div></section>
      <section className="service-note"><div><span className="eyebrow">NOT SURE WHAT TO CHOOSE?</span><p className="serif">Tell us what you need.<br /><em>We’ll help you find your ritual.</em></p><Link href="/contact" className="pill-button">Talk with our team <ArrowRight size={14} /></Link></div></section>
      <style jsx>{`
        .services-hero{text-align:center;padding:100px 24px 80px;background:var(--paper)}.services-hero h1{font-size:clamp(52px,7vw,82px);font-weight:400;line-height:1.06;margin:22px 0}.services-hero h1 em{color:var(--rose)}.services-hero p{font-size:16px}
        .service-list{background:var(--cream)}.services-wrap{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:36px 24px}:global(.service-card){min-width:0;background:var(--paper);display:flex;flex-direction:column;border:2px solid transparent}.service-photo{height:230px;position:relative;overflow:hidden}.service-content{padding:21px 22px 24px;display:flex;flex-direction:column;align-items:flex-start;flex:1}.service-content h2{font-size:clamp(25px,2.4vw,32px);font-weight:400;line-height:1.12;margin:14px 0 10px}.service-content .body-copy{font-size:16px;line-height:1.75;margin:0 0 16px}
        .service-meta{display:flex;align-items:center;border-top:1px solid var(--line);padding-top:14px;margin-top:auto;padding-bottom:2px;width:100%}.service-meta span{display:flex;align-items:center;gap:8px;color:var(--muted);font-size:12px}.service-content :global(.under-link){margin-top:19px}
        .service-note{padding:84px 24px;text-align:center;background:#e8e0d5}.service-note .eyebrow{color:var(--rose-dark)}.service-note p{font-size:36px;line-height:1.24;margin:17px 0 25px}.service-note p em{color:var(--rose-dark);font-weight:400}
        @media(max-width:950px){.services-wrap{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:700px){.services-hero{padding:75px 22px 60px}.service-photo{height:250px}.services-wrap{grid-template-columns:1fr;gap:25px}.service-content{padding:21px 22px 24px}.service-content h2{font-size:32px}.service-note p{font-size:29px}}
      `}</style>
    </>
  );
}
