// Puts a Copy button on the code in a post. Only posts with code load this.
{
  // Browsers only allow copying on https, on this computer and in files opened from a folder.
  for (const box of navigator.clipboard ? document.querySelectorAll(".code") : []) {
    const code = box.querySelector("code");
    const button = document.createElement("button");
    button.type = "button";
    button.lang = "en";
    button.textContent = "Copy";
    button.setAttribute("aria-live", "polite");
    let timer;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent.replace(/\n$/, ""));
        button.textContent = "Copied";
      } catch {
        // Not allowed after all: select it, so that it takes one key press.
        getSelection().selectAllChildren(code);
        button.textContent = "Selected";
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.textContent = "Copy";
      }, 2000);
    });
    box.append(button);
  }
}
