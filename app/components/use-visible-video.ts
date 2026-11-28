"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { onMediaChange, playMutedVideo, prepareMutedVideo } from "./video-playback";

type VideoOptions = {
  afterPageLoad?: boolean;
  mediaQuery?: string;
  videoSelector?: string;
};

/** Decode decorative video only while visible, on larger screens with motion enabled. */
export function useVisibleVideo(
  root: RefObject<HTMLElement | null>,
  enabled = true,
  {
    afterPageLoad = false,
    mediaQuery = "(min-width: 901px) and (prefers-reduced-motion: no-preference)",
    videoSelector = "video",
  }: VideoOptions = {},
) {
  const [needsPlay, setNeedsPlay] = useState(true);
  const manualPlay = useRef<(() => void) | null>(null);
  const play = useCallback(() => manualPlay.current?.(), []);

  useEffect(() => {
    const element = root.current;
    const video = element?.querySelector<HTMLVideoElement>(videoSelector);
    if (!element || !video) return;

    prepareMutedVideo(video);
    const media = window.matchMedia(mediaQuery);
    const canObserve = typeof window.IntersectionObserver === "function";
    let visible = !canObserve;
    let disposed = false;
    let requested = false;
    let started = false;
    const allowed = () => enabled && visible && !document.hidden
      && (requested || (media.matches && (!afterPageLoad || document.readyState === "complete")));
    const update = () => {
      if (disposed) return;
      // Set autoPlay only while eligible, avoiding decoding hidden/disabled previews.
      video.autoplay = allowed();
      if (allowed()) {
        if (!video.paused) return;
        if (!video.getAttribute("src") && video.dataset.src) {
          video.src = video.dataset.src;
        }
        void playMutedVideo(video).then(() => {
          // An old play promise must not pause the next effect's selected video.
          if (!disposed && !allowed()) video.pause();
        }).catch(() => {
          if (!disposed && allowed()) setNeedsPlay(true);
        });
      } else video.pause();
    };
    const playing = () => {
      if (allowed()) { started = true; setNeedsPlay(false); }
      else video.pause();
    };
    const paused = () => { if (!disposed) setNeedsPlay(true); };
    const motionChanged = () => { requested = false; update(); };
    // Do not undo a pause made with native controls on the same click.
    const retry = () => { if (!started) update(); };
    // This calls play() in the click/keyboard event itself, preserving user activation
    // when Safari's autoplay policy (including Low Power Mode) rejects the first try.
    manualPlay.current = () => {
      requested = true;
      visible = true;
      update();
    };
    const observer = canObserve ? new IntersectionObserver(([entry]) => {
      if (disposed || !entry) return;
      visible = entry.isIntersecting;
      update();
    }, { threshold: 0.05 }) : null;
    observer?.observe(video);
    const removeMediaListener = onMediaChange(media, motionChanged);
    video.addEventListener("playing", playing);
    video.addEventListener("pause", paused);
    video.addEventListener("error", paused);
    video.addEventListener("canplay", retry);
    document.addEventListener("visibilitychange", update);
    document.addEventListener("click", retry);
    document.addEventListener("keydown", retry);
    if (afterPageLoad) window.addEventListener("load", update);
    window.addEventListener("pageshow", update);
    update();
    return () => {
      disposed = true;
      manualPlay.current = null;
      observer?.disconnect();
      removeMediaListener();
      video.removeEventListener("playing", playing);
      video.removeEventListener("pause", paused);
      video.removeEventListener("error", paused);
      video.removeEventListener("canplay", retry);
      document.removeEventListener("visibilitychange", update);
      document.removeEventListener("click", retry);
      document.removeEventListener("keydown", retry);
      if (afterPageLoad) window.removeEventListener("load", update);
      window.removeEventListener("pageshow", update);
      video.autoplay = false;
      video.pause();
    };
  }, [root, enabled, afterPageLoad, mediaQuery, videoSelector]);

  return { needsPlay, play };
}
