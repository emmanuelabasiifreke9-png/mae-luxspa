"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart, MoonStar, Sparkles } from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";

const values = [
  { icon: Heart, title: "Care that listens", text: "Every visit begins with you. We take time to understand what would feel good today, and shape the experience around it." },
  { icon: Sparkles, title: "The details matter", text: "From the first welcome to the last quiet moment, thoughtful touches make a treatment feel like something more." },
  { icon: MoonStar, title: "Room to exhale", text: `Life doesn't keep office hours, and neither do we. ${BRAND_NAME} is open around the clock, whenever calm calls.` },
];

export default function AboutPage() {
  return (
    <>
      <section className="about-hero">
        <Image alt="Soft sunlight falling across a calm spa retreat" src="https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1900&q=85" fill sizes="100vw" priority className="image-cover" />
        <div className="about-shade" />
        <div className="about-title"><span className="eyebrow">A LITTLE ABOUT US</span><h1 className="serif">Wellness, with<br /><em>you at the centre.</em></h1></div>
      </section>
      <section className="story section-pad"><div className="wrap story-grid">
        <div className="story-copy"><span className="eyebrow">OUR STORY</span><h2 className="serif">A softer kind<br />of <em>luxury.</em></h2><p className="body-copy">{BRAND_NAME} began with a simple thought: what if a spa could feel less like an appointment and more like being truly looked after?</p><p className="body-copy">On Victoria Island, Lagos, we created a sanctuary for small, restorative pauses. Somewhere to put down the day, feel welcome just as you are, and leave a little lighter than you came.</p><p className="body-copy">Our therapists bring skill, care and intuition to every treatment. No two people arrive needing the same thing, so no two experiences should feel exactly alike.</p><Link className="pill-button outline" href="/booking">Experience {BRAND_NAME} <ArrowRight size={14} /></Link></div>
        <div className="story-image"><Image alt="Spa details prepared with care for a restorative treatment" src="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1100&q=85" fill sizes="(max-width: 700px) 100vw, 50vw" className="image-cover" /><span className="image-note serif">Come as you are.<br /><em>Leave feeling like you.</em></span></div>
      </div></section>
      <section className="values section-pad"><div className="wrap"><div className="values-heading"><span className="eyebrow">WHAT GUIDES US</span><h2 className="serif">The feeling behind<br />every <em>ritual.</em></h2></div><div className="values-grid">{values.map(({icon: Icon,title,text},i)=><article className="value-card" key={title}><span className="value-number">0{i+1}</span><Icon size={22} strokeWidth={1.3}/><h3 className="serif">{title}</h3><p className="body-copy">{text}</p></article>)}</div></div></section>
      <style jsx>{`
        .about-hero{height:470px;position:relative;display:flex;align-items:center;color:white}.about-hero :global(img){filter:brightness(.5);object-position:center 48%}.about-shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(35,29,24,.6),transparent)}
        .about-title{position:relative;margin-left:max(11vw,30px)}.about-title .eyebrow{color:#ead8ba}.about-title h1{font-size:clamp(52px,7vw,86px);font-weight:400;line-height:1.08;margin:20px 0}.about-title h1 em{color:#d9c09a}
        .story{background:var(--paper)}.story-grid{display:grid;grid-template-columns:.85fr 1fr;align-items:center;gap:10%}.story-copy{max-width:450px}.story-copy h2{font-size:clamp(46px,5vw,65px);font-weight:400;line-height:1.08;margin:20px 0}.story-copy h2 em,.values-heading h2 em{color:var(--rose)}.story-copy .body-copy{font-size:16px;margin:0 0 15px}.story-copy :global(.pill-button){margin-top:14px}
        .story-image{height:590px;position:relative}.story-image :global(img){object-position:center}.image-note{position:absolute;bottom:24px;left:24px;color:white;font-size:25px;text-shadow:0 1px 8px #0008}.image-note em{font-weight:400;color:#ead4b0}
        .values{background:#f1ede5}.values-heading{text-align:center;margin-bottom:52px}.values-heading h2{font-size:clamp(42px,5vw,60px);font-weight:400;line-height:1.1;margin:16px 0}.values-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:25px}.value-card{position:relative;border-top:1px solid #d6cec2;padding:30px 15px 10px 0}.value-number{position:absolute;right:4px;top:29px;font-size:12px;color:var(--muted);letter-spacing:.1em}.value-card :global(svg){color:var(--rose)}.value-card h3{font-size:25px;font-weight:400;margin:20px 0 10px}.value-card p{font-size:12px;max-width:320px}
        @media(max-width:700px){.about-hero{height:400px}.about-title{margin:0 24px}.story-grid{grid-template-columns:1fr;gap:40px}.story-image{height:420px}.values-grid{grid-template-columns:1fr;gap:12px}.value-card{padding:25px 0}}
      `}</style>
    </>
  );
}
