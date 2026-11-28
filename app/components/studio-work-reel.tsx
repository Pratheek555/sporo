"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import type { Dictionary } from "../lib/i18n/dictionaries/en";
import { useLocalePath } from "../lib/i18n/locale-context";
import { format } from "../lib/i18n/text";
import { useVideoPosters } from "./use-video-posters";
import { useVisibleVideo } from "./use-visible-video";
import { prepareMutedVideo } from "./video-playback";
import StudioVideoPlayer from "./studio-video-player";

type ReelStrings = Dictionary["studio"]["reel"];

// Swap `src`, `poster` and `duration` here, and the matching titles in the
// dictionaries (`studio.reel.items`).
const clips = [
  { src: "/media/work-reel/clip-01.mp4", poster: "/media/work-reel/clip-01.jpg", duration: "00:18" },
  { src: "/media/work-reel/clip-02.mp4", poster: "/media/work-reel/clip-02.jpg", duration: "00:21" },
  { src: "/media/work-reel/clip-03.mp4", poster: "/media/work-reel/clip-03.jpg", duration: "00:24" },
  { src: "/media/work-reel/4.MP4", poster: "/media/work-reel/4.jpg", duration: "00:09" },
  { src: "/media/work-reel/5.MP4", poster: "/media/work-reel/5.jpg", duration: "00:19" },
];

type Clip = (typeof clips)[number] & { number: string; title: string; note: string };

const pad = (value: number) => String(value).padStart(2, "0");

