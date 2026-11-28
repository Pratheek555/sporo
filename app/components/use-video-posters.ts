"use client";

import { useEffect, type RefObject } from "react";

/** Video preload="none" still downloads every poster, even far below the fold. */
export function useVideoPosters(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const videos = root.current?.querySelectorAll<HTMLVideoElement>("video[data-poster]");
    if (!videos?.length) return;

    const showPoster = (video: HTMLVideoElement) => {
      if (video.dataset.poster) video.poster = video.dataset.poster;
    };
    if (typeof IntersectionObserver !== "function") {
      videos.forEach(showPoster);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        showPoster(entry.target as HTMLVideoElement);
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "300px" });
    videos.forEach(video => observer.observe(video));
    return () => observer.disconnect();
  }, [root]);
}
