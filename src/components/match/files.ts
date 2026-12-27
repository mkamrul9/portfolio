const PICTURES = [
  "kit-shade",
  "kit-trim",
  ...["hero", "a", "b", "c"].flatMap((name) => [`${name}-skin`, `${name}-hair`]),
];
/** Players stand a thumb tall on a phone, so most pictures come smaller there. */
const SMALLER = new Set([
  "hero-skin",
  "hero-hair",
  "a-hair",
  "b-hair",
  "c-hair",
  "kit-shade",
  "kit-trim",
]);

export const pictureFile = (name: string, phone: boolean) =>
  `/match/${name}${phone && SMALLER.has(name) ? "-s" : ""}.webp`;
export const BODIES = "/match/team.bin";

/** What the players are made of, in public/match, listed so it can load early. */
const squadFiles = (phone: boolean) => [
  BODIES,
  ...PICTURES.map((name) => pictureFile(name, phone)),
];
/** All of it in bytes, unpacked, to tell how far along the download is. */
export const SQUAD_BYTES = { phone: 924835, full: 1238097 };

export const isPhone = () => Math.min(window.innerWidth, window.innerHeight) < 700;

const FILM_KEY = "match-film";
const FOR_NOW = 3 * 24 * 3600 * 1000;
/** Whether this phone couldn't draw the stadium lately, and gets the film. */
export function needsFilm() {
  try {
    return Date.now() - Number(localStorage.getItem(FILM_KEY)) < FOR_NOW;
  } catch {
    return false;
  }
}
export function rememberFilm() {
  try {
    localStorage.setItem(FILM_KEY, String(Date.now()));
  } catch {
    // Then it finds out again next time.
  }
}

/**
 * Runs in the page's head. The squad sets off once the page has everything it
 * needs itself: on a phone that's seconds before the 3D code can ask for it.
 */
export const squadScript = `location.pathname==='/'&&addEventListener('load',()=>Date.now()-localStorage.getItem('${FILM_KEY}')<${FOR_NOW}||(Math.min(innerWidth,innerHeight)<700?${JSON.stringify(squadFiles(true))}:${JSON.stringify(squadFiles(false))}).forEach(f=>{const l=document.createElement('link');l.rel='preload';l.as='fetch';l.crossOrigin='anonymous';l.fetchPriority='low';l.href=f;document.head.append(l)}))`;

const TRIES = 4;
/** Not a byte from any of the files for this long: something is stuck. */
const SILENCE = 12000;

/**
 * Downloads a set of files and keeps count. A file is asked for again when it
 * fails or the line goes dead, never for merely being slow: on a poor phone
 * connection that would only make a longer queue.
 */
export function downloads(total: number, onShare: (share: number) => void) {
  let received = 0;
  let heard = performance.now();
  const count = (bytes: number) => {
    received += bytes;
    onShare(Math.min(1, Math.max(0, received / total)));
  };
  return async (url: string): Promise<Blob> => {
    for (let tries = 1; ; tries++) {
      const stop = new AbortController();
      const watch = window.setInterval(() => {
        if (performance.now() - heard > SILENCE) stop.abort();
      }, 1000);
      let mine = 0;
      try {
        // A new address, or the browser would wait in line behind the stuck one.
        const r = await fetch(tries > 1 ? `${url}?try=${tries}` : url, { signal: stop.signal });
        if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`);
        const reader = r.body.getReader();
        const parts: BlobPart[] = [];
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          heard = performance.now();
          parts.push(value);
          mine += value.byteLength;
          count(value.byteLength);
        }
        return new Blob(parts, { type: r.headers.get("content-type") ?? "" });
      } catch (error) {
        count(-mine);
        if (tries === TRIES) throw error;
        await new Promise((done) => window.setTimeout(done, 600));
        heard = performance.now();
      } finally {
        window.clearInterval(watch);
      }
    }
  };
}
