// Added to posts by "bun run dev" only: a panel to try every design and its
// colours on the post itself, and the lines to copy into the post.
// It changes the page you are looking at and no files.
{
  const { designNames, drawing, palettes } = globalThis.blog;
  const { draft } = document.currentScript.dataset;
  const slug = location.pathname.split("/").at(-1).replace(".html", "");
  const body = document.body;
  const ownColours = body.style.getPropertyValue("--ground") !== "";

  document.head.insertAdjacentHTML(
    "beforeend",
    `<style>
.looks-button { position: fixed; z-index: 2; right: 1rem; bottom: 1rem; min-height: 2.75rem; padding: 0.5rem 1rem; border: 1px solid var(--paper); background: var(--text); color: var(--paper); cursor: pointer; }
.looks { inset: auto 1rem 4.5rem auto; width: 21rem; max-width: calc(100vw - 2rem); max-height: calc(100dvh - 6rem); margin: 0; padding: 1rem; overflow: auto; border: 1px solid var(--control-line); background: var(--paper); color: var(--text); }
.looks > div { display: grid; grid-template-columns: repeat(${palettes.length}, 1fr); gap: 0.5rem; }
.looks > div button { min-height: 2.5rem; padding: 0.25rem; border: 0; background: linear-gradient(var(--ground) 82%, var(--mark) 82%); color: var(--ink); font: var(--weight) calc(0.9rem * var(--size, 1)) var(--face); cursor: pointer; }
.looks > div button[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--paper), 0 0 0 4px var(--text); }
.looks pre { margin: 1rem 0 0.25rem; font: 0.9rem/1.5 var(--code); white-space: pre-wrap; }
@media print { .looks-button { display: none; } }
</style>`,
  );
  const buttons = designNames.flatMap((design) =>
    palettes.map((palette) => `<button type="button" data-design="${design}" data-palette="${palette}" aria-label="${design} ${palette}" aria-pressed="false">${palette === 1 ? design : palette}</button>`),
  );
  body.insertAdjacentHTML(
    "beforeend",
    `<button class="looks-button" type="button" popovertarget="try_looks">${draft === "true" ? "Draft: try other looks" : "Try other looks"}</button>
<div class="looks" id="try_looks" popover="manual" role="group" aria-label="Looks"><div>${buttons.join("")}</div><pre></pre><button class="text-button" type="button">Copy these lines</button></div>`,
  );

  const panel = document.getElementById("try_looks");
  const lines = panel.querySelector("pre");
  const copy = panel.querySelector(".text-button");

  function mark(design, palette) {
    for (const button of panel.querySelectorAll("[data-design]")) {
      button.setAttribute("aria-pressed", String(button.dataset.design === design && button.dataset.palette === palette));
    }
    lines.textContent = `design: ${design}\npalette: ${palette}`;
    copy.textContent = "Copy these lines";
  }

  panel.addEventListener("click", ({ target }) => {
    const { design, palette } = target.closest("[data-design]:not(body)")?.dataset ?? {};
    if (!design) return;
    Object.assign(body.dataset, { design, palette });
    // Colours of its own would hide the ones being tried.
    for (const name of ["--ground", "--ink", "--mark"]) body.style.removeProperty(name);
    document.querySelector(".cover .drawing").outerHTML = drawing(design, slug);
    mark(design, palette);
    if (ownColours) lines.textContent += '\n# and take out the "colours" line';
  });

  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(lines.textContent);
      copy.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(lines);
    }
  });

  mark(body.dataset.design, ownColours ? "" : (body.dataset.palette ?? "1"));
  if (ownColours) lines.textContent = "This post has colours of its own.";
}
