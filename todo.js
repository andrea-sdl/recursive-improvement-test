// The to-do list. Items are kept in this browser with localStorage.
{
  const KEY = "todo";
  const $ = (id) => document.getElementById(id);
  const list = $("todo-list");
  const form = $("todo-form");
  const input = $("todo-input");
  const error = $("todo-error");
  const undoButton = $("todo-undo");
  const clearButton = $("todo-clear");
  const copyButton = $("todo-copy");

  // Storage can be blocked or full. The list still works, it just isn't kept.
  const storage = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {}
    },
  };

  /** Saved items, or null when there are none or they can't be read. */
  function parse(text) {
    try {
      const saved = JSON.parse(text);
      if (!Array.isArray(saved)) return null;
      return saved.filter((item) => typeof item?.text === "string").map(({ text, done }) => ({ text, done: done === true }));
    } catch {
      return null;
    }
  }

  /** The list as text that notes apps and GitHub understand too: "- [x] Buy milk". */
  const asText = () => items.map(({ text, done }) => `- [${done ? "x" : " "}] ${text}`).join("\n");

  /** The items in a text with one on each line, with or without a dash, a number or a box in front. */
  const fromText = (text) =>
    text
      .split(/[\r\n]+/)
      .map((line) => line.match(/^\s*(?:(?:[-*+•]|\d+[.)])\s+)?(?:\[([ x])\]\s+)?(.*?)\s*$/i))
      .map(([, box, text]) => ({ text, done: box?.toLowerCase() === "x" }))
      .filter((item) => /[^\s*+•-]/.test(item.text));

  const written = [...list.children].map((li) => ({
    text: li.textContent.trim(),
    done: li.querySelector("input").defaultChecked,
  }));
  // What is saved, as this page last saw it.
  let known = storage.get(KEY);
  let items = parse(known) ?? written;
  // The list as it was before several items came or went at once, for Undo.
  let before = null;

  function row(item) {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    const text = document.createElement("span");
    const move = document.createElement("button");
    const edit = document.createElement("button");
    const remove = document.createElement("button");

    checkbox.type = "checkbox";
    checkbox.checked = item.done;
    checkbox.addEventListener("change", () => {
      item.done = checkbox.checked;
      changed();
    });
    text.textContent = item.text;
    // Items in Arabic or Hebrew read from the right.
    text.dir = "auto";
    label.append(checkbox, text);

    move.type = "button";
    move.className = "todo-move";
    move.setAttribute("aria-label", `Move ${item.text}`);
    move.title = "Drag, or press the up and down arrow keys";
    move.addEventListener("pointerdown", (event) => drag(event, move, li));
    move.addEventListener("keydown", (event) => {
      const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      if (!shift(li, step)) return;
      changed();
      $("todo-moved").textContent = `${item.text}, now ${items.indexOf(item) + 1} of ${items.length}`;
    });

    edit.type = "button";
    edit.className = "todo-edit";
    edit.textContent = "Edit";
    edit.setAttribute("aria-label", `Edit ${item.text}`);
    edit.addEventListener("click", () => editItem(item, li));

    remove.type = "button";
    remove.className = "todo-remove";
    remove.textContent = "\u00D7";
    remove.setAttribute("aria-label", `Remove ${item.text}`);
    remove.addEventListener("click", () => {
      // Keep keyboard users in the list instead of dropping focus.
      const index = items.indexOf(item);
      removeItems((other) => other === item);
      (list.children[Math.min(index, items.length - 1)]?.querySelector(".todo-remove") ?? input).focus();
    });

    li.append(label, move, edit, remove);
    return li;
  }

  /** Swaps an item with the one above (-1) or below (1), and says whether there was one. */
  function shift(li, step) {
    const other = step < 0 ? li.previousElementSibling : li.nextElementSibling;
    if (!other) return false;
    const index = [...list.children].indexOf(li);
    items = items.with(index, items[index + step]).with(index + step, items[index]);
    // The other row is the one that moves on the page. Taking this one off,
    // even for a moment, would end the drag and lose the keyboard's place.
    if (step < 0) li.after(other);
    else li.before(other);
    return true;
  }

  function drag(event, handle, li) {
    if (event.button !== 0) return;
    handle.setPointerCapture(event.pointerId);
    li.classList.add("moving");
    let moved = false;
    const follow = ({ clientY }) => {
      const passed = (row, step) => {
        if (!row) return false;
        // Past the point where this row will still be under the pointer after the swap.
        const box = row.getBoundingClientRect();
        const own = li.getBoundingClientRect().height;
        return step < 0 ? clientY < box.top + own : clientY > box.bottom - own;
      };
      while (passed(li.previousElementSibling, -1) && shift(li, -1)) moved = true;
      while (passed(li.nextElementSibling, 1) && shift(li, 1)) moved = true;
    };
    const stop = () => {
      handle.removeEventListener("pointermove", follow);
      li.classList.remove("moving");
      if (moved && li.isConnected) changed();
    };
    handle.addEventListener("pointermove", follow);
    handle.addEventListener("lostpointercapture", stop, { once: true });
  }

  /** Swaps an item for a field. Enter or leaving the field saves, Escape doesn't. */
  function editItem(item, li) {
    const field = document.createElement("input");
    field.type = "text";
    field.className = "todo-field";
    field.maxLength = input.maxLength;
    field.value = item.text;
    field.dir = "auto";
    field.enterKeyHint = "done";
    field.setAttribute("aria-label", `Edit ${item.text}`);

    let open = true;
    const close = (save, stay) => {
      // Taking the field off the page makes it lose focus, which would end up here again.
      if (!open) return;
      open = false;
      const text = field.value.trim();
      if (save && text && text !== item.text) {
        item.text = text;
        changed();
      }
      const shown = row(item);
      li.replaceWith(shown);
      if (stay) shown.querySelector(".todo-edit").focus();
    };
    field.addEventListener("keydown", (event) => {
      // Enter also picks a suggestion when writing Japanese or Chinese, for example.
      if (event.isComposing || !["Enter", "Escape"].includes(event.key)) return;
      // Otherwise the same press of Enter goes on to the Edit button and opens the field again.
      event.preventDefault();
      close(event.key === "Enter", true);
    });
    field.addEventListener("blur", () => close(true, false));

    li.replaceChildren(field);
    field.select();
  }

  const draw = () => {
    list.replaceChildren(...items.map(row));
    update();
  };

  function update() {
    const done = items.filter((item) => item.done).length;
    $("todo-count").textContent = items.length ? `${done} of ${items.length} done` : "";
    $("todo-empty").hidden = items.length > 0;
    clearButton.hidden = done === 0;
    copyButton.hidden = items.length === 0 || !navigator.clipboard;
    undoButton.hidden = before === null;
  }

  function changed() {
    before = null;
    storage.set(KEY, JSON.stringify(items));
    // Read back, because a full storage keeps what it had.
    known = storage.get(KEY);
    update();
  }

  /** Shows the list as it is saved, when that happened somewhere else than on this page. */
  function catchUp() {
    const saved = storage.get(KEY);
    if (saved === known) return;
    known = saved;
    items = parse(saved) ?? written.map((item) => ({ ...item }));
    before = null;
    draw();
  }

  function removeItems(match) {
    const previous = items;
    items = items.filter((item) => !match(item));
    changed();
    before = previous;
    draw();
  }

  // A field has only one line, so the browser would run a pasted list together.
  input.addEventListener("paste", (event) => {
    const text = event.clipboardData?.getData("text/plain") ?? "";
    const pasted = fromText(text);
    // Some words for the item being written, and not a list.
    if (pasted.length < 2 && !/^\s*[-*+] \[[ x]\]\s/i.test(text)) return;
    if (!pasted.length) return;
    event.preventDefault();
    const there = new Set(items.map((item) => item.text));
    const added = pasted.filter((item) => !there.has(item.text));
    error.textContent = added.length ? "" : "All of these are on the list already.";
    input.removeAttribute("aria-invalid");
    if (!added.length) return;
    const previous = items;
    items = [...items, ...added];
    changed();
    before = previous;
    draw();
    $("todo-moved").textContent = added.length === 1 ? "1 item added" : `${added.length} items added`;
  });

  let copied;
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(asText());
      copyButton.textContent = "Copied";
    } catch {
      copyButton.textContent = "The browser didn’t allow copying";
    }
    clearTimeout(copied);
    copied = setTimeout(() => {
      copyButton.textContent = "Copy list";
    }, 2000);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    error.textContent = text ? "" : "You must write something!";
    input.setAttribute("aria-invalid", String(!text));
    input.focus();
    if (!text) return;
    const item = { text, done: false };
    items = [...items, item];
    input.value = "";
    changed();
    const added = row(item);
    added.classList.add("added");
    list.append(added);
  });

  input.addEventListener("input", () => {
    error.textContent = "";
    input.removeAttribute("aria-invalid");
  });

  clearButton.addEventListener("click", () => {
    removeItems((item) => item.done);
    undoButton.focus();
  });

  undoButton.addEventListener("click", () => {
    items = before;
    changed();
    draw();
    input.focus();
  });

  // Counts presses of Add, under the same "click" key as before.
  $("todo-add").addEventListener("click", () => {
    storage.set("click", (Number.parseInt(storage.get("click"), 10) || 0) + 1);
  });

  // Follow changes made in another tab.
  addEventListener("storage", catchUp);
  // The way back can lead to this page as it was left, and a page that is put
  // aside isn't told about changes. The next one made here would undo them.
  addEventListener("pageshow", catchUp);
  document.addEventListener("visibilitychange", catchUp);

  items = items.map((item) => ({ ...item }));
  draw();
}