export default function StudioWorkReel({ t }: { t: ReelStrings }) {
  const href = useLocalePath();
  const reel: Clip[] = clips.map((clip, index) => ({ ...clip, number: pad(index + 1), ...t.items[index] }));

  const strip = useRef<HTMLOListElement>(null);
  useVideoPosters(strip);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [openClip, setOpenClip] = useState<Clip | null>(null);

  // Observe the selected video, not the entire tall section. Cleanup pauses the
  // previous clip; the shared controller handles WebKit policy and gesture retries.
  const { play: playPreview } = useVisibleVideo(strip, !openClip, {
    videoSelector: `video[data-clip="${active}"]`,
  });

  useEffect(() => {
    const element = dialog.current;
    if (!openClip || !element) return;
    if (typeof element.showModal === "function") element.showModal();
    else element.setAttribute("open", "");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      if (typeof element.close === "function") element.close();
      else element.removeAttribute("open");
      document.body.style.overflow = previousOverflow;
    };
  }, [openClip]);

  useEffect(() => () => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
  }, []);

  const cardAt = (index: number) => strip.current?.children[index] as HTMLElement | undefined;

  const scrollToClip = useCallback((index: number) => {
    const list = strip.current;
    const card = list?.children[index] as HTMLElement | undefined;
    const first = list?.children[0] as HTMLElement | undefined;
    if (!list || !card || !first) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left: card.offsetLeft - first.offsetLeft, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const select = (index: number, scroll = true) => {
    const next = (index + reel.length) % reel.length;
    const video = videos.current[next];
    // A lazy clip has no seekable media yet; older WebKit can reject that seek.
    if (video && next !== active && video.readyState >= 1) video.currentTime = 0;
    setActive(next);
    if (scroll) scrollToClip(next);
  };

  // After a manual swipe or scroll settles, keep the active clip if it's still fully
  // in view; otherwise hand over to the first clip that is.
  const onStripScroll = () => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const list = strip.current;
      if (!list) return;
      const bounds = list.getBoundingClientRect();
      const inView = (index: number) => {
        const box = cardAt(index)?.getBoundingClientRect();
        return Boolean(box && box.left >= bounds.left - 2 && box.right <= bounds.right + 2);
      };
      if (inView(active)) return;
      const first = reel.findIndex((_, index) => inView(index));
      if (first !== -1) setActive(first);
    }, 160);
  };

  const onEnded = (index: number) => {
    if (index !== active) return;
    if (held) {
      playPreview();
      return;
    }
    select(index + 1);
  };

  const onTimeUpdate = (index: number) => {
    const video = videos.current[index];
    const card = cardAt(index);
    if (!video || !card || !video.duration) return;
    card.style.setProperty("--reel-progress", String(video.currentTime / video.duration));
  };

  return (
    <section id="work" className="studio-reel" aria-labelledby="studio-reel-title">
      <div className="studio-reel__content">
        <div className="studio-reel__eyebrow">
          <span><i /> {t.eyebrow}</span>
          <span>{format(t.index, { total: pad(reel.length) })}</span>
        </div>

        <header className="studio-reel__heading">
          <h2 id="studio-reel-title">
            <span>{t.heading[0]}</span>{" "}
            <span>{t.heading[1]}<em>{t.heading[2]}</em></span>
          </h2>
          <div className="studio-reel__intro">
            <p>{t.intro}</p>
            <p>{t.note}</p>
          </div>
        </header>

        <div className="studio-reel__controls">
          <span className="studio-reel__counter" aria-live="polite">
            <b>{reel[active].number}</b> / {pad(reel.length)}
            <span>{reel[active].title}</span>
          </span>
          <div>
            <button type="button" aria-label={t.previous} onClick={() => select(active - 1)}>←</button>
            <button type="button" aria-label={t.next} onClick={() => select(active + 1)}>→</button>
          </div>
        </div>
      </div>

      <ol
        ref={strip}
        className="studio-reel__strip"
        aria-label={t.label}
        onScroll={onStripScroll}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setHeld(true); }}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
        }}
      >
        {reel.map((clip, index) => (
          <li
            key={clip.number}
            className="studio-reel__item"
            data-active={index === active || undefined}
            style={{ "--reel-progress": 0 } as CSSProperties}
          >
            <button
              type="button"
              className="studio-reel__card"
              aria-label={format(t.watch, { title: clip.title })}
              aria-haspopup="dialog"
              onClick={() => setOpenClip(clip)}
              onPointerEnter={(event) => { if (event.pointerType === "mouse" && index !== active) select(index, false); }}
              onFocus={() => { if (index !== active) select(index, false); }}
            >
              <video
                ref={(element) => { prepareMutedVideo(element); videos.current[index] = element; }}
                data-src={clip.src}
                data-clip={index}
                data-poster={clip.poster}
                muted
                playsInline
                loop={held && index === active}
                preload="none"
                aria-hidden="true"
                onEnded={() => onEnded(index)}
                onTimeUpdate={() => onTimeUpdate(index)}
              />
              <span className="studio-reel__progress" aria-hidden="true"><i /></span>
              <span className="studio-reel__meta" aria-hidden="true">
                <span>{clip.number}</span>
                <span>{clip.duration}</span>
              </span>
              <span className="studio-reel__play" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="m9 5 11 7-11 7V5Z" /></svg>
              </span>
            </button>
            <div className="studio-reel__caption">
              <h3>{clip.title}</h3>
              <p>{clip.note}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="studio-reel__content studio-reel__bottom">
        <span>{t.note}</span>
        <Link href={href("/contact")}>{t.cta} <span aria-hidden="true">↗</span></Link>
      </div>

      <dialog
        ref={dialog}
        className="studio-film-dialog"
        aria-labelledby="studio-reel-dialog-title"
        onClose={() => setOpenClip(null)}
        onClick={(event) => { if (event.target === event.currentTarget) setOpenClip(null); }}
      >
        {openClip && (
          <div className="studio-film-dialog__content">
            <header>
              <div>
                <span>{format(t.clipNumber, { number: openClip.number })}</span>
                <h2 id="studio-reel-dialog-title">{openClip.title}</h2>
              </div>
              <button type="button" autoFocus aria-label={t.closeClip} onClick={() => setOpenClip(null)}>
                {t.close} <span aria-hidden="true">×</span>
              </button>
            </header>
            <StudioVideoPlayer key={openClip.number} src={openClip.src} poster={openClip.poster} title={openClip.title} playLabel={format(t.watch, { title: openClip.title })} failedLabel={t.failed} openDirectlyLabel={t.openDirectly} />
            <p>{openClip.note}</p>
          </div>
        )}
      </dialog>
    </section>
  );
}
