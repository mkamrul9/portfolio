export const THEME_STORAGE_KEY = "kamrul-theme";

// Run before the page paints so a saved dark preference does not flash light.
export const themeScript = `(()=>{try{const saved=localStorage.getItem('${THEME_STORAGE_KEY}');const theme=saved==='dark'||saved==='light'?saved:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme}catch{document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}})()`;
