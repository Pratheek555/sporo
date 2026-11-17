"use client";

import { useRef, useState } from "react";
import { useVisibleVideo } from "./use-visible-video";
import { prepareMutedVideo } from "./video-playback";

type PlayerProps = {
  src: string;
  poster: string;
  title: string;
  playLabel: string;
  failedLabel: string;
  openDirectlyLabel: string;
};

/** A requested film keeps native controls and a direct tap-to-play path on WebKit. */
export default function StudioVideoPlayer({ src, poster, title, playLabel, failedLabel, openDirectlyLabel }: PlayerProps) {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  // Opening a film is an explicit request, so viewport size/reduced motion do not
  // disable it. Start muted because the dialog mounts after the opening click.
  const { needsPlay, play } = useVisibleVideo(root, !failed, { mediaQuery: "all" });

  return (
    <div ref={root} className="studio-video-player">
      {failed ? (
        <p className="studio-film-dialog__error">{failedLabel} <a href={src}>{openDirectlyLabel}</a></p>
      ) : (
        <>
          <video ref={prepareMutedVideo} poster={poster} controls muted playsInline preload="metadata" aria-label={title} onError={() => setFailed(true)}>
            <source src={src} type="video/mp4" onError={() => setFailed(true)} />
          </video>
          {needsPlay && <button type="button" className="studio-video-play" onClick={play}>{playLabel} <span aria-hidden="true">▶</span></button>}
        </>
      )}
    </div>
  );
}
