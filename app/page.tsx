"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { HeroWallpaper } from "@/components/HeroWallpaper";
import { AmbienceToggle } from "@/components/AmbienceToggle";
import { BRAND_NAME } from "@/lib/brand";

const experiences = [
  { title: "Swedish Massage", type: "60–90 minutes · Full-body relaxation", img: "https://images.unsplash.com/photo-1639162906614-0603b0ae95fd?auto=format&fit=crop&w=900&q=82" },
  { title: "Aromatherapy Massage", type: "60–90 minutes · Rest & restore", img: "https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=900&q=82" },
];

const galleryPhotos = [
  { src: "/spa-images/spa-detail.jpg", alt: "A foot ritual with petals and shells" },
  { src: "/spa-images/spa-view.jpg", alt: "A treatment room" },
  { src: "/spa-images/floral-pedicure.jpg", alt: "A pedicure soak with roses" },
  { src: "/spa-images/spa-relaxation.jpg", alt: "A quiet spa interior" },
  { src: "/spa-images/pedicure-spa.jpg", alt: "A pedicure in progress" },
  { src: "/spa-images/manicure.jpg", alt: "A manicure in progress" },
  { src: "/spa-images/pedicure-ritual.jpg", alt: "A colourful pedicure ritual" },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <HeroWallpaper />
        <div className="hero-copy">
          <span className="hero-kicker">A SANCTUARY IN THE HEART OF VICTORIA ISLAND</span>
          <h1 className="serif">Come back<br />to <em>yourself.</em></h1>
          <p>Time slows down here. Discover thoughtful rituals, intuitive care, and a little room to breathe — whenever you need it.</p>
          <div className="hero-actions">
            <Link href="/services" className="pill-button">Explore all 17 treatments <ArrowRight size={14} /></Link>
            <Link className="hero-text-link" href="/about">Get to know us <span>↗</span></Link>
          </div>
        </div>
        <a href="#welcome" className="scroll-cue" aria-label="Scroll to discover"><ArrowDown size={16} /><span>SCROLL TO EXHALE</span></a>
      </section>

      <section id="welcome" className="welcome section-pad">
        <div className="wrap welcome-grid">
          <div className="welcome-photo-wrap">
            <Image alt="A pedicure soak with roses" src="/spa-images/floral-pedicure.jpg" fill sizes="(max-width: 700px) 100vw, 50vw" className="image-cover" />
            <div className="photo-caption"><span className="serif">A little room for you.</span><span>ROYAL XTASY SPA · VICTORIA ISLAND</span></div>
          </div>
          <motion.div className="welcome-copy" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: .7 }}>
            <span className="eyebrow">THE ART OF FEELING WELL</span>
            <h2 className="serif">An invitation to<br /><em>let go.</em></h2>
            <p className="body-copy">{BRAND_NAME} is a considered escape from the noise of everyday. A place where expert hands, beautiful surroundings and unhurried time come together — all with you at the centre.</p>
            <p className="body-copy">We believe care should feel personal, never prescribed. Tell us what you need, and we’ll make space for it.</p>
            <Link className="under-link" href="/about">Get to know us <ArrowRight size={15} /></Link>
            <div className="welcome-stats"><div><strong>24/7</strong><small>OPEN, DAY AND NIGHT</small></div><i /><div><strong>17</strong><small>SIGNATURE RITUALS</small></div></div>
          </motion.div>
        </div>
      </section>

      <section className="rituals section-pad">
        <div className="wrap">
          <div className="section-title"><div><span className="eyebrow">A MOMENT, MADE YOURS</span><h2 className="serif">Find your <em>ritual.</em></h2></div><Link className="under-link experience-cta desktop-link" href="/services">View all experiences <ArrowRight size={15} /></Link></div>
          <div className="ritual-grid">
            {experiences.map((item, index) => (
              <motion.article key={item.title} className="ritual-card" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .55, delay: index * .12 }}>
                <Link href={`/booking?service=${encodeURIComponent(item.title)}`} className="ritual-image" style={{ position: "relative" }}>
                  <Image alt={`${item.title} spa experience`} src={item.img} fill sizes="(max-width: 760px) 90vw, 46vw" className="image-cover" />
                  <span className="card-arrow"><ArrowRight size={16} /></span>
                </Link>
                <div className="ritual-info"><div><h3 className="serif">{item.title}</h3><span>{item.type}</span></div></div>
              </motion.article>
            ))}
          </div>
          <Link className="under-link experience-cta mobile-link" href="/services">View all experiences <ArrowRight size={15} /></Link>
        </div>
      </section>

      <section className="spa-gallery section-pad">
        <div className="wrap">
          <div className="section-title gallery-title">
            <div><span className="eyebrow">A GLIMPSE INSIDE</span><h2 className="serif">Little moments<br /><em>of {BRAND_NAME}.</em></h2></div>
            <p className="body-copy">A few of the details, rituals and quiet corners<br />that make this space feel like yours.</p>
          </div>
          <div className="gallery-grid">
            {galleryPhotos.map((photo, index) => (
              <motion.figure
                className={`gallery-tile gallery-tile-${index + 1}`}
                key={`${photo.src}-${index}`}
                style={{ position: "relative" }}
                initial={{ opacity: 0, y: 24, scale: .98, borderColor: "transparent" }}
                whileInView={{ opacity: 1, y: 0, scale: 1, borderColor: "var(--rose-dark)" }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: .65, delay: (index % 3) * .1, borderColor: { duration: .3 } }}
              >
                <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 700px) 45vw, 33vw" className="image-cover" />
                <span>0{index + 1}</span>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      <section className="closing">
        <Image alt="" src="/spa-images/pedicure-ritual.jpg" fill sizes="100vw" className="image-cover closing-photo" />
        <div className="closing-overlay" />
        <div className="closing-copy"><span className="eyebrow">YOUR NEXT EXHALE IS CLOSER THAN YOU THINK</span><h2 className="serif">Make a little<br /><em>space for you.</em></h2><Link href="/booking" className="pill-button">Book your experience <ArrowRight size={14} /></Link></div>
      </section>
      <AmbienceToggle />

      <style jsx>{`
        .hero{height:min(760px,calc(100vh - 114px));min-height:620px;position:relative;isolation:isolate;overflow:hidden;background:#29211c;color:white;display:flex;align-items:center}
        .hero-copy{position:relative;z-index:2;margin-left:max(11vw,30px);max-width:640px;padding-bottom:16px}
        .hero-copy>*{animation:hero-reveal 1s cubic-bezier(.2,.7,.2,1) .1s both}
        .hero-copy>:nth-child(2){animation-delay:.22s}.hero-copy>:nth-child(3){animation-delay:.34s}.hero-copy>:nth-child(4){animation-delay:.46s}
        @keyframes hero-reveal{from{opacity:0;transform:translateY(22px)}}
        .hero-kicker{font-size:13px;letter-spacing:.25em;color:#ead8ba}
        .hero h1{font-size:clamp(64px,8.5vw,104px);font-weight:400;line-height:.98;letter-spacing:-.04em;margin:22px 0}
        .hero h1 em,.welcome h2 em,.section-title h2 em,.closing h2 em{font-weight:400;color:#efc985}
        .hero-copy p{max-width:390px;color:#f0e5d7;font-size:16px;line-height:1.8;text-shadow:0 2px 12px rgba(20,14,9,.5)}
        .hero-actions{display:flex;align-items:center;gap:28px;margin-top:25px}
        .hero-actions :global(.pill-button){background:#f8f5ee;color:#342e28;border-color:#f8f5ee}
        .hero-actions :global(.pill-button:hover){background:transparent;color:white}
        :global(.hero-text-link){font-size:12px;letter-spacing:.08em;color:#f0e9df}:global(.hero-text-link) span{padding-left:8px;color:#d7bd93}
        .scroll-cue{position:absolute;z-index:3;bottom:38px;left:50%;transform:translateX(-50%);display:flex;gap:10px;align-items:center;color:#f4eadc;font-size:11px;letter-spacing:.18em}
        .welcome{background:var(--paper)}
        .welcome-grid{display:grid;grid-template-columns:1fr .85fr;align-items:center;gap:8%}
        .welcome-photo-wrap{height:500px;position:relative}
        .welcome-photo-wrap :global(img){object-position:center}
        .photo-caption{position:absolute;bottom:0;left:0;right:0;padding:25px 24px;background:linear-gradient(transparent,rgba(34,28,23,.55));color:white;display:flex;align-items:end;justify-content:space-between}
        .photo-caption .serif{font-size:25px}.photo-caption span:last-child{font-size:11px;letter-spacing:.18em}
        :global(.welcome-copy){max-width:430px}.welcome h2,.section-title h2{font-size:clamp(42px,5vw,58px);font-weight:400;line-height:1.1;margin:20px 0}
        .welcome h2 em,.section-title h2 em{color:var(--rose)}
        :global(.welcome-copy) .body-copy{font-size:16px;margin:0 0 15px}
        .welcome-stats{display:flex;align-items:center;gap:25px;border-top:1px solid var(--line);margin-top:32px;padding-top:20px}
        .welcome-stats div{display:flex;flex-direction:column;gap:5px}.welcome-stats strong{font:400 27px Arial,Helvetica,sans-serif;color:var(--rose-dark)}.welcome-stats small{font-size:13px;letter-spacing:.14em;color:var(--muted)}
        .welcome-stats i{height:34px;width:1px;background:var(--line)}
        .rituals{background:#f2eee7}
        .section-title{display:flex;align-items:end;justify-content:space-between;margin-bottom:32px}
        .section-title h2{margin-bottom:0}
        .rituals :global(.experience-cta){gap:14px;margin-top:0;padding:13px 18px;border:1px solid rgba(119,78,68,.42);border-radius:2px;background:rgba(255,255,255,.55);box-shadow:0 0 0 4px rgba(255,255,255,.5),0 5px 16px rgba(65,49,39,.06);transition:gap .2s,color .2s,background .2s,box-shadow .2s,transform .2s}
        .rituals :global(.experience-cta:hover){gap:19px;background:var(--rose-dark);border-color:var(--rose-dark);color:#fff;box-shadow:0 0 0 4px rgba(119,78,68,.12),0 7px 18px rgba(65,49,39,.12);transform:translateY(-2px)}
        .rituals :global(.experience-cta:focus-visible){outline:2px solid var(--rose-dark);outline-offset:5px}
        .ritual-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px;max-width:920px;margin:0 auto}
        :global(.ritual-image){height:330px;display:block;position:relative;overflow:hidden}
        :global(.ritual-image) :global(img){transition:transform .7s cubic-bezier(.2,.7,.2,1)}:global(.ritual-image:hover) :global(img){transform:scale(1.05)}
        .card-arrow{position:absolute;right:14px;bottom:14px;width:39px;height:39px;background:var(--paper);display:grid;place-items:center;color:var(--rose-dark);transition:transform .2s}
        :global(.ritual-image:hover) .card-arrow{transform:translateX(4px)}
        .ritual-info{padding:20px 0;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:1px solid #ddd6cc}
        .ritual-info h3{margin:0 0 7px;font-size:21px;font-weight:400}.ritual-info span{font-size:12px;color:var(--muted);letter-spacing:.05em}
        :global(.mobile-link){display:none}
        .closing{height:440px;position:relative;overflow:hidden;display:grid;place-items:center;text-align:center;color:white}
        :global(.closing-photo){object-fit:cover;object-position:center 54%;filter:brightness(.55)}
        .closing-overlay{position:absolute;inset:0;background:rgba(34,29,25,.35)}
        .closing-copy{position:relative;z-index:1}.closing-copy .eyebrow{color:#e8d2ae}
        .closing h2{font-size:clamp(54px,8vw,86px);font-weight:400;line-height:1.04;margin:23px 0 30px}.closing h2 em{color:#ead4b0}
        .closing-copy :global(.pill-button){background:transparent;border-color:#e8dccb;color:white}.closing-copy :global(.pill-button:hover){background:#f8f5ee;color:#342e28}
        .spa-gallery{background:#eee5d8}
        .gallery-title{align-items:end}
        .gallery-title>p{font-size:12px;line-height:1.9;margin:0 0 7px;text-align:right}
        .gallery-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:240px;gap:11px}
        :global(.gallery-tile){position:relative;margin:0;overflow:hidden;background:#d7c8b3;border:2px solid transparent}
        :global(.gallery-tile) :global(img){transition:transform .8s cubic-bezier(.2,.7,.2,1),filter .5s;filter:saturate(1.1) contrast(1.04)}
        :global(.gallery-tile:hover) :global(img){transform:scale(1.07);filter:saturate(1.2) contrast(1.06)}
        :global(.gallery-tile) span{position:absolute;bottom:12px;left:14px;color:#fff;font-size:13px;letter-spacing:.18em;text-shadow:0 1px 5px #000}
        :global(.gallery-tile-1){grid-row:span 2}
        @media(max-width:760px){.photo-caption span:last-child{display:none}.hero{height:calc(86svh - 102px);min-height:560px}.hero-copy{margin-left:26px;margin-right:22px}.hero h1{font-size:72px}.hero-copy p{max-width:320px}.hero-actions{align-items:flex-start;flex-direction:column;gap:19px}.scroll-cue{display:none}.welcome-grid{grid-template-columns:1fr;gap:38px}.welcome-photo-wrap{height:360px}:global(.welcome-copy){max-width:unset}.section-title{align-items:flex-start}:global(.desktop-link){display:none}.ritual-grid{grid-template-columns:1fr;gap:26px}:global(.ritual-image){height:min(340px,80vw)}:global(.mobile-link){display:inline-flex;margin-top:25px}.gallery-title{flex-direction:column;gap:12px}.gallery-title>p{text-align:left;align-self:flex-start}.gallery-grid{grid-template-columns:repeat(2,1fr);grid-auto-rows:145px;gap:8px}.closing{height:400px}.closing h2{font-size:60px}}
        @media(max-width:420px){.hero h1{font-size:60px}.welcome-photo-wrap{height:320px}}
      `}</style>
    </>
  );
}
