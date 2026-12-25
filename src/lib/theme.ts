export type Theme = 'light' | 'dark'

/** localStorage key for the chosen theme. */
export const THEME_STORAGE_KEY = 'ra-theme'

/** Runs before first paint (root layout) so the page never flashes the wrong theme. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;var e=document.documentElement;e.classList.toggle('dark',d);e.style.colorScheme=d?'dark':'light'}catch(_){}})()`
