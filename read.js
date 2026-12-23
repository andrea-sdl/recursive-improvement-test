// Remembers in this browser which posts were read to the end, for the All posts
// page, and where the reader stopped in the others. The post offers to go on from
// there, and so does the home page (resume.js).
{
  // The addresses of the posts read to the end.
  const READ = "read";
  // The posts that were begun, the last one first: { slug, title, lang, part, into }.
  // "part" counts the paragraphs, pictures and so on, and "into" is how far down in it.
  const BEGUN = "begun";
  const MOST = 20;
  const slug = location.pathname.split("/").at(-1).replace(/\.html$/, "");
  const prose = document.querySelector(".prose");
  const parts = [...prose.querySelectorAll(":scope > :not(.series, .notes, .mentions, .similar)")];
  // Where on the screen people read, more or less.
  const line = () => innerHeight / 4;

  // Storage can be blocked or full. Then nothing is remembered.
  const load = (key) => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  };
  const save = (key, list) => {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {}
  };
  const otherBegun = () => load(BEGUN).filter((post) => post?.slug !== slug);

  function finish() {
    const read = load(READ);
    if (!read.includes(slug)) save(READ, [...read, slug]);
    if (load(BEGUN).some((post) => post?.slug === slug)) save(BEGUN, otherBegun());
  }

  function keepPlace() {
    if (!parts.length || load(READ).includes(slug)) return;
    // Someone who only looked at the first screen hasn't begun. An earlier place stays.
    if (line() - parts[0].getBoundingClientRect().top < innerHeight) return;
    const part = parts.findLastIndex((element) => element.getBoundingClientRect().top <= line());
    const { top, height } = parts[part].getBoundingClientRect();
    const into = Math.round(Math.min(1, (line() - top) / (height || 1)) * 1000) / 1000;
    const title = document.querySelector("h1.title");
    save(BEGUN, [{ slug, title: title.textContent, lang: title.lang, part, into }, ...otherBegun()].slice(0, MOST));
  }

  function goTo({ part, into }) {
    const element = parts[part];
    const { top, height } = element.getBoundingClientRect();
    scrollTo({ top: scrollY + top + height * into - line(), behavior: "instant" });
    // So that the keyboard and screen readers go on from here too.
    if (!element.hasAttribute("tabindex")) element.tabIndex = -1;
    element.focus({ preventScroll: true });
  }

  function offer(place) {
    const text = document.createElement("p");
    text.className = "go-on";
    text.lang = "en";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "text-button";
    button.textContent = "Continue where you left off";
    button.addEventListener("click", () => {
      text.remove();
      goTo(place);
    });
    text.append(button);
    prose.prepend(text);
  }

  function start() {
    // The links right under the text: once they are on screen, so was the end.
    const end = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      end.disconnect();
      finish();
    });
    end.observe(document.querySelector(".similar"));
    // Also when the page is left or closed.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) keepPlace();
    });

    const place = load(BEGUN).find((post) => post?.slug === slug);
    const known = place && parts[place.part] && place.into >= 0 && place.into <= 1;
    if (location.hash === "#go_on") {
      // Comes from the home page. Reloading should not lead here again.
      try {
        history.replaceState(history.state, "", location.pathname);
      } catch {}
      if (known) goTo(place);
    } else if (known && !location.hash && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
      // After a reload or on the way back the browser is there already.
      offer(place);
    }
  }

  // The browser may prepare the page before anyone opens it, which isn't reading.
  if (document.prerendering) document.addEventListener("prerenderingchange", start, { once: true });
  else start();
}
