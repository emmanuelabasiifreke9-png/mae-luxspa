"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { BRAND_NAME } from "@/lib/brand";

const wallpaperPhotos = [
  { src: "/spa-images/spa-relaxation.jpg", alt: "A quiet spa interior", objectPosition: "center 35%" },
  { src: "/spa-images/floral-pedicure.jpg", alt: "A pedicure soak with roses", objectPosition: "center 45%" },
  { src: "/spa-images/spa-detail.jpg", alt: "A foot ritual with petals and shells", objectPosition: "center 30%" },
];

export function HeroWallpaper() {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || wallpaperPhotos.length < 2) return;
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % wallpaperPhotos.length),
      7200
    );
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const activePhoto = wallpaperPhotos[active];

  return (
    <div className="hero-wallpaper" aria-label={`Scenes from ${BRAND_NAME}`}>
      <AnimatePresence initial={false}>
        <motion.div
          key={activePhoto.src}
          className="wallpaper-photo"
          style={{ position: "absolute", inset: 0 }}
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 1.12 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 1.5 }, scale: { duration: 8, ease: "linear" } }}
        >
          <Image
            src={activePhoto.src}
            alt={activePhoto.alt}
            className="image-cover"
            fill
            priority={active === 0}
            sizes="100vw"
            style={{ objectFit: "cover", objectPosition: activePhoto.objectPosition }}
          />
        </motion.div>
      </AnimatePresence>
      <div className="wallpaper-grain" />
      <div className="wallpaper-orb wallpaper-orb-one" />
      <div className="wallpaper-orb wallpaper-orb-two" />
      <div className="wallpaper-caption">
        <span>SCENES OF SERENITY</span>
        <div className="wallpaper-dots" aria-label={`Background scene ${active + 1} of ${wallpaperPhotos.length}`}>
          {wallpaperPhotos.map((photo, index) => (
            <button
              aria-label={`Show spa background scene ${index + 1}`}
              aria-pressed={index === active}
              key={photo.src}
              onClick={() => setActive(index)}
              type="button"
            />
          ))}
        </div>
      </div>
      <style jsx>{`
        .hero-wallpaper{position:absolute;inset:0;overflow:hidden;background:#27211d}
        :global(.wallpaper-photo){position:absolute;inset:-2%}
        :global(.wallpaper-photo) :global(img){width:100%;height:100%;object-fit:cover;object-position:center 55%;filter:brightness(.64) saturate(1.18) contrast(1.06)}
        .wallpaper-grain{position:absolute;inset:0;background:linear-gradient(90deg,rgba(23,20,17,.76),rgba(31,25,21,.36) 51%,rgba(28,22,18,.12)),linear-gradient(0deg,rgba(25,21,18,.53),transparent 25%,rgba(29,23,19,.14));}
        .wallpaper-orb{position:absolute;pointer-events:none;border-radius:50%;filter:blur(1px);mix-blend-mode:screen;opacity:.34}
        .wallpaper-orb-one{width:360px;height:360px;right:13%;top:12%;background:radial-gradient(circle at 34% 30%,rgba(247,220,172,.55),rgba(205,145,98,.12) 34%,transparent 70%);animation:orb-drift 12s ease-in-out infinite alternate}
        .wallpaper-orb-two{width:230px;height:230px;right:31%;bottom:7%;background:radial-gradient(circle,rgba(220,162,115,.32),transparent 68%);animation:orb-drift 9s ease-in-out infinite alternate-reverse}
        .wallpaper-caption{position:absolute;z-index:2;right:6vw;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:flex-end;gap:14px;color:#f8e5c4;font-size:11px;letter-spacing:.24em}
        .wallpaper-dots{display:flex;gap:7px}
        .wallpaper-dots button{width:20px;height:2px;padding:0;border:0;background:rgba(255,255,255,.5);cursor:pointer;transition:width .25s,background .25s}
        .wallpaper-dots button[aria-pressed=true]{width:38px;background:#edc98e}
        @keyframes orb-drift{from{transform:translate3d(0,0,0) scale(.92)}to{transform:translate3d(-28px,24px,0) scale(1.08)}}
        @media(max-width:760px){:global(.wallpaper-photo) :global(img){object-position:58% center}.wallpaper-caption>span{display:none}.wallpaper-caption{top:auto;bottom:26px;right:24px;transform:none}.wallpaper-orb-one{right:-15%;top:20%;width:250px;height:250px}.wallpaper-orb-two{right:25%;bottom:5%;width:180px;height:180px}}
        @media(prefers-reduced-motion:reduce){.wallpaper-orb{animation:none}}
      `}</style>
    </div>
  );
}
