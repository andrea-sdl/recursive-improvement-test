// The All posts page: search, filter by topic and design, covers or list, random post.
{
  const { drawing, wordsIn } = globalThis.blog;
  const form = document.querySelector(".filters");
  const archive = document.querySelector(".archive");
  const found = document.querySelector(".found");
  const random = document.getElementById("random");
  const clear = document.getElementById("clear");
  // Missing when no post has a topic.
  const topics = form.elements.topic;

  const years = [...document.querySelectorAll(".year")].map((section) => ({
    section,
    jump: document.querySelector(`.years a[href="#${section.id}"]`),
    rows: [...section.querySelectorAll("li")].map((row) => {
      const link = row.querySelector("a");
      const href = link.getAttribute("href");
      const about = row.dataset.topics ?? "";
      // Topics are searched together with the title.
      const title = wordsIn(`${row.querySelector(".row-title").textContent} ${about}`).join(" ");
      return { row, link, href, title, slug: href.replace(".html", ""), design: row.dataset.design, topics: about.split(" ") };
    }),
  }));
  const posts = years.flatMap((year) => year.rows);

  // The index of the words inside the posts is only fetched once someone searches.
  let words = "not loaded";
  function loadWords() {
    if (words !== "not loaded") return;
    words = "loading";
    const script = document.createElement("script");
    script.src = "words.js";
    script.addEventListener("load", () => {
      words = "loaded";
      filter();
    });
    script.addEventListener("error", () => {
      words = "failed";
      filter();
      // The next search tries again.
      words = "not loaded";
      script.remove();
    });
    document.head.append(script);
  }

  /** Posts using a word that starts with these letters, as a map of post to the word. */
  function using(start) {
    const matches = new Map();
    for (const [word, numbers] of Object.entries(globalThis.blog.words ?? {})) {
      // One letter starts too many words, so it has to be the whole word: "a", or the t of "don't".
      if (start.length < 2 ? word !== start : !word.startsWith(start)) continue;
      // Posts are numbered from the oldest, each as the step from the one before.
      // This page lists the newest first.
      let number = 0;
      for (const step of numbers.split(" ")) {
        number += Number.parseInt(step, 36);
        matches.set(posts[posts.length - 1 - number], word);
      }
    }
    return matches;
  }

  function filter() {
    const query = wordsIn(form.q.value);
    const design = form.elements.design.value;
    const topic = topics?.value ?? "";
    if (query.length && words !== "failed") loadWords();
    const inside = query.map(using);
    let count = 0;
    for (const { section, jump, rows } of years) {
      let shown = 0;
      for (const post of rows) {
        const match =
          (!design || post.design === design) &&
          (!topic || post.topics.includes(topic)) &&
          query.every((word, i) => post.title.includes(word) || inside[i].has(post));
        post.row.hidden = !match;
        if (!match) continue;
        shown++;
        // Found inside the text: open the post at that word.
        const first = query.findIndex((word) => word.length > 1 && !post.title.includes(word));
        const href = first < 0 ? post.href : `${post.href}#:~:text=${encodeURIComponent(inside[first].get(post))}`;
        if (post.link.getAttribute("href") !== href) post.link.setAttribute("href", href);
      }
      section.hidden = shown === 0;
      if (jump) jump.hidden = shown === 0;
      count += shown;
    }
    found.textContent =
      count === 0
        ? query.length && words === "loading"
          ? "Searching inside posts…"
          : query.length && words === "failed"
            ? "No titles match, and the search inside posts didn't load."
            : "No posts match."
        : count === 1
          ? "1 post"
          : `${count.toLocaleString("en")} posts`;
    random.hidden = count < 2;
    clear.hidden = !(form.q.value.trim() || design || topic);
  }

  // Covers are drawn when they come near the screen, so thousands of them cost nothing.
  const byRow = new Map(posts.map((post) => [post.row, post]));
  const nearby = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        nearby.unobserve(target);
        draw(byRow.get(target));
      }
    },
    { rootMargin: "600px" },
  );

  function draw({ row, design, slug }) {
    const swatch = row.querySelector(".swatch");
    if (!swatch.firstChild) swatch.innerHTML = drawing(design, slug);
  }

  function show(view) {
    archive.classList.toggle("covers", view === "covers");
    nearby.disconnect();
    if (view === "covers") for (const { row } of posts) nearby.observe(row);
  }

  // The search, the topic and the design are in the address, so a filtered page can be shared.
  function readAddress() {
    const address = new URLSearchParams(location.search);
    form.q.value = address.get("q") ?? "";
    form.elements.design.value = address.get("design") ?? "";
    // Not a design on this page: show everything.
    if (!form.querySelector("[name=design]:checked")) form.elements.design.value = "";
    if (topics) {
      topics.value = address.get("topic") ?? "";
      if (topics.selectedIndex < 0) topics.value = "";
    }
    try {
      form.elements.view.value = localStorage.getItem("view") === "list" ? "list" : "covers";
    } catch {}
    show(form.elements.view.value);
    filter();
  }

  function writeAddress() {
    const address = new URLSearchParams();
    if (form.q.value.trim()) address.set("q", form.q.value.trim());
    if (topics?.value) address.set("topic", topics.value);
    if (form.elements.design.value) address.set("design", form.elements.design.value);
    try {
      history.replaceState(null, "", address.size ? `?${address}` : location.pathname);
    } catch {}
  }

  form.addEventListener("input", (event) => {
    if (event.target.name === "view") {
      show(event.target.value);
      try {
        localStorage.setItem("view", event.target.value);
      } catch {}
      return;
    }
    filter();
    writeAddress();
  });
  form.q.addEventListener("focus", loadWords);
  form.addEventListener("submit", (event) => event.preventDefault());

  clear.addEventListener("click", () => {
    form.q.value = "";
    form.elements.design.value = "";
    if (topics) topics.value = "";
    filter();
    writeAddress();
    // This button is gone now, so the keyboard needs somewhere to go on from.
    form.q.focus();
  });

  random.addEventListener("click", () => {
    const open = posts.filter(({ row }) => !row.hidden);
    open[Math.floor(Math.random() * open.length)].link.click();
  });

  // Moving between this page and a post: its row grows into the cover, and back.
  function morph(event, url) {
    if (!event.viewTransition || !url) return;
    const slug = new URL(url).pathname.split("/").at(-1).replace(".html", "");
    const post = posts.find((other) => other.slug === slug);
    const box = post?.row.getBoundingClientRect();
    if (!box?.height || box.bottom < 0 || box.top > innerHeight) return;
    if (archive.classList.contains("covers")) draw(post);
    post.link.style.viewTransitionName = `post-${slug}`;
    event.viewTransition.finished.finally(() => {
      post.link.style.viewTransitionName = "";
    });
  }
  addEventListener("pageswap", (event) => morph(event, event.activation?.entry?.url));
  addEventListener("pagereveal", (event) => morph(event, globalThis.navigation?.activation?.from?.url));

  form.hidden = false;
  readAddress();
  // The browser may put back earlier choices after a reload; the address wins.
  addEventListener("pageshow", (event) => {
    if (!event.persisted) readAddress();
  });
}
