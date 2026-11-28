"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "../lib/site";
import type { Dictionary } from "../lib/i18n/dictionaries/en";
import { format } from "../lib/i18n/text";
import { useVideoPosters } from "./use-video-posters";
import { useVisibleVideo } from "./use-visible-video";
import { prepareMutedVideo } from "./video-playback";
import StudioVideoPlayer from "./studio-video-player";

type FilmStrings = Dictionary["studio"]["films"];

// Media and running times are fixed; titles and notes come from the dictionary, in the same order.
const filmMedia = [
  { number: "01", duration: "00:22", src: "/media/studio-films/the-ritual.mp4", poster: "/media/studio-films/the-ritual.jpg" },
  { number: "02", duration: "01:14", src: "/media/middle.mp4", poster: "/media/studio-films/middle.jpg" },
  { number: "03", duration: "00:20", src: "/media/studio-films/living-marks.mp4", poster: "/media/studio-films/living-marks.jpg" },
];

type Film = (typeof filmMedia)[number] & { title: string; note: string };

function FilmCard({ film, t, onSelect, previewsEnabled }: { film: Film; t: FilmStrings; onSelect: (film: Film) => void; previewsEnabled: boolean }) {
  const root = useRef<HTMLButtonElement>(null);
  const [preview, setPreview] = useState(false);
  useVisibleVideo(root, preview && previewsEnabled);

  return (
    <article className={`studio-film studio-film--${film.number}`}>
      <button
        ref={root}
        className="studio-film__frame"
        type="button"
        aria-label={format(t.watch, { title: film.title })}
        aria-haspopup="dialog"
        onClick={() => onSelect(film)}
        onMouseEnter={() => setPreview(true)}
        onMouseLeave={() => setPreview(false)}
        onFocus={() => setPreview(true)}
        onBlur={() => setPreview(false)}
      >
        <video ref={prepareMutedVideo} data-poster={film.poster} muted loop playsInline preload="none" aria-hidden="true">
          <source src={film.src} type="video/mp4" />
        </video>
        <span className="studio-film__topline" aria-hidden="true"><span>ST / {film.number}</span><span>{film.duration}</span></span>
        <span className="studio-film__play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="m9 5 11 7-11 7V5Z" /></svg></span>
        <span className="studio-film__watch" aria-hidden="true">{t.watchFilm} <span>↗</span></span>
      </button>
      <div className="studio-film__caption"><span>{film.number}</span><div><h3>{film.title}</h3><p>{film.note}</p></div></div>
    </article>
  );
}

export default function StudioFilmGallery({ t }: { t: FilmStrings }) {
  const films: Film[] = filmMedia.map((media, index) => ({ ...media, ...t.items[index] }));
  const gallery = useRef<HTMLElement>(null);
  useVideoPosters(gallery);
  const background = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [paused, setPaused] = useState(false);
  const [activeFilm, setActiveFilm] = useState<Film | null>(null);
  useVisibleVideo(background, !paused && !activeFilm);

  useEffect(() => {
    const element = dialog.current;
    if (!activeFilm || !element) return;
    if (typeof element.showModal === "function") element.showModal();
    else element.setAttribute("open", "");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      if (typeof element.close === "function") element.close();
      else element.removeAttribute("open");
      document.body.style.overflow = previousOverflow;
    };
  }, [activeFilm]);

  return (
    <section ref={gallery} id="films" className="studio-film-gallery" aria-labelledby="studio-films-title">
      <div ref={background} className="studio-film-gallery__ambient" aria-hidden="true">
        <video ref={prepareMutedVideo} data-poster="/media/studio-films/film-02.jpg" muted loop playsInline preload="none">
          <source src="/media/studio-films/ambient.mp4" type="video/mp4" />
        </video>
      </div>
      <div className="studio-film-gallery__content">
        <div className="studio-film-gallery__eyebrow"><span><i /> {t.eyebrow}</span><span>{t.journal}</span></div>
        <header className="studio-film-gallery__heading">
          <h2 id="studio-films-title"><span>{t.heading[0]}</span>{" "}<span>{t.heading[1]}<em>{t.heading[2]}</em></span></h2>
          <div className="studio-film-gallery__intro"><p>{t.intro[0]}<br />{t.intro[1]}<br /><span>{t.intro[2]}</span></p></div>
        </header>
        <div className="studio-film-gallery__films">
          {films.map((film) => <FilmCard key={film.number} film={film} t={t} onSelect={setActiveFilm} previewsEnabled={!paused && !activeFilm} />)}
        </div>
        <div className="studio-film-gallery__bottom"><span>{t.made}</span><button className="studio-film-gallery__motion" type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}><span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span> {paused ? t.resume : t.pause}</button><a href={`mailto:${site.email}`}>{t.next} <span>↗</span></a></div>
      </div>
      <dialog ref={dialog} className="studio-film-dialog" aria-labelledby="studio-film-dialog-title" onClose={() => setActiveFilm(null)} onClick={(event) => { if (event.target === event.currentTarget) setActiveFilm(null); }}>
        {activeFilm && <div className="studio-film-dialog__content"><header><div><span>{format(t.filmNumber, { number: activeFilm.number })}</span><h2 id="studio-film-dialog-title">{activeFilm.title}</h2></div><button type="button" autoFocus aria-label={t.closeFilm} onClick={() => setActiveFilm(null)}>{t.close} <span aria-hidden="true">×</span></button></header><StudioVideoPlayer key={activeFilm.number} src={activeFilm.src} poster={activeFilm.poster} title={activeFilm.title} playLabel={t.watchFilm} failedLabel={t.failed} openDirectlyLabel={t.openDirectly} /><p>{activeFilm.note}</p></div>}
      </dialog>
    </section>
  );
}
