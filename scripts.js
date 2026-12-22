const themeButton = document.querySelector('#theme');

function setDarkMode(enabled) {
  document.documentElement.classList.toggle('dark', enabled);
  themeButton.setAttribute('aria-pressed', String(enabled));
}

try {
  setDarkMode(localStorage.getItem('blog.theme') === 'dark');
} catch {
  // The theme switch still works when browser storage is blocked.
}

themeButton.addEventListener('click', () => {
  const dark = !document.documentElement.classList.contains('dark');
  setDarkMode(dark);
  try {
    localStorage.setItem('blog.theme', dark ? 'dark' : 'light');
  } catch {
    // Keep this preference for the current page only.
  }
});
