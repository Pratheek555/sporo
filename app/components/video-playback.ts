/** Set both the content attribute and live properties before WebKit selects/plays media. */
export function prepareMutedVideo(video: HTMLVideoElement | null) {
  if (!video) return;
  video.defaultMuted = true;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
}

export async function playMutedVideo(video: HTMLVideoElement) {
  prepareMutedVideo(video);
  await video.play();
}

/** Safari before 14 only exposes the legacy MediaQueryList listener methods. */
export function onMediaChange(media: MediaQueryList, listener: () => void) {
  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }
  media.addListener(listener);
  return () => media.removeListener(listener);
}
