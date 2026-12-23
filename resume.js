// On the home page: a link to the post the reader left halfway, at the place where
// they stopped. read.js remembers that, in this browser only.
{
  const KEY = "begun";
  const intro = document.querySelector(".intro");
  const line = document.createElement("p");
  line.className = "resume";

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      return saved.filter((post) => /^[a-z0-9-]+$/.test(post?.slug) && typeof post.title === "string");
    } catch {
      return [];
    }
  }

  function show() {
    const [post] = load();
    if (!post) {
      line.remove();
      return;
    }
    const link = document.createElement("a");
    link.href = `posts/${post.slug}.html#go_on`;
    link.textContent = post.title;
    link.lang = post.lang || "en";
    link.dir = "auto";
    const forget = document.createElement("button");
    forget.type = "button";
    forget.textContent = "\u00D7";
    forget.title = "Forget where I left off";
    forget.setAttribute("aria-label", `Forget where I left off in ${post.title}`);
    forget.addEventListener("click", () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(load().filter(({ slug }) => slug !== post.slug)));
      } catch {}
      // One is enough for now. An older one can show up on the next visit.
      line.remove();
    });
    const words = document.createElement("span");
    words.append("Continue reading ", link);
    line.replaceChildren(words, forget);
    intro.append(line);
  }

  show();
  // Back from a post, or it was read in another tab.
  addEventListener("pageshow", ({ persisted }) => {
    if (persisted) show();
  });
  addEventListener("storage", ({ key }) => {
    if (key === KEY || key === null) show();
  });
}
