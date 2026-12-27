/** What the players are made of, in public/match, listed so it can load early. */
export const SQUAD_FILES = [
  "squad.bin",
  "kit-shade.webp",
  "kit-trim.webp",
  ...["hero", "a", "b", "c"].flatMap((name) => [`${name}-skin.webp`, `${name}-hair.webp`]),
];

/**
 * Runs in the page's head: the squad sets off right after the first paint. On a
 * phone that's seconds before React is awake to ask for it.
 */
export const squadScript = `location.pathname==='/'&&requestAnimationFrame(()=>setTimeout(()=>${JSON.stringify(SQUAD_FILES)}.forEach(f=>{const l=document.createElement('link');l.rel='preload';l.as=f.endsWith('.bin')?'fetch':'image';l.crossOrigin='anonymous';l.fetchPriority='low';l.href='/match/'+f;document.head.append(l)})))`;

const TRIES = 3;
/** Longer than the biggest file takes on a slow phone connection. */
const PATIENCE = 12000;

/**
 * Asks for a file again if it fails or gets stuck on the way, so one bad
 * moment on the network doesn't call the match off. First answer wins.
 */
export function steady<T>(url: string, ask: (url: string) => Promise<T>): Promise<T> {
  return new Promise((done, fail) => {
    let sent = 0;
    let lost = 0;
    let timer = 0;
    const send = () => {
      // A new address, or the browser would wait in line behind the stuck one.
      const address = sent++ ? `${url}?try=${sent}` : url;
      if (sent < TRIES) timer = window.setTimeout(send, PATIENCE);
      ask(address).then(
        (file) => {
          window.clearTimeout(timer);
          done(file);
        },
        (error) => {
          if (++lost === TRIES) return fail(error);
          if (sent === TRIES) return;
          window.clearTimeout(timer);
          timer = window.setTimeout(send, 600);
        },
      );
    };
    send();
  });
}
