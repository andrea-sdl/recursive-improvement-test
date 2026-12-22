// Shows a note right where the text mentions it, instead of going down to the list
// under the text and back. Only posts with notes load this. Without it, the number
// is a link to the note.
if (HTMLElement.prototype.showPopover) {
  const prose = document.querySelector(".prose");
  const box = document.createElement("div");
  box.className = "note-box";
  box.popover = "auto";
  box.setAttribute("role", "dialog");
  // The keyboard and screen readers go to the note, and back to the number when it closes.
  box.tabIndex = -1;
  box.autofocus = true;
  prose.append(box);

  let from;
  let pressedAgain = false;
  const isOpenAt = (link) => link === from && box.matches(":popover-open");

  function fill(link) {
    const note = document.getElementById(link.hash.slice(1)).cloneNode(true);
    note.querySelector(".back")?.remove();
    for (const part of note.querySelectorAll("[id]")) part.removeAttribute("id");
    box.replaceChildren(...note.childNodes);
    box.setAttribute("aria-label", link.getAttribute("aria-label"));
    box.scrollTop = 0;
  }

  for (const link of prose.querySelectorAll(".mark a")) link.setAttribute("aria-haspopup", "dialog");

  // The browser closes the note on a press outside it, before the click arrives.
  prose.addEventListener("pointerdown", ({ target }) => {
    pressedAgain = isOpenAt(target.closest(".mark a"));
  });
  prose.addEventListener("click", (event) => {
    const link = event.target.closest(".mark a");
    // With one of these keys the browser opens a new tab, as with any link.
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const close = pressedAgain || isOpenAt(link);
    pressedAgain = false;
    if (close) {
      box.hidePopover();
      return;
    }
    // A note that mentions another one makes way for it.
    const inside = box.contains(link);
    fill(link);
    if (inside) {
      box.focus();
      return;
    }
    if (box.matches(":popover-open")) box.hidePopover();
    if (from) from.style.anchorName = "";
    from = link;
    from.style.anchorName = "--note";
    box.showPopover({ source: link });
  });
}
