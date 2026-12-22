// Filters the list of all posts by title and by design.
{
  const form = document.querySelector(".filters");
  const found = document.querySelector(".found");
  const years = [...document.querySelectorAll(".year")].map((section) => ({
    section,
    rows: [...section.querySelectorAll("li")].map((row) => ({
      row,
      title: plain(row.querySelector(".row-title").textContent),
      design: row.dataset.design,
    })),
  }));

  /** Lowercase without accents, so "caffe" finds "Caffè". */
  function plain(text) {
    return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  }

  function filter() {
    const words = plain(form.q.value).split(/\s+/).filter(Boolean);
    const design = form.elements.design.value;
    let count = 0;
    for (const { section, rows } of years) {
      let shown = 0;
      for (const { row, title, design: own } of rows) {
        const match = (!design || own === design) && words.every((word) => title.includes(word));
        row.hidden = !match;
        if (match) shown++;
      }
      section.hidden = shown === 0;
      count += shown;
    }
    found.textContent = count === 0 ? "No posts match. Try fewer words or another design." : count === 1 ? "1 post" : `${count} posts`;
  }

  form.addEventListener("input", filter);
  form.addEventListener("submit", (event) => event.preventDefault());
  form.hidden = false;
  // The browser may bring back earlier choices when you return to the page.
  addEventListener("pageshow", filter);
}
