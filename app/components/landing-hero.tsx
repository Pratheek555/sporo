"use client";

import { preload } from "react-dom";
import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Dictionary } from "../lib/i18n/dictionaries/en";
import { useLocalePath } from "../lib/i18n/locale-context";
import { useVisibleVideo } from "./use-visible-video";

export default function LandingHero({ t }: { t: Dictionary["hero"] }) {
  const root = useRef<HTMLDivElement>(null);
  const href = useLocalePath();
  preload("/media/landing-poster.avif", { as: "image", fetchPriority: "high" });
  useVisibleVideo(root, true, { afterPageLoad: true });

  return (
    <>
      <div ref={root} className="landing-shell">
        <section id="top" className="hero" aria-labelledby="hero-title">
        <div className="hero-film-frame" aria-hidden="true">
          <video data-src="/media/landing-film.mp4" loop muted playsInline preload="none" poster="/media/landing-poster.avif" />
          <span className="film-index">{t.filmIndex}</span>
          <span className="film-state">{t.filmState}</span>
        </div>

        <div className="hero-peacock" aria-hidden="true">
          <Image
            src="/media/hero-art.avif"
            alt=""
            fill
            loading="eager"
            unoptimized
          />
        </div>

        <div className="hero-stream hero-stream--left" aria-hidden="true">
          {t.streamLeft}
        </div>
        <div className="hero-stream hero-stream--right" aria-hidden="true">
          {t.streamRight}
        </div>

        <div className="hero-content">
          <p className="hero-tagline">{t.tagline}</p>
          <div className="hero-copy">
            <p className="hero-welcome">
              <span>{t.welcome[0]}</span>
              <span className="text-red-500">{t.welcome[1]}</span>
            </p>

            <h1 id="hero-title" className="hero-title">
              <span className="hero-title-seo">{t.titleSeo}</span>
              <span>Spiritual</span>
              <span>Tattoo <span className="text-red-500">Art</span></span>
            </h1>
            <div className="hero-descriptor">
              <h2 className="hero-descriptor-kicker">{t.subtitleSeo}</h2>
              <span className="hero-descriptor-note">{t.descriptorNote}</span>
            </div>
          </div>
          </div>

          <Link
            className="enter-studio"
            href={href("/studio")}
            prefetch={false}
            aria-label={t.enterLabel}
          >
            <svg className="enter-studio-ring" viewBox="0 0 100 100" aria-hidden="true">
              <defs>
                <path id="enter-studio-ring-path" d="M11,50 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" />
              </defs>
              <text>
                <textPath href="#enter-studio-ring-path" textLength="236" lengthAdjust="spacing">
                  {t.ring[0]} <tspan>•</tspan> {t.ring[1]} <tspan>•</tspan>
                </textPath>
              </text>
            </svg>
            <i aria-hidden="true">↗</i>
          </Link>
          </section>
        </div>
      </>
    );
  }
