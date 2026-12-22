// The All posts page: search, filter by topic and design, covers or list, posts not read yet, random post.
{
  const { drawing, isUnspaced, wordsIn } = globalThis.blog;
  const form = document.querySelector(".filters");
  const archive = document.querySelector(".archive");
  const found = document.querySelector(".found");
  const random = document.getElementById("random");
  const clear = document.getElementById("clear");
  const meant = document.getElementById("meant");
  const unread = document.getElementById("unread");
  const CLOSEST = 6;
  const fullDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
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

  // A long list of matches is by date, which can bury the best ones. They are
  // repeated above the years. The copies are made anew for every search.
  const closest = document.createElement("section");
  closest.className = "year closest";
  closest.hidden = true;
  closest.innerHTML = "<h2>Closest</h2><ul></ul>";
  years[0]?.section.before(closest);

  /** How well a post fits the search: words in the title first, whole words before parts. */
  function closeness(post, query, inside) {
    const title = ` ${post.title} `;
    let score = title.includes(` ${query.join(" ")} `) ? 4 : 0;
    query.forEach((word, i) => {
      if (title.includes(` ${word} `)) score += 8;
      else if (title.includes(` ${word}`)) score += 5;
      else if (title.includes(word)) score += 3;
      else score += inside[i].get(post) === word ? 2 : 1;
    });
    return score;
  }

  function showClosest(matches, query, inside) {
    let best = [];
    if (query.length && matches.length > CLOSEST) {
      const scored = matches.map((post) => ({ post, score: closeness(post, query, inside) }));
      // Sorting keeps the newest first among equals. When all fit equally well, the dates say enough.
      if (scored.some(({ score }) => score !== scored[0].score)) best = scored.sort((a, b) => b.score - a.score).slice(0, CLOSEST);
    }
    closest.hidden = best.length === 0;
    closest.lastChild.replaceChildren(
      ...best.map(({ post }) => {
        draw(post);
        const copy = post.row.cloneNode(true);
        // Not under its year here, so the date has to say it.
        const time = copy.querySelector("time");
        time.textContent = fullDate.format(new Date(time.dateTime));
        return copy;
      }),
    );
  }

  /** Posts using a word that starts with these letters, as a map of post to the word. */
  function using(start) {
    const matches = new Map();
    for (const [word, numbers] of Object.entries(globalThis.blog.words ?? {})) {
      // One letter starts too many words, so it has to be the whole word: "a", or the t of "don't".
      if (start.length < 2 && !isUnspaced(start) ? word !== start : !word.startsWith(start)) continue;
      // Posts are numbered from the oldest, each as the step from the one before.
      // This page lists the newest first.
      let number = 0;
      for (const step of numbers.split(" ")) {
        number += Number.parseInt(step, 36);
        const post = posts[posts.length - 1 - number];
        // The words are in order, so the whole word comes before longer ones.
        if (!matches.has(post)) matches.set(post, word);
      }
    }
    return matches;
  }

  /** How many letters to add, drop, change or swap to get from one word to the other. */
  function distance(a, b) {
    let before = [];
    let last = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
      }
      before = last;
      last = row;
    }
    return last[b.length];
  }

  /** Every word on the blog and how many posts use it. */
  let counts;
  function countWords() {
    counts = new Map(Object.entries(globalThis.blog.words).map(([word, numbers]) => [word, numbers.split(" ").length]));
    for (const { title } of posts) for (const word of title.split(" ")) counts.set(word, (counts.get(word) ?? 0) + 1);
    return counts;
  }

  /** The word on the blog closest to a misspelt one, the most used among equals. */
  function nearest(word) {
    // Short words and numbers are close to too many others to guess.
    if (word.length < 4 || /^\d+$/.test(word)) return word;
    let best = { word, away: word.length > 6 ? 2 : 1, count: 0 };
    for (const [other, count] of counts ?? countWords()) {
      if (Math.abs(other.length - word.length) > best.away) continue;
      const away = distance(word, other);
      if (away < best.away || (away === best.away && count > best.count)) best = { word: other, away, count };
    }
    return best.word;
  }

  const fits = (post, query, inside) => query.every((word, i) => post.title.includes(word) || inside[i].has(post));

  /** Another spelling of a search that finds nothing, or "" when none would find something. */
  function correct(query, inside, allowed) {
    const other = query.map((word, i) => (inside[i].size || posts.some(({ title }) => title.includes(word)) ? word : nearest(word)));
    if (other.every((word, i) => word === query[i])) return "";
    const found = other.map(using);
    return posts.some((post) => allowed(post) && fits(post, other, found)) ? other.join(" ") : "";
  }

  /** Marks the posts this browser has seen the end of, as noted by read.js. */
  function showRead() {
    let read = [];
    try {
      read = JSON.parse(localStorage.getItem("read") ?? "[]");
    } catch {}
    read = new Set(Array.isArray(read) ? read : []);
    for (const post of posts) {
      post.read = read.has(post.slug);
      const mark = post.link.querySelector(".read");
      if (post.read && !mark) {
        const text = document.createElement("span");
        text.className = "read";
        text.textContent = "Read";
        post.link.append(text);
      } else if (!post.read) mark?.remove();
    }
    const some = posts.some((post) => post.read);
    archive.classList.toggle("some-read", some);
    unread.parentElement.hidden = !some;
    if (!some) unread.checked = false;
  }

  function filter() {
    const query = wordsIn(form.q.value);
    const design = form.elements.design.value;
    const topic = topics?.value ?? "";
    if (query.length && words !== "failed") loadWords();
    const inside = query.map(using);
    const chosen = (post) => (!design || post.design === design) && (!topic || post.topics.includes(topic));
    const allowed = (post) => chosen(post) && !(unread.checked && post.read);
    const matches = [];
    for (const { section, jump, rows } of years) {
      let shown = 0;
      for (const post of rows) {
        const match = allowed(post) && fits(post, query, inside);
        post.row.hidden = !match;
        if (!match) continue;
        shown++;
        matches.push(post);
        // Found inside the text: open the post at that word.
        const first = query.findIndex((word) => word.length > 1 && !post.title.includes(word));
        const href = first < 0 ? post.href : `${post.href}#:~:text=${encodeURIComponent(inside[first].get(post))}`;
        if (post.link.getAttribute("href") !== href) post.link.setAttribute("href", href);
      }
      section.hidden = shown === 0;
      if (jump) jump.hidden = shown === 0;
    }
    showClosest(matches, query, inside);
    const count = matches.length;
    found.textContent =
      count === 0
        ? query.length && words === "loading"
          ? "Searching inside posts…"
          : query.length && words === "failed"
            ? "No titles match, and the search inside posts didn't load."
            : unread.checked && posts.some((post) => chosen(post) && fits(post, query, inside))
              ? "You have read all of these."
              : "No posts match."
        : count === 1
          ? "1 post"
          : `${count.toLocaleString("en")} posts`;
    const suggestion = count === 0 && words === "loaded" ? correct(query, inside, allowed) : "";
    meant.hidden = !suggestion;
    meant.textContent = `Did you mean “${suggestion}”?`;
    meant.value = suggestion;
    random.hidden = count < 2;
    clear.hidden = !(form.q.value.trim() || design || topic || unread.checked);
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

  /** Setting the value of the whole group does nothing in Chrome when it is empty, so this checks the button itself. */
  function chooseDesign(name) {
    const buttons = [...form.elements.design];
    // Not a design on this page: show everything.
    (buttons.find((button) => button.value === name) ?? buttons[0]).checked = true;
  }

  // The search, the topic and the design are in the address, so a filtered page can be shared.
  function readAddress() {
    const address = new URLSearchParams(location.search);
    form.q.value = address.get("q") ?? "";
    chooseDesign(address.get("design") ?? "");
    if (topics) {
      topics.value = address.get("topic") ?? "";
      if (topics.selectedIndex < 0) topics.value = "";
    }
    try {
      form.elements.view.value = localStorage.getItem("view") === "list" ? "list" : "covers";
    } catch {}
    show(form.elements.view.value);
    showRead();
    filter();
    // On a phone the designs are in a strip, and the chosen one may be out of sight.
    const chosen = form.querySelector("[name=design]:checked").parentElement;
    chosen.parentElement.scrollLeft = chosen.offsetLeft - chosen.parentElement.offsetLeft - 48;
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
  // Not part of the address: what someone has read is only known in their browser.
  unread.addEventListener("change", filter);
  form.q.addEventListener("focus", loadWords);
  form.addEventListener("submit", (event) => event.preventDefault());

  clear.addEventListener("click", () => {
    form.q.value = "";
    chooseDesign("");
    if (topics) topics.value = "";
    unread.checked = false;
    filter();
    writeAddress();
    // This button is gone now, so the keyboard needs somewhere to go on from.
    form.q.focus();
  });

  meant.addEventListener("click", () => {
    form.q.value = meant.value;
    filter();
    writeAddress();
    form.q.focus();
  });

  random.addEventListener("click", () => {
    const shown = posts.filter(({ row }) => !row.hidden);
    // One that is new to the reader, as long as there are any.
    const fresh = shown.filter(({ read }) => !read);
    const open = fresh.length ? fresh : shown;
    open[Math.floor(Math.random() * open.length)].link.click();
  });

  // Moving between this page and a post: its row grows into the cover, and back.
  function morph(event, url) {
    if (!event.viewTransition || !url) return;
    const slug = new URL(url).pathname.split("/").at(-1).replace(".html", "");
    const post = posts.find((other) => other.slug === slug);
    if (!post) return;
    // It can be on the page twice, among the closest matches and under its year.
    const link = [...closest.querySelectorAll("a"), post.link].find((other) => {
      if (other.pathname !== post.link.pathname) return false;
      const box = other.getBoundingClientRect();
      return box.height && box.bottom >= 0 && box.top <= innerHeight;
    });
    if (!link) return;
    if (archive.classList.contains("covers")) draw(post);
    link.style.viewTransitionName = `post-${slug}`;
    event.viewTransition.finished.finally(() => {
      link.style.viewTransitionName = "";
    });
  }
  addEventListener("pageswap", (event) => morph(event, event.activation?.entry?.url));
  addEventListener("pagereveal", (event) => morph(event, globalThis.navigation?.activation?.from?.url));

  form.hidden = false;
  readAddress();
  // The browser may put back earlier choices after a reload; the address wins.
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return readAddress();
    // Back from a post, which may have been read in the meantime.
    showRead();
    filter();
  });
  addEventListener("storage", (event) => {
    if (event.key !== "read" && event.key !== null) return;
    showRead();
    filter();
  });
}
