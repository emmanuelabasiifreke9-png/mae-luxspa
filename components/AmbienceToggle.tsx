"use client";

import { useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const AMBIENCE_URL = "https://assets.mixkit.co/active_storage/sfx/61/61-preview.mp3";
const MIXKIT_TRACK_URL = "https://mixkit.co/free-sound-effects/nature/";
const MIXKIT_LICENSE_URL = "https://mixkit.co/license/#sfxFree";

export function AmbienceToggle() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState("");

  async function toggleAudio() {
    const audio = audioRef.current;
    if (!audio) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
      setMessage("");
      return;
    }

    try {
      audio.volume = 0.16;
      await audio.play();
      setPlaying(true);
      setMessage("");
    } catch {
      setPlaying(false);
      setMessage("Sound couldn’t load. Please try again.");
    }
  }

  return (
    <div className="ambience">
      <audio
        ref={audioRef}
        src={AMBIENCE_URL}
        loop
        preload="none"
        onError={() => {
          setPlaying(false);
          setMessage("Sound couldn’t load. Please try again.");
        }}
        onPause={() => setPlaying(false)}
      />
      <button
        aria-pressed={playing}
        className="ambience-toggle"
        onClick={toggleAudio}
        type="button"
      >
        <span className={playing ? "sound-icon sound-active" : "sound-icon"}>
          {playing ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <i /><i /><i />
        </span>
        <span>{playing ? "AMBIENCE ON" : "AMBIENCE OFF"}</span>
      </button>
      <span className="ambience-credit">
          <a href={MIXKIT_TRACK_URL} target="_blank" rel="noreferrer">Soft water ASMR · Mixkit</a>
        {" · "}
        <a href={MIXKIT_LICENSE_URL} target="_blank" rel="noreferrer">License</a>
      </span>
      {message && <span className="ambience-message" role="status">{message}</span>}
      <style jsx>{`
        .ambience{position:fixed;z-index:30;right:22px;bottom:18px;display:flex;flex-direction:column;align-items:flex-end;gap:7px}
        .ambience-toggle{display:flex;align-items:center;gap:10px;padding:10px 13px;border:1px solid rgba(244,224,193,.58);background:rgba(41,33,28,.94);box-shadow:0 6px 24px rgba(32,25,20,.2);backdrop-filter:blur(9px);color:#fff3dd;font-size:11px;letter-spacing:.16em;cursor:pointer;transition:background .2s,border-color .2s}
        .ambience-toggle:hover{background:rgba(153,101,61,.64);border-color:#e3c18d}
        .sound-icon{height:16px;display:flex;align-items:center;gap:2px;color:#e4c28e}
        .sound-icon i{display:block;width:2px;height:4px;background:currentColor;border-radius:2px}
        .sound-icon i:nth-of-type(2){height:8px}.sound-icon i:nth-of-type(3){height:5px}
        .sound-active i{animation:sound-wave .8s ease-in-out infinite alternate}
        .sound-active i:nth-of-type(2){animation-delay:.2s}.sound-active i:nth-of-type(3){animation-delay:.4s}
        .ambience-credit{font-size:11px;color:#f2e5d4;letter-spacing:.03em;text-shadow:0 1px 5px #000;background:rgba(41,33,28,.86);padding:4px 7px}
        .ambience-credit a{text-decoration:underline;text-underline-offset:2px}
        .ambience-message{font-size:12px;color:#ffe1d8}
        @keyframes sound-wave{to{height:13px}}
        @media(max-width:760px){.ambience{right:12px;bottom:12px}.ambience-toggle{padding:9px 10px}}
        @media(prefers-reduced-motion:reduce){.sound-active i{animation:none}}
      `}</style>
    </div>
  );
}
