// Opens the pictures of a post up close, one after the other. Only posts with a
// wide picture load this. Without it, a picture is a link to its largest copy.
{
  const links = [...document.querySelectorAll(".prose a.enlarge")];
  const dialog = document.createElement("dialog");
  dialog.className = "enlarged";
  dialog.lang = "en";
  dialog.setAttribute("aria-label", "Pictures");
  dialog.innerHTML = `<div class="enlarged-bar"><p></p><div><span role="status"></span><button type="button" value="-1">Previous</button><button type="button" value="1">Next</button><button type="button" value="close" autofocus>Close</button></div></div>`;
  const caption = dialog.querySelector("p");
  const place = dialog.querySelector("span");
  const steps = dialog.querySelectorAll("button:not([autofocus])");
  let current = 0;

  function show(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    const small = link.querySelector("img");
    const picture = new Image();
    picture.alt = small.alt;
    // The words are in the language of the post, and the buttons aren't.
    const { lang } = link.closest("[lang]:not(.enlarge)");
    picture.lang = caption.lang = lang;
    caption.dir = "auto";
    // The copy that is on the page already, until the large one is here.
    picture.src = small.currentSrc || small.src;
    const large = new Image();
    large.src = link.href;
    large.decode().then(
      () => {
        picture.src = large.src;
        // Copies are at most this wide, and a smaller picture would be blurred by going beyond its size.
        picture.style.maxWidth = `${large.naturalWidth}px`;
        picture.style.maxHeight = `${large.naturalHeight}px`;
      },
      // Not there, such as without a connection: the small one stays.
      () => {},
    );
    dialog.querySelector("img")?.remove();
    dialog.prepend(picture);
    caption.textContent = link.closest("figure")?.querySelector("figcaption")?.textContent ?? "";
    place.textContent = links.length > 1 ? `${current + 1} of ${links.length}` : "";
  }

  dialog.addEventListener("click", ({ target }) => {
    const { value } = target;
    if (value === "1" || value === "-1") show(current + Number(value));
    // Anywhere else than on the bar, so that its words can be selected.
    else if (value === "close" || !target.closest(".enlarged-bar")) dialog.close();
  });
  dialog.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step || links.length < 2 || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    show(current + step);
  });
  // Back to the picture that was looked at last.
  dialog.addEventListener("close", () => links[current].focus());

  for (const step of steps) step.hidden = links.length < 2;
  links.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      // With one of these keys the browser opens it in a new tab, as with any link.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index);
      dialog.showModal();
    });
  });
  document.body.append(dialog);
}
