import { EXERCISE_MEDIA } from '../data/exerciseMedia';

const loadedUrls = new Set<string>();
const inflightUrls = new Map<string, Promise<void>>();

export function markGifLoaded(url: string): void {
  loadedUrls.add(url);
}

export function isGifLoaded(url: string): boolean {
  return loadedUrls.has(url);
}

export function preloadGifUrl(url: string): Promise<void> {
  if (typeof window === 'undefined' || !url) return Promise.resolve();
  if (loadedUrls.has(url)) return Promise.resolve();

  const existing = inflightUrls.get(url);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      loadedUrls.add(url);
      inflightUrls.delete(url);
      resolve();
    };
    img.onerror = () => {
      inflightUrls.delete(url);
      resolve();
    };
    img.src = url;
  });

  inflightUrls.set(url, promise);
  return promise;
}

function isSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

/**
 * Gently preloads exercise GIFs in the background with low concurrency (2 at a time)
 * so opening a movement demo feels instant without competing with initial render.
 */
export function preloadExerciseGifs(
  exerciseIds: string[],
  options?: { includeSecondary?: boolean; immediate?: boolean }
): () => void {
  if (typeof window === 'undefined' || isSaveDataEnabled()) {
    return () => {};
  }

  const urls: string[] = [];
  const seen = new Set<string>();

  for (const id of exerciseIds) {
    const media = EXERCISE_MEDIA[id];
    if (!media) continue;
    if (!loadedUrls.has(media.gifUrl) && !seen.has(media.gifUrl)) {
      seen.add(media.gifUrl);
      urls.push(media.gifUrl);
    }
    if (
      options?.includeSecondary &&
      media.secondaryGifUrl &&
      !loadedUrls.has(media.secondaryGifUrl) &&
      !seen.has(media.secondaryGifUrl)
    ) {
      seen.add(media.secondaryGifUrl);
      urls.push(media.secondaryGifUrl);
    }
  }

  if (urls.length === 0) return () => {};

  let cancelled = false;
  let idleHandle: number | null = null;
  let timeoutHandle: number | null = null;

  const startQueue = () => {
    if (cancelled) return;
    let cursor = 0;
    const concurrency = 2;

    const worker = async () => {
      while (!cancelled && cursor < urls.length) {
        const nextUrl = urls[cursor++];
        await preloadGifUrl(nextUrl);
      }
    };

    for (let i = 0; i < Math.min(concurrency, urls.length); i++) {
      void worker();
    }
  };

  if (options?.immediate) {
    startQueue();
  } else if (typeof window.requestIdleCallback === 'function') {
    idleHandle = window.requestIdleCallback(startQueue, { timeout: 1200 });
  } else {
    timeoutHandle = globalThis.setTimeout(startQueue, 180);
  }

  return () => {
    cancelled = true;
    if (idleHandle !== null && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleHandle);
    }
    if (timeoutHandle !== null) {
      globalThis.clearTimeout(timeoutHandle);
    }
  };
}
