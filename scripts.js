const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const themeKey = 'blog.theme';
let preference;

function applyTheme() {
  const followSystem = preference !== 'light' && preference !== 'dark';
  const dark = preference === 'dark' || (followSystem && systemTheme.matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('#theme')?.setAttribute('aria-pressed', String(dark));
}

function restoreTheme() {
  try {
    preference = localStorage.getItem(themeKey);
  } catch {
    // Keep the current page's choice when storage is blocked.
  }
  applyTheme();
}

// Set the palette before loading the stylesheet to avoid a flash on navigation.
restoreTheme();
systemTheme.addEventListener('change', applyTheme);
window.addEventListener('storage', event => {
  if (event.key === themeKey || event.key === null) restoreTheme();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) restoreTheme();
});

document.addEventListener('DOMContentLoaded', () => {
  applyTheme();
  document.querySelector('#theme').addEventListener('click', () => {
    preference = 'dark';
    if (document.documentElement.classList.contains('dark')) preference = 'light';
    applyTheme();
    try {
      localStorage.setItem(themeKey, preference);
    } catch {
      // Keep this preference for the current page only.
    }
  });
});
