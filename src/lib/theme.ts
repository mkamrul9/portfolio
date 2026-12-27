export const THEME_STORAGE_KEY = "kamrul-theme";

// A tap on Kick off before the page is awake only jumps to the story; this
// remembers it, so the match can still start (see MatchStage).
export const kickoffScript = `addEventListener('click',e=>{e.target.closest&&e.target.closest('[data-kickoff]')&&(document.documentElement.dataset.kickoff='')},true)`;

// Run before the page paints so a saved dark preference does not flash light.
export const themeScript = `(()=>{try{const saved=localStorage.getItem('${THEME_STORAGE_KEY}');const theme=saved==='dark'||saved==='light'?saved:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme}catch{document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}})()`;
