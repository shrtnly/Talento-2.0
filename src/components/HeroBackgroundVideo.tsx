import { useEffect, useRef, useState } from 'react';

interface NetworkInformation {
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
  saveData?: boolean;
}

declare global {
  interface Navigator {
    connection?: NetworkInformation;
  }
}

/**
 * HeroBackgroundVideo
 * -------------------
 * Ultra-fast, responsive dual-video background controller for Hero + Header:
 *  - Plays Play-1 first, preloads Play-2 in the background once Play-1 starts,
 *    then crossfades seamlessly Play-1 -> Play-2 -> Play-1 in an infinite loop.
 *  - Serves lightweight 406p mobile streams on small screens or 3G connections,
 *    and crisp 720p streams on desktop.
 *  - Slow-network / pre-load strategy: renders an instant brand gradient +
 *    preloaded first-frame poster with subtle motion; skips video download on
 *    Data-Saver, 2G/slow-2G, or prefers-reduced-motion.
 */
export function HeroBackgroundVideo() {
  const video1Ref = useRef<HTMLVideoElement>(null);
  const video2Ref = useRef<HTMLVideoElement>(null);

  const [activeVideo, setActiveVideo] = useState<1 | 2>(1);
  const [video1Ready, setVideo1Ready] = useState(false);
  const [loadSecondVideo, setLoadSecondVideo] = useState(false);

  const [isMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const [allowVideo] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;

    const prefersReducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const conn = navigator.connection;
    const isVerySlow =
      conn?.saveData === true ||
      conn?.effectiveType === 'slow-2g' ||
      conn?.effectiveType === '2g';

    return !prefersReducedMotion && !isVerySlow;
  });

  const posterSrc = isMobile
    ? '/HeroVideo/mobile-1-poster.jpg'
    : '/HeroVideo/play-1-poster.jpg';
  const video1Src = isMobile
    ? '/HeroVideo/mobile-1-opt.mp4'
    : '/HeroVideo/play-1-desktop.mp4';
  const video2Src = isMobile
    ? '/HeroVideo/mobile-2-opt.mp4'
    : '/HeroVideo/play-2-desktop.mp4';

  // Ensure Video 1 starts cleanly on mount (handles Safari / mobile autoplay policies)
  useEffect(() => {
    if (!allowVideo) return;
    const v1 = video1Ref.current;
    if (!v1) return;
    v1.play().catch(() => {
      // Autoplay blocked by browser policy; crisp poster remains visible
    });
  }, [allowVideo]);

  const handleVideo1Playing = () => {
    if (!video1Ready) {
      setVideo1Ready(true);
      // Start preloading Play-2 only AFTER Play-1 is already playing
      // so initial page load & Play-1 startup get 100% of bandwidth
      setLoadSecondVideo(true);
    }
  };

  const handleVideo1Ended = () => {
    const v2 = video2Ref.current;
    if (v2 && loadSecondVideo) {
      v2.currentTime = 0;
      const playPromise = v2.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setActiveVideo(2);
            if (video1Ref.current) {
              video1Ref.current.currentTime = 0;
            }
          })
          .catch(() => {
            // Fallback: replay video 1 if video 2 isn't ready yet
            if (video1Ref.current) {
              video1Ref.current.currentTime = 0;
              video1Ref.current.play().catch(() => {});
            }
          });
      } else {
        setActiveVideo(2);
      }
    } else if (video1Ref.current) {
      video1Ref.current.currentTime = 0;
      video1Ref.current.play().catch(() => {});
    }
  };

  const handleVideo2Ended = () => {
    const v1 = video1Ref.current;
    if (v1) {
      v1.currentTime = 0;
      const playPromise = v1.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setActiveVideo(1);
            if (video2Ref.current) {
              video2Ref.current.currentTime = 0;
            }
          })
          .catch(() => {});
      } else {
        setActiveVideo(1);
      }
    }
  };

  return (
    <div
      className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#F7F4EC] dark:bg-[#08162A]"
      aria-hidden="true"
    >
      {/* Layer 1: Instant high-priority poster (visible immediately on 0ms & slow networks) */}
      <img
        src={posterSrc}
        alt=""
        fetchPriority="high"
        decoding="async"
        className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
          video1Ready ? 'opacity-0' : 'opacity-100 scale-[1.02]'
        }`}
      />

      {/* Layer 2: Dual-video seamless loop (Desktop: Play-1 -> Play-2, Mobile: Mobile-1 -> Mobile-2) */}
      {allowVideo && (
        <>
          <video
            ref={video1Ref}
            src={video1Src}
            autoPlay
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            poster={posterSrc}
            onPlaying={handleVideo1Playing}
            onEnded={handleVideo1Ended}
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ease-out ${
              video1Ready && activeVideo === 1 ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {loadSecondVideo && (
            <video
              ref={video2Ref}
              src={video2Src}
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              onEnded={handleVideo2Ended}
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ease-out ${
                activeVideo === 2 ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </>
      )}

      {/* Layer 3: Uniform cinematic veil above video to soften bright highlights for crisp text & buttons */}
      <div className="absolute inset-0 bg-[#F7F4EC]/35 dark:bg-[#050E1C]/45 transition-colors duration-200" />

      {/* Layer 4: Directional readability gradient (richer behind left text & buttons, open on right for video) */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#F7F4EC]/88 via-[#F7F4EC]/58 to-transparent dark:from-[#08162A]/85 dark:via-[#08162A]/55 dark:to-transparent transition-colors duration-200" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#F7F4EC]/35 via-transparent to-[#F7F4EC]/85 dark:from-[#08162A]/45 dark:via-transparent dark:to-[#08162A]/90 transition-colors duration-200" />
    </div>
  );
}
