// Remembers in this browser which posts were read to the end, for the All posts page.
{
  const KEY = "read";
  const slug = location.pathname.split("/").at(-1).replace(/\.html$/, "");

  function remember() {
    // Storage can be blocked or full. Then the post just isn't marked.
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      const slugs = Array.isArray(saved) ? saved : [];
      if (!slugs.includes(slug)) localStorage.setItem(KEY, JSON.stringify([...slugs, slug]));
    } catch {}
  }

  function watch() {
    // The links right under the text: once they are on screen, so was the end.
    const end = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      end.disconnect();
      remember();
    });
    end.observe(document.querySelector(".similar"));
  }

  // The browser may prepare the page before anyone opens it, which isn't reading.
  if (document.prerendering) document.addEventListener("prerenderingchange", watch, { once: true });
  else watch();
}
