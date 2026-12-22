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

  const written = [...list.children].map((li) => ({
    text: li.textContent.trim(),
    done: li.querySelector("input").defaultChecked,
  }));
  let items = parse(storage.get(KEY)) ?? written;
  let beforeRemoval = null;

  function row(item) {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    const text = document.createElement("span");
    const remove = document.createElement("button");

    checkbox.type = "checkbox";
    checkbox.checked = item.done;
    checkbox.addEventListener("change", () => {
      item.done = checkbox.checked;
      changed();
    });
    text.textContent = item.text;
    label.append(checkbox, text);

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

    li.append(label, remove);
    return li;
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
    undoButton.hidden = beforeRemoval === null;
  }

  function changed() {
    beforeRemoval = null;
    storage.set(KEY, JSON.stringify(items));
    update();
  }

  function removeItems(match) {
    const previous = items;
    items = items.filter((item) => !match(item));
    changed();
    beforeRemoval = previous;
    draw();
  }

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
    items = beforeRemoval;
    changed();
    draw();
    input.focus();
  });

  // Counts presses of Add, under the same "click" key as before.
  $("todo-add").addEventListener("click", () => {
    storage.set("click", (Number.parseInt(storage.get("click"), 10) || 0) + 1);
  });

  // Follow changes made in another tab.
  addEventListener("storage", (event) => {
    if (event.key !== KEY && event.key !== null) return;
    items = parse(storage.get(KEY)) ?? written.map((item) => ({ ...item }));
    beforeRemoval = null;
    draw();
  });

  items = items.map((item) => ({ ...item }));
  draw();
}
