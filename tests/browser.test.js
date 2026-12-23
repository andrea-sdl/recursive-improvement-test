// The to-do list, the All posts page, the bar of sections and the panel for trying
// other looks, tried in a real browser.
//
// The blog without a connection is tried here as well.
//
// Bun drives the browser itself. It needs Chrome, Chromium or Edge on this
// computer. Without one these tests are skipped, except on GitHub, where they fail.
//
//   BUN_CHROME_PATH   where the browser is, if Bun doesn't find it
//   CHROME_ARGS       extra options for it, separated by spaces. Where programs are
//                     locked in, "--no-sandbox --single-process" can help

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { coverPicture, parsePost, prepareFilms, preparePictures, render } from "../tools/build.js";
import { takeCovers } from "../tools/covers.js";

const { designNames, drawing } = globalThis.blog;
const root = join(import.meta.dir, "..");
const post = (slug, date, meta, body) => parsePost(slug, `---\ntitle: ${slug.replaceAll("-", " ")}\ndate: ${date}\n${meta}\n---\n\n${body}\n`);

// Eight newer posts mention cats. An old one has them in its title.
const posts = [
  ...Array.from({ length: 8 }, (_, i) => post(`note-${i + 1}`, `2026-02-0${i + 1}`, "design: moss\ntopics: [Notes]", "Some catalogues, and a cat.")),
  post("the-cat", "2020-01-01", "design: rose\ntopics: [Animals]\nformerly: [the-kitten]", `${["One", "Two", "Three"].map((name) => `## ${name}\n\n${"Long text. ".repeat(300)}`).join("\n\n")}`),
];
const site = { name: "Test", description: "", url: "" };
const home = await Bun.file(join(root, "index.html")).text();
const files = render({ site, home, posts });
// On its own, so that it isn't among the posts that are counted below.
const withCode = post("with-code", "2019-01-01", "design: citrus", "> [!WARNING]\n> Careful.\n\n```js\nconst a = 1 < 2; // yes\n\nb();\n```\n\n| A | B |\n| --- | ---: |\n| a | 1 |");
files.set("posts/with-code.html", render({ site, home, posts: [withCode] }).get("posts/with-code.html"));

// A series of twelve parts, each in the next design.
const parts = Array.from({ length: 12 }, (_, i) => post(`part-${i + 1}`, "2018-01-01", `design: ${designNames[i % designNames.length]}\nseries: Sailing`, "Some harbour.\n\n```sh\nmooring\n```"));
for (const [path, content] of render({ site, home, posts: parts })) if (path.startsWith("posts/part-")) files.set(path, content);

// Two wide pictures, a narrow one and one that is a link already.
const withPictures = post("with-pictures", "2017-01-01", "design: ice\nlanguage: it", `![Uno](../images/one.svg "La prima")\n\n![Due](../images/two.svg)\n\n![Tre](../images/small.svg)\n\n[![Quattro](../images/one.svg)](note-1.html)\n\n${"Long text. ".repeat(300)}`);
withPictures.html = await preparePictures(withPictures, (path) => ({ width: path.includes("small") ? 300 : 1600, height: 900 }));
files.set("posts/with-pictures.html", render({ site, home, posts: [withPictures] }).get("posts/with-pictures.html"));
for (const name of ["one", "two", "small"]) files.set(`images/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="teal"/></svg>`);

// A film of one second, held upright. It is tiny, and the page is told that it is a large one of the same shape.
const tinyFilm = Uint8Array.fromBase64("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAHvEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHGTbuMU6uEElTDZ1OsggEiTbuMU6uEHFO7a1OsggHZ7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmoCrXsYMPQkBNgIRMYXZmV0GETGF2ZkSJiECPQAAAAAAAFlSua9euAQAAAAAAAE7XgQFzxYgAAAAAAAAAAZyBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhB3NZQDgkLCBJLqBQJqBAlWwhFW5gQFV7oEA7AEAAAAAAAACAAASVMNn0HNzzWPAi2PFiAAAAAAAAAABZ8iYRaOHRU5DT0RFUkSHi0xhdmMgbGlidnB4Z8ihRaOIRFVSQVRJT05Eh5MwMDowMDowMS4wMDAwMDAwMDAAH0O2dd3ngQCjwIEAAIBQAwCdASokAEAAAEcIhYWIhYSIAgICdaoD+AIHCOD99CbPLgD++2iX/z0zXmD/Jz/9uR/tyP9uR/+2wgCjloEB9ADRAQABEBAAGAAYWC/0AAiUAAAcU7trkbuPs4EAt4r3gQHxggF38IED");
const withFilms = post("with-films", "2014-01-01", "design: moss", `![Teal](../images/tiny.webm "A caption")\n\n${"Long text. ".repeat(300)}`);
withFilms.html = prepareFilms(withFilms, new Map([["images/tiny.webm", { width: 1080, height: 1920, captions: "WEBVTT" }]]));
files.set("posts/with-films.html", render({ site, home, posts: [withFilms] }).get("posts/with-films.html"));
files.set("images/tiny.webm", tinyFilm);
files.set("images/tiny.vtt", "WEBVTT\n\n00:00.000 --> 00:01.000\nNothing but teal\n");

// Notes near the edges of the text, one of which mentions another. One post reads from the right.
const noted = `One[^a] ${"and more words ".repeat(12)}two[^b].\n\n${"Long text. ".repeat(900)}\n\n[^a]: Some *words* with [a link](note-1.html) in them, ${"and more ".repeat(9)}.\n[^b]: See the first[^a].`;
for (const [slug, language] of [["with-notes", "it"], ["with-notes-ar", "ar"]]) {
  const page = post(slug, "2015-01-01", `design: rose\nlanguage: ${language}`, noted);
  files.set(`posts/${slug}.html`, render({ site, home, posts: [page] }).get(`posts/${slug}.html`));
}

// Posts in other alphabets, one in each design. On their own, like the ones above.
const words = { ar: "البحر والمدن القديمة", ja: "港の朝と古い地図を持って歩いた日" };
const abroad = designNames.flatMap((design) => Object.entries(words).map(([language, title]) =>
  parsePost(`${language}-${design}`, `---\ntitle: ${title}\ndate: 2016-01-01\ndesign: ${design}\nlanguage: ${language}\n---\n\n${title}。\n\n${["一", "二", "三"].map((name) => `## ${name} ${title}\n\n- ${title} \`bun run build\``).join("\n\n")}\n\n\`\`\`js\na();\n\`\`\`\n`)));
for (const [path, content] of render({ site, home, posts: abroad })) if (/^posts\/(ar|ja)-/.test(path)) files.set(path, content);
// The list of all posts and its words, as they are on a blog with only these.
const abroadList = render({ site, home, posts: abroad });

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const path = new URL(request.url).pathname.slice(1);
    // The same list for the blog that has only posts in other alphabets.
    if (path.startsWith("abroad/")) {
      const type = Bun.file(path).type;
      const own = path.slice(7);
      return new Response(abroadList.get(own) ?? Bun.file(join(root, own)), { headers: { "Content-Type": type } });
    }
    const file = Bun.file(join(root, path));
    return new Response(files.get(path) ?? file, { headers: { "Content-Type": file.type } });
  },
});

/** Opens a page and gives back a function that runs code in it. */
async function open(path, { width = 1280, height = 800 } = {}) {
  const view = new Bun.WebView({ width, height, backend: { type: "chrome", argv: process.env.CHROME_ARGS?.split(" ") ?? [] } });
  await view.navigate(new URL(path, server.url).href);
  const run = (code) => view.evaluate(`(() => { ${code} })()`);
  /** Waits until the code gives a true value, for things that take a moment. */
  const until = async (code) => {
    for (let i = 0; i < 100; i++) {
      if (await run(`return Boolean(${code})`)) return;
      await Bun.sleep(20);
    }
    throw new Error(`Never happened: ${code}`);
  };
  return { view, run, until, [Symbol.dispose]: () => view.close() };
}

let missing = "";
try {
  using page = await open("index.html");
  await page.run("return document.title");
} catch (error) {
  missing = error.message;
  if (process.env.CI) throw error;
  console.warn(`Skipping the browser tests: ${missing}`);
}

afterAll(() => server.stop(true));

describe.skipIf(missing)("the to-do list", () => {
  let page;
  beforeAll(async () => {
    page = await open("index.html");
  });
  afterAll(() => page?.view.close());

  const items = () => page.run(`return [...document.querySelectorAll("#todo-list li")].map((li) => li.querySelector("label").textContent + (li.querySelector("input").checked ? " (done)" : ""))`);
  const press = (selector) => page.run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const focused = () => page.run("return document.activeElement.className || document.activeElement.id");

  test("starts with two items and adds a third", async () => {
    expect(await items()).toEqual(["Redo the design", "Work on the blog (done)"]);
    await page.run(`document.getElementById("todo-input").focus()`);
    await page.view.type("Buy milk");
    await page.view.press("Enter");
    expect(await items()).toEqual(["Redo the design", "Work on the blog (done)", "Buy milk"]);
  });

  test("an empty item is refused with a message", async () => {
    await press("#todo-add");
    expect(await page.run(`return document.getElementById("todo-error").textContent`)).toBe("You must write something!");
    expect(await items()).toHaveLength(3);
  });

  test("Enter saves an edit and Escape drops it", async () => {
    await press("li:nth-child(3) .todo-edit");
    await page.view.type("Buy <b>bread</b>");
    await page.view.press("Enter");
    expect((await items())[2]).toBe("Buy <b>bread</b>");
    expect(await focused()).toBe("todo-edit");

    await press("li:nth-child(3) .todo-edit");
    await page.view.type("Nothing");
    await page.view.press("Escape");
    expect((await items())[2]).toBe("Buy <b>bread</b>");
  });

  test("leaving the field saves too, unless it is empty", async () => {
    await press("li:nth-child(1) .todo-edit");
    await page.view.type("Redo it");
    await page.run(`document.getElementById("todo-input").focus()`);
    expect((await items())[0]).toBe("Redo it");

    await press("li:nth-child(1) .todo-edit");
    await page.run(`document.activeElement.value = " "; document.getElementById("todo-input").focus()`);
    expect((await items())[0]).toBe("Redo it");
  });

  test("items move with the arrow keys and by dragging", async () => {
    await page.run(`document.querySelector("li:nth-child(3) .todo-move").focus()`);
    await page.view.press("ArrowUp");
    expect(await items()).toEqual(["Redo it", "Buy <b>bread</b>", "Work on the blog (done)"]);
    expect(await focused()).toBe("todo-move");
    expect(await page.run(`return document.getElementById("todo-moved").textContent`)).toBe("Buy <b>bread</b>, now 2 of 3");

    const middle = (row) =>
      page.run(`const handle = document.querySelector("li:nth-child(${row}) .todo-move"); handle.scrollIntoView({ block: "center", behavior: "instant" });
        const box = handle.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }`);
    const mouse = (type, at) => page.view.cdp("Input.dispatchMouseEvent", { type, ...at, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
    const from = await middle(2);
    await mouse("mousePressed", from);
    await mouse("mouseMoved", { x: from.x, y: from.y + 200 });
    await mouse("mouseReleased", { x: from.x, y: from.y + 200 });
    expect(await items()).toEqual(["Redo it", "Work on the blog (done)", "Buy <b>bread</b>"]);
    // The new order is the one that is saved.
    expect(await page.run(`return JSON.parse(localStorage.getItem("todo")).map((item) => item.text)`)).toEqual(["Redo it", "Work on the blog", "Buy <b>bread</b>"]);
  });

  test("a pasted list becomes items, and Undo takes them away again", async () => {
    const before = await items();
    const paste = (text) => page.run(`const clipboardData = new DataTransfer(); clipboardData.setData("text/plain", ${JSON.stringify(text)});
      return document.getElementById("todo-input").dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }))`);
    // A few words are left to the browser.
    expect(await paste("some - words")).toBe(true);
    expect(await paste("- [x] One that is done")).toBe(false);
    expect(await items()).toEqual([...before, "One that is done (done)"]);
    await press("#todo-undo");

    expect(await paste("Redo it\r\n- Eggs\n\n* [X] 3.5 kg of flour\n2. Salt\n---\n- [ ] - a dash")).toBe(false);
    expect(await items()).toEqual([...before, "Eggs", "3.5 kg of flour (done)", "Salt", "- a dash"]);
    expect(await page.run(`return document.getElementById("todo-moved").textContent`)).toBe("4 items added");
    expect(await page.run(`return JSON.parse(localStorage.getItem("todo")).length`)).toBe(before.length + 4);

    // What is copied can be pasted again, and adds nothing to a list that has it.
    await page.run(`Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text) => { window.copied = text; } } })`);
    await press("#todo-copy");
    await page.until(`document.getElementById("todo-copy").textContent === "Copied"`);
    const copied = await page.run("return window.copied");
    expect(copied).toEndWith("\n- [ ] Eggs\n- [x] 3.5 kg of flour\n- [ ] Salt\n- [ ] - a dash");
    expect(await paste(copied)).toBe(false);
    expect(await items()).toHaveLength(before.length + 4);
    expect(await page.run(`return document.getElementById("todo-error").textContent`)).toBe("All of these are on the list already.");
    await press("#todo-undo");
    expect(await items()).toEqual(before);
  });

  test("a page the browser had put aside catches up before it saves anything", async () => {
    const before = await items();
    const saved = await page.run(`return localStorage.getItem("todo")`);
    // Changes made on this page itself send no "storage" event, like those a page that was put aside misses.
    const elsewhere = (list) => page.run(`localStorage.setItem("todo", ${JSON.stringify(list)})`);
    const comeBack = () => page.run(`dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))`);
    await elsewhere(JSON.stringify([...JSON.parse(saved), { text: "From another page", done: false }]));
    await comeBack();
    expect(await items()).toEqual([...before, "From another page"]);
    await press("li:nth-child(1) input");
    expect(await page.run(`return JSON.parse(localStorage.getItem("todo")).at(-1).text`)).toBe("From another page");
    await elsewhere(saved);
    await page.run(`document.dispatchEvent(new Event("visibilitychange"))`);
    expect(await items()).toEqual(before);

    // When nothing can be saved, coming back doesn't take the list away.
    await page.run(`Storage.prototype.setItem = () => { throw new Error("full") }`);
    await press("li:nth-child(1) input");
    const unsaved = await items();
    expect(unsaved).not.toEqual(before);
    await comeBack();
    expect(await items()).toEqual(unsaved);
    await page.view.reload();
    expect(await items()).toEqual(before);
  });

  test("removing can be undone, and the list is kept", async () => {
    await press("#todo-clear");
    expect(await items()).toEqual(["Redo it", "Buy <b>bread</b>"]);
    await press("#todo-undo");
    await press("li:nth-child(1) input");
    await page.view.reload();
    expect(await items()).toEqual(["Redo it (done)", "Work on the blog (done)", "Buy <b>bread</b>"]);
  });
});

describe.skipIf(missing)("the All posts page", () => {
  const shown = `[...document.querySelectorAll(".year:not([hidden], .closest) li:not([hidden]) a")].map((a) => a.getAttribute("href"))`;
  const closest = `[...document.querySelectorAll(".closest:not([hidden]) a")].map((a) => a.getAttribute("href"))`;

  test("a search puts the closest matches first and opens a post at the word", async () => {
    using page = await open("posts/index.html?q=cat");
    await page.until(`${shown}.length === 9`);
    const best = await page.run(`return ${closest}`);
    expect(best).toHaveLength(6);
    expect(best[0]).toBe("the-cat.html");
    // The whole word, not the "catalogues" that comes before it.
    expect(best[1]).toBe("note-8.html#:~:text=cat");
  });

  test("filters come from the address, go back to it, and can be cleared", async () => {
    using page = await open("posts/index.html?topic=notes&design=moss");
    expect(await page.run(`return ${shown}.length`)).toBe(8);
    expect(await page.run(`return ${closest}.length`)).toBe(0);
    await page.run(`document.querySelector("[name=topic]").value = "animals"; document.querySelector("[name=design][value=rose]").click()`);
    expect(await page.run(`return ${shown}`)).toEqual(["the-cat.html"]);
    expect(await page.run("return location.search")).toBe("?topic=animals&design=rose");
    await page.run(`document.getElementById("clear").click()`);
    expect(await page.run(`return ${shown}.length + location.search`)).toBe("9");
  });

  test("a misspelt search offers the right word", async () => {
    using page = await open("posts/index.html?q=catalgoues");
    await page.until(`!document.getElementById("meant").hidden`);
    expect(await page.run(`return document.getElementById("meant").textContent`)).toBe("Did you mean “catalogues”?");
    await page.run(`document.getElementById("meant").click()`);
    expect(await page.run(`return ${shown}.length + location.search + document.getElementById("meant").hidden`)).toBe("8?q=cataloguestrue");
    // Not when the right word finds nothing either, because of the topic.
    await page.run(`const { topic, q } = document.querySelector(".filters").elements; topic.value = "animals"; q.value = "catalgoues"; q.dispatchEvent(new Event("input", { bubbles: true }))`);
    expect(await page.run(`return document.getElementById("meant").hidden`)).toBe(true);
  });

  test("the chosen design can be told apart in a high contrast theme", async () => {
    using page = await open("posts/index.html?design=moss");
    await page.view.cdp("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
    const colour = (value) => page.run(`return getComputedStyle(document.querySelector("[name=design][value=${value}]").parentElement).backgroundColor`);
    expect(await colour("moss")).not.toBe(await colour("rose"));
  });

  test("finds words in sentences without spaces", async () => {
    for (const [search, count] of [["地図", 8], ["港", 8], ["المدن", 8], ["新聞", 0]]) {
      using page = await open(`abroad/posts/index.html?q=${encodeURIComponent(search)}`);
      await page.until(`document.querySelector(".found").textContent === ${JSON.stringify(count ? `${count} posts` : "No posts match.")}`);
      expect(await page.run(`return ${shown}.length`)).toBe(count);
    }
  });

  test("says so when nothing matches", async () => {
    using page = await open("posts/index.html?q=zebra");
    await page.until(`document.querySelector(".found").textContent === "No posts match."`);
  });
});

describe.skipIf(missing)("posts that were read", () => {
  const marked = `[...document.querySelectorAll(".year:not(.closest) li:not([hidden]) a:has(.read)")].map((a) => a.getAttribute("href"))`;
  const shown = `document.querySelectorAll(".year:not(.closest) li:not([hidden])").length`;
  const go = (page, path) => page.view.navigate(new URL(path, server.url).href);

  test("are marked once the end was on screen, and can be left out", async () => {
    using page = await open("posts/index.html");
    await page.run("localStorage.clear()");
    await go(page, "posts/index.html?topic=animals");
    expect(await page.run(`return document.querySelector(".unread").hidden`)).toBe(true);

    // Opening a long post isn't reading it.
    await go(page, "posts/the-cat.html");
    await Bun.sleep(100);
    expect(await page.run(`return localStorage.getItem("read")`)).toBe(null);
    await page.run(`document.querySelector(".similar").scrollIntoView({ behavior: "instant" })`);
    await page.until(`localStorage.getItem("read") === '["the-cat"]'`);

    await go(page, "posts/index.html");
    expect(await page.run(`return ${marked}`)).toEqual(["the-cat.html"]);
    await page.run(`document.getElementById("unread").click()`);
    expect(await page.run(`return ${shown}`)).toBe(8);
    await page.run(`document.querySelector("[name=topic]").value = "animals"; document.querySelector("[name=topic]").dispatchEvent(new Event("input", { bubbles: true }))`);
    expect(await page.run(`return document.querySelector(".found").textContent`)).toBe("You have read all of these.");
    await page.run(`document.getElementById("clear").click()`);
    expect(await page.run(`return ${shown}`)).toBe(9);
  });

  test("come last when opening a random one", async () => {
    using page = await open("posts/index.html");
    await page.run(`localStorage.setItem("read", JSON.stringify(["the-cat", ...[1, 2, 3, 4, 5, 6, 7].map((i) => "note-" + i)]))`);
    await go(page, "posts/index.html");
    await page.run(`document.getElementById("random").click()`);
    await page.until(`location.pathname.endsWith("/note-8.html")`);
  });

  test("unreadable notes about them do no harm", async () => {
    using page = await open("posts/index.html");
    for (const saved of ["{", "null", '{"a":1}']) {
      await page.run(`localStorage.setItem("read", ${JSON.stringify(saved)})`);
      await go(page, "posts/index.html");
      expect(await page.run(`return ${shown} + " " + ${marked}.length`), saved).toBe("9 0");
    }
    await page.run("localStorage.clear()");
  });
});

describe.skipIf(missing)("a post that was left halfway", () => {
  const go = (page, path) => page.view.navigate(new URL(path, server.url).href);
  const begun = (page) => page.run(`return JSON.parse(localStorage.getItem("begun") ?? "[]").map(({ slug }) => slug)`);
  /** The words at the line where people read, and how far down the page is. */
  const place = (page) => page.run(`const parts = [...document.querySelectorAll(".prose > :is(h2, p:not(.go-on))")];
    return parts.findLastIndex((part) => part.getBoundingClientRect().top <= innerHeight / 4 + 1)`);
  const offered = `document.querySelector(".go-on button")`;

  test("opens where the reader stopped, from the home page and from the post", async () => {
    for (const width of [390, 1280]) {
      using page = await open("posts/the-cat.html", { width });
      await page.run("localStorage.clear()");
      // Looking at the top isn't reading.
      await go(page, "index.html");
      expect(await begun(page)).toEqual([]);
      expect(await page.run(`return document.querySelector(".resume")`)).toBe(null);

      await go(page, "posts/the-cat.html");
      expect(await page.run(`return ${offered}`)).toBe(null);
      await page.run(`document.getElementById("two").nextElementSibling.scrollIntoView({ block: "start", behavior: "instant" }); scrollBy({ top: 300, behavior: "instant" })`);
      const stopped = await page.run("return scrollY");
      const part = await place(page);
      expect(part).toBe(3);
      await go(page, "index.html");
      expect(await begun(page)).toEqual(["the-cat"]);
      expect(await page.run(`return document.querySelector(".resume span").textContent`)).toBe("Continue reading the cat");
      expect(await page.run("return document.documentElement.scrollWidth - innerWidth")).toBeLessThanOrEqual(0);

      await page.run(`document.querySelector(".resume a").click()`);
      await page.until(`location.pathname.endsWith("/the-cat.html") && scrollY > 0`);
      expect(await page.run("return location.hash")).toBe("");
      expect(Math.abs((await page.run("return scrollY")) - stopped)).toBeLessThan(5);

      // The top was all that was seen this time, which changes nothing.
      await go(page, "posts/note-1.html");
      await go(page, "posts/the-cat.html");
      await page.until(offered);
      await go(page, "posts/note-1.html");
      await go(page, "posts/the-cat.html");
      await page.run(`${offered}.click()`);
      expect(await place(page)).toBe(part);
      expect(await page.run(`return ${offered}`)).toBe(null);

      // Read to the end, there is nothing to go on with.
      await page.run(`document.querySelector(".similar").scrollIntoView({ behavior: "instant" })`);
      await page.until(`localStorage.getItem("begun") === "[]"`);
      await go(page, "index.html");
      expect(await begun(page)).toEqual([]);
      expect(await page.run(`return document.querySelector(".resume")`)).toBe(null);
    }
  });

  test("can be forgotten, and unreadable places do no harm", async () => {
    using page = await open("index.html");
    const one = { slug: "the-cat", title: "<b>The cat</b>", lang: "", part: 3, into: 0.5 };
    await page.run(`localStorage.setItem("begun", ${JSON.stringify(JSON.stringify([one, { ...one, slug: "note-1" }]))})`);
    await go(page, "index.html");
    expect(await page.run(`return document.querySelector(".resume a").textContent`)).toBe("<b>The cat</b>");
    await page.run(`document.querySelector(".resume button").click()`);
    expect(await begun(page)).toEqual(["note-1"]);
    expect(await page.run(`return document.querySelector(".resume")`)).toBe(null);

    for (const saved of ["{", "null", "[null]", '[{"slug":"../x","title":"a"}]', '[{"slug":"the-cat","part":99,"into":0}]']) {
      await page.run(`localStorage.setItem("begun", ${JSON.stringify(saved)})`);
      await go(page, "index.html");
      expect(await page.run(`return document.querySelector(".resume") === null && document.querySelectorAll(".todo-edit").length`), saved).toBe(2);
      await go(page, "posts/the-cat.html#go_on");
      expect(await page.run(`return scrollY || ${offered}`), saved).toBe(null);
    }
    await page.run("localStorage.clear()");
  });
});

test.skipIf(missing)("an old address keeps the part of the page a link points at", async () => {
  using page = await open("posts/the-kitten.html#two");
  await page.until(`location.pathname + location.hash === "/posts/the-cat.html#two"`);
});

describe.skipIf(missing)("without a connection", () => {
  const online = render({ site: { ...site, url: "https://example.com" }, home, posts });
  const serve = (port) => Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch(request) {
      const path = new URL(request.url).pathname.slice(1) || "index.html";
      const file = Bun.file(join(root, path));
      if (path === "posts/note-2.html" && gone) return new Response("Not found", { status: 404 });
      return new Response(online.get(path) ?? file, { headers: { "Content-Type": file.type } });
    },
  });
  let own = serve(0);
  const address = own.url.href;
  const disconnect = () => own.stop(true);
  const connect = () => {
    own = serve(new URL(address).port);
  };
  let gone = false;
  let page;
  const go = async (path) => {
    await page.view.navigate(new URL(path, address).href);
    return page.run("return document.querySelector('h1').textContent");
  };
  /** Paths of everything there is a copy of. */
  const kept = () => page.view.evaluate(`caches.open("blog ${address}").then((cache) => cache.keys()).then((keys) => keys.map(({ url }) => new URL(url).pathname))`);
  const untilKept = async (path, there = true) => {
    for (let i = 0; i < 100; i++) {
      if ((await kept()).includes(path) === there) return;
      await Bun.sleep(20);
    }
    throw new Error(`${path} was ${there ? "never kept" : "kept"}`);
  };

  beforeAll(async () => {
    page = await open(new URL("posts/note-1.html", address).href);
    // The pages only do this themselves on https.
    await page.view.evaluate(`navigator.serviceWorker.register("/offline.js").then(() => navigator.serviceWorker.ready).then(() => true)`);
    await page.until("navigator.serviceWorker.controller");
  });
  afterAll(() => {
    page?.view.close();
    return disconnect();
  });

  test("the home page, the list and the posts opened before are there", async () => {
    await go("posts/the-cat.html");
    await untilKept("/posts/the-cat.html");
    await disconnect();
    // The first post was open before anything could be kept.
    expect(await go("posts/note-1.html")).toBe("note 1");
    expect(await go("posts/the-cat.html")).toBe("the cat");
    expect(await go("")).toBe("Welcome to My Blog");
    expect(await page.run(`return document.querySelectorAll("#todo-list .todo-edit").length`)).toBe(2);
    expect(await go("posts/index.html?q=cat")).toBe("All posts");
    expect(await page.run(`return document.querySelectorAll(".year:not(.closest) li:not([hidden])").length`)).toBe(1);
    connect();
  });

  test("another post says so and lists the ones that can be read", async () => {
    await disconnect();
    expect(await go("posts/note-2.html")).toBe("There is no connection");
    await page.until(`!document.getElementById("saved_posts").hidden`);
    expect(await page.run(`return [...document.querySelectorAll("#saved_posts a")].map((a) => a.textContent)`)).toEqual(["the cat", "note 1"]);
    expect(await page.run(`return getComputedStyle(document.querySelector(".cover")).display`)).toBe("grid");
    connect();
    // It opens by itself once there is a connection.
    await page.run(`dispatchEvent(new Event("online"))`);
    await page.until(`document.querySelector("h1")?.textContent === "note 2"`);
  });

  test("a new version comes first, and a post that was removed is forgotten", async () => {
    await untilKept("/posts/note-2.html");
    const before = online.get("posts/note-1.html");
    online.set("posts/note-1.html", before.replace("note 1</h1>", "changed</h1>"));
    expect(await go("posts/note-1.html")).toBe("changed");
    gone = true;
    await page.view.evaluate(`fetch("/posts/note-2.html").then(({ status }) => status)`);
    await untilKept("/posts/note-2.html", false);
  });
});

describe.skipIf(missing)("the sections of a post", () => {
  const visible = `document.getElementById("post_sections").checkVisibility()`;

  test("open from the bar on a phone, and close when one is chosen", async () => {
    using page = await open("posts/the-cat.html", { width: 390, height: 800 });
    expect(await page.run(`return ${visible}`)).toBe(false);
    await page.run(`document.querySelector(".contents-button").click()`);
    expect(await page.run(`return ${visible}`)).toBe(true);
    await page.run(`document.querySelector("#post_sections li:nth-child(2) a").click()`);
    expect(await page.run(`return ${visible} + location.hash`)).toBe("false#two");
  });

  test("are beside the text on a wide screen", async () => {
    using page = await open("posts/the-cat.html");
    expect(await page.run(`return ${visible}`)).toBe(true);
    expect(await page.run(`return document.querySelector(".contents-button").checkVisibility()`)).toBe(false);
  });

  test("the first posts are on the first screen of a phone", async () => {
    using page = await open("posts/index.html", { width: 390, height: 844 });
    expect(await page.run(`return document.querySelector(".year li").getBoundingClientRect().top`)).toBeLessThan(700);
  });

  test("no page is wider than a phone", async () => {
    for (const path of ["index.html", "posts/index.html", "posts/the-cat.html", "posts/note-1.html"]) {
      using page = await open(path, { width: 360, height: 740 });
      expect(await page.run("return document.documentElement.scrollWidth - innerWidth"), path).toBeLessThanOrEqual(0);
    }
  });
});

describe.skipIf(missing)("the cover of every design", () => {
  for (const [width, height] of [[1280, 800], [360, 740]]) {
    test(`shows its words and its drawing at ${width} pixels`, async () => {
      using page = await open("posts/the-cat.html", { width, height });
      const covers = new Set();
      for (const design of designNames) {
        const cover = await page.run(`document.body.dataset.design = "${design}";
          document.querySelector(".cover .drawing").outerHTML = ${JSON.stringify(drawing(design, "the-cat"))};
          const box = (selector) => document.querySelector(selector).getBoundingClientRect();
          const title = box(".cover .title");
          const art = box(".cover .drawing");
          return {
            // What is on top in the middle of the title.
            words: document.elementFromPoint(title.x + title.width / 2, title.y + title.height / 2)?.closest(".band-text") !== null,
            inside: title.right <= innerWidth && title.bottom <= box(".cover").bottom,
            tall: art.height > 120 && art.width > 300,
            wide: document.documentElement.scrollWidth - innerWidth,
            layout: [art.x, art.y, art.width, art.height, title.x, title.y].map(Math.round).join(" "),
          };`);
        expect(cover, design).toMatchObject({ words: true, inside: true, tall: true });
        expect(cover.wide, design).toBeLessThanOrEqual(0);
        covers.add(cover.layout);
      }
      // On a phone two of them may come out the same.
      expect(covers.size).toBeGreaterThanOrEqual(width > 768 ? designNames.length : 6);
    });
  }
});

describe.skipIf(missing)("the drawings follow the scrolling", () => {
  /** What moves in a drawing, as one text that differs between rest and movement. */
  const state = (drawing) => `[...document.querySelectorAll("${drawing} [class]")].map((part) => {
    const { translate, rotate, scale, strokeWidth, strokeDashoffset } = getComputedStyle(part);
    return [translate, rotate, scale, part.matches(".dots") && strokeWidth, strokeDashoffset].join(" ");
  }).join("|")`;
  const atRest = (text) => text.split("|").every((part) => /^(none|0px) (none|0deg) (none|1) (false|0px) 0(px)?$/.test(part));
  const scroll = (page, to) => page.run(`scrollTo({ top: ${to}, behavior: "instant" }); return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))`);

  test("a cover is at rest at the top and moves when it leaves, in every design", async () => {
    using page = await open("posts/the-cat.html");
    for (const design of designNames) {
      await scroll(page, 0);
      await page.run(`document.body.dataset.design = "${design}"; document.querySelector(".cover .drawing").outerHTML = ${JSON.stringify(drawing(design, "the-cat"))}`);
      const before = await page.run(`return ${state(".cover .drawing")}`);
      expect(atRest(before), `${design}: ${before.slice(0, 80)}`).toBe(true);
      await scroll(page, `document.querySelector(".cover").offsetHeight / 2`);
      expect(atRest(await page.run(`return ${state(".cover .drawing")}`)), design).toBe(false);
    }
  });

  test("a band comes to rest once all of it is on screen, also at the end of a page", async () => {
    using page = await open("posts/note-1.html", { width: 1280, height: 500 });
    const last = ".around .band:last-child .drawing";
    expect(atRest(await page.run(`return ${state(last)}`))).toBe(false);
    await scroll(page, "document.documentElement.scrollHeight");
    expect(atRest(await page.run(`return ${state(last)}`))).toBe(true);
  });

  test("the newest post on the home page is at rest until it scrolls away", async () => {
    using page = await open("index.html", { width: 1280, height: 640 });
    const newest = ".band:first-child .drawing";
    expect(atRest(await page.run(`return ${state(newest)}`))).toBe(true);
    await scroll(page, `document.querySelector(".band").getBoundingClientRect().top + 200`);
    expect(atRest(await page.run(`return ${state(newest)}`))).toBe(false);
  });

  test("nothing moves for people who ask for less motion", async () => {
    using page = await open("posts/the-cat.html");
    await page.view.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await scroll(page, 300);
    expect(atRest(await page.run(`return ${state(".cover .drawing")}`))).toBe(true);
  });
});

test.skipIf(missing)("the parts of a series fold out, with their numbers in full", async () => {
  for (const width of [360, 1280]) {
    using page = await open("posts/part-2.html", { width, height: 800 });
    expect(await page.run(`return document.querySelector(".series ol").checkVisibility({ contentVisibilityAuto: true })`)).toBe(false);
    await page.run(`document.querySelector(".series summary").click()`);
    await page.until(`document.querySelector(".series ol").getBoundingClientRect().height > 300`);
    // Nothing is cut off at the side, where the numbers are.
    expect(await page.run(`return getComputedStyle(document.querySelector(".series"), "::details-content").overflowX`)).toBe("visible");
    expect(await page.run("return document.documentElement.scrollWidth - innerWidth")).toBeLessThanOrEqual(0);
    await page.run(`document.querySelector(".series li:nth-child(3) a").click()`);
    await page.until(`location.pathname === "/posts/part-3.html"`);
  }
});

test.skipIf(missing)("the word a search leads to stands out from what is around it", async () => {
  using page = await open("posts/part-1.html");
  for (const design of designNames) {
    const [text, code] = await page.run(`document.body.dataset.design = "${design}";
      return [".prose > p:not(.series)", "pre code"].map((selector) => getComputedStyle(document.querySelector(selector), "::target-text").backgroundColor)`);
    const [ground, ink] = await page.run(`const { backgroundColor, color } = getComputedStyle(document.querySelector("pre")); return [backgroundColor, color]`);
    expect([text, code], design).toEqual([ground, ink]);
  }
});

test.skipIf(missing)("a post is listed the same way whatever the design of the page", async () => {
  using page = await open("posts/note-1.html");
  const sizes = await page.run(`return ${JSON.stringify(designNames)}.map((design) => {
    document.body.dataset.design = design;
    const { fontSize, lineHeight } = getComputedStyle(document.querySelector(".around .title"));
    return fontSize + " " + lineHeight;
  })`);
  expect(new Set(sizes).size).toBe(1);
});

test.skipIf(missing)("the opening of the home page fits in every design, on a phone and a laptop", async () => {
  for (const width of [360, 1280]) {
    using page = await open("index.html", { width, height: 740 });
    for (const design of designNames) {
      const opening = await page.run(`document.body.dataset.design = document.querySelector(".band").dataset.design = "${design}";
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        return {
          wide: document.documentElement.scrollWidth - innerWidth,
          // The welcome, the drawing and the title follow each other.
          order: box(".intro").bottom <= box(".band").top + 1 && box(".band .drawing").bottom <= box(".band .title").top,
          tall: box(".band .drawing").height > 120,
        }`);
      expect(opening.wide, `${design} ${width}`).toBeLessThanOrEqual(0);
      expect(opening, `${design} ${width}`).toMatchObject({ order: true, tall: true });
    }
  }
});

test.skipIf(missing)("pictures of covers are 1200 by 630, also with a very long title", async () => {
  const folder = await mkdtemp(join(tmpdir(), "covers-"));
  try {
    await cp(join(root, "styles.css"), join(folder, "styles.css"));
    const long = post("a-very-long-title-".repeat(8) + "indeed", "2026-01-01", "design: rose", "Text.");
    const covers = [posts[0], long].map((one) => coverPicture(site, one));
    expect([...(await takeCovers(covers, folder))]).toEqual(covers.map(({ path }) => path));
    for (const { path } of covers) {
      const picture = await Bun.file(join(folder, path)).bytes();
      expect(await new Bun.Image(picture).metadata()).toMatchObject({ width: 1200, height: 630, format: "png" });
    }
  } finally {
    await rm(folder, { recursive: true });
  }
});

test.skipIf(missing)("a search on the home page opens All posts with the matches", async () => {
  using page = await open("index.html");
  await page.run(`document.querySelector(".search input").focus()`);
  await page.view.type("cat");
  await page.view.press("Enter");
  await page.until(`location.pathname === "/posts/index.html" && document.querySelector(".found")?.textContent === "9 posts"`);
  expect(await page.run(`return document.querySelector("[name=q]").value`)).toBe("cat");
});

test.skipIf(missing)("the panel of the local server tries other looks", async () => {
  const slug = "where-the-to-do-list-lives";
  const dev = Bun.spawn(["bun", join(root, "tools/dev.js")], { env: { ...process.env, PORT: "0" }, stdout: "pipe" });
  try {
    let address;
    const decoder = new TextDecoder();
    for await (const chunk of dev.stdout) if ((address = decoder.decode(chunk).match(/http\S+/)?.[0])) break;
    using page = await open(`${address}posts/${slug}.html`);
    const look = () => page.run(`const { design, palette } = document.body.dataset; return design + " " + palette + " " + getComputedStyle(document.querySelector(".cover")).backgroundColor`);
    const before = await page.run(`return document.querySelector(".cover .drawing").innerHTML`);
    await page.run(`document.querySelector(".looks-button").click(); document.querySelector("#try_looks [data-design=signal][data-palette='2']").click()`);
    expect(await look()).toBe("signal 2 rgb(255, 212, 0)");
    expect(await page.run(`return document.querySelector(".cover .drawing").innerHTML`)).not.toBe(before);
    expect(await page.run(`return document.querySelector("#try_looks pre").textContent`)).toBe("design: signal\npalette: 2");
    expect(await page.run(`return document.querySelectorAll("#try_looks [aria-pressed=true]").length`)).toBe(1);
    // Only posts have it, and only on the local server.
    await page.view.navigate(`${address}posts/index.html`);
    expect(await page.run(`return document.querySelector(".looks-button")`)).toBe(null);
    expect(await Bun.file(join(root, `posts/${slug}.html`)).text()).not.toContain("look.js");
  } finally {
    dev.kill();
  }
});

describe.skipIf(missing)("inside a post", () => {
  test("code can be copied, and the button is only on pages with code", async () => {
    using page = await open("posts/with-code.html");
    // The browser of the tests has no clipboard to look into.
    await page.run(`Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => { window.copied = text; } } })`);
    await page.run(`document.querySelector(".code button").click()`);
    await page.until(`document.querySelector(".code button").textContent === "Copied"`);
    expect(await page.run("return window.copied")).toBe("const a = 1 < 2; // yes\n\nb();");
    await page.run(`navigator.clipboard.writeText = async () => { throw new Error("no"); }; document.querySelector(".code button").click()`);
    await page.until(`document.querySelector(".code button").textContent === "Selected"`);
    expect(await page.run("return getSelection().toString().trim()")).toStartWith("const a = 1 < 2;");

    using other = await open("posts/note-1.html");
    expect(await other.run(`return document.querySelectorAll('.code, [src*="copy.js"]').length`)).toBe(0);
  });

  test("a note opens where it is mentioned, with the keyboard too", async () => {
    for (const slug of ["with-notes", "with-notes-ar"]) {
      for (const width of [360, 1280]) {
        using page = await open(`posts/${slug}.html`, { width, height: 740 });
        const isOpen = () => page.run(`return document.querySelector(".note-box").matches(":popover-open")`);
        const words = () => page.run(`return document.querySelector(".note-box").textContent.trim()`);
        const before = await page.run("localStorage.clear(); return scrollY");
        for (const [number, start] of [[1, "Some words"], [2, "See the first"]]) {
          await page.run(`document.getElementById("mark_${number}").focus({ preventScroll: true })`);
          await page.view.press("Enter");
          expect(await isOpen()).toBe(true);
          expect(await words()).toStartWith(start);
          expect(await words()).not.toContain("Back");
          // Right at the number, and all of it on the screen.
          const box = await page.run(`const note = document.querySelector(".note-box").getBoundingClientRect(); const mark = document.getElementById("mark_${number}").getBoundingClientRect();
            return { left: note.left, right: innerWidth - note.right, away: Math.max(note.top - mark.bottom, mark.top - note.bottom) }`);
          expect(box.left, `${slug} ${width}`).toBeGreaterThanOrEqual(0);
          expect(box.right, `${slug} ${width}`).toBeGreaterThanOrEqual(0);
          expect(box.away).toBeWithin(-1, 24);
          if (number === 1) await page.view.press("Escape");
          expect(await isOpen()).toBe(number === 2);
          if (number === 1) expect(await page.run("return document.activeElement.id")).toBe("mark_1");
        }
        // The second one mentions the first.
        await page.run(`document.querySelector(".note-box .mark a").click()`);
        expect(await words()).toStartWith("Some words");
        expect(await isOpen()).toBe(true);
        await page.view.press("Escape");
        // The page stayed where it was, so nothing was taken for read.
        expect(await page.run(`return scrollY + "|" + localStorage.getItem("read")`)).toBe(`${before}|null`);
        // A press on the number opens the note, and another one closes it.
        await page.view.click("#mark_1");
        expect(await isOpen()).toBe(true);
        await page.view.click("#mark_1");
        expect(await isOpen()).toBe(false);
        expect(await page.run(`return document.querySelectorAll("#note_1, #mark_1").length`)).toBe(2);
      }
    }
    using other = await open("posts/note-1.html");
    expect(await other.run(`return document.querySelectorAll('.note-box, [src*="notes.js"]').length`)).toBe(0);
  });

  test("a film plays, has its captions, and fits on the screen with its buttons", async () => {
    for (const width of [360, 1280]) {
      using page = await open("posts/with-films.html", { width, height: 700 });
      const box = `(({ width, height }) => [width, height])(document.querySelector("video").getBoundingClientRect())`;
      const before = await page.run(`return ${box}`);
      await page.until(`document.querySelector("video").readyState >= 2`);
      // The text below doesn't jump when the film arrives.
      expect(await page.run(`return ${box}`)).toEqual(before);
      expect(before[1]).toBeGreaterThan(200);
      expect(before[1]).toBeLessThanOrEqual(700 * 0.85);
      expect(await page.run("return document.documentElement.scrollWidth <= innerWidth")).toBe(true);
      await page.run(`const film = document.querySelector("video"); film.textTracks[0].mode = "showing"; film.muted = true; film.play()`);
      await page.until(`document.querySelector("video").textTracks[0].cues?.[0]?.text === "Nothing but teal"`);
      await page.until(`document.querySelector("video").currentTime > 0.1`);
    }
  });

  test("wide pictures open up close, with the keyboard too", async () => {
    for (const width of [360, 1280]) {
      using page = await open("posts/with-pictures.html", { width, height: 740 });
      const state = () => page.run(`const dialog = document.querySelector(".enlarged"); const [picture, words] = ["img", "p"].map((name) => dialog.querySelector(name));
        return [dialog.open, picture?.alt, picture?.lang, words.textContent, dialog.querySelector("span").textContent].join("|")`);
      expect(await page.run(`return document.querySelectorAll(".prose a.enlarge").length`)).toBe(2);
      await page.run(`document.querySelector(".enlarge").click()`);
      expect(await state()).toBe("true|Uno|it|La prima|1 of 2");
      // All of it fits on the screen, above the buttons.
      await page.until(`document.querySelector(".enlarged img").style.maxWidth === "1600px"`);
      expect(await page.run(`const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        return box(".enlarged img").height > 300 && box(".enlarged img").bottom <= box(".enlarged-bar").top && box(".enlarged-bar").bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth`)).toBe(true);
      await page.view.press("ArrowRight");
      expect(await state()).toBe("true|Due|it||2 of 2");
      await page.run(`document.querySelector(".enlarged [value='1']").click()`);
      expect(await state()).toStartWith("true|Uno|");
      await page.view.press("ArrowLeft");
      await page.view.press("Escape");
      // The keyboard goes on from the picture that was looked at last.
      await page.until(`!document.querySelector(".enlarged").open && document.activeElement.matches(".enlarge:has([alt=Due])")`);
      await page.run(`document.activeElement.click(); document.querySelector(".enlarged img").click()`);
      expect(await page.run(`return document.querySelector(".enlarged").open`)).toBe(false);
    }
  });

  test("Arabic posts start from the right on every design, and nothing is wider than the page", async () => {
    for (const width of [360, 1280]) {
      for (const design of designNames) {
        using page = await open(`posts/ar-${design}.html`, { width, height: 740 });
        const { wide, text, list, code, title, spacing } = await page.run(`
          const box = (selector) => document.querySelector(selector).getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(document.querySelector(".prose > p"));
          const style = getComputedStyle(document.querySelector("h1"));
          return {
            wide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            text: box(".prose > p").right - range.getBoundingClientRect().right,
            list: getComputedStyle(document.querySelector(".prose > ul:not(.similar)")).paddingRight,
            code: getComputedStyle(document.querySelector("li code")).direction + getComputedStyle(document.querySelector(".code")).direction,
            title: box("h1").left >= 0 && box("h1").right <= innerWidth,
            spacing: parseFloat(style.lineHeight) / parseFloat(style.fontSize),
          };`);
        expect({ wide, code, title }, `${design} ${width}`).toEqual({ wide: false, code: "ltrltr", title: true });
        expect(Math.abs(text)).toBeLessThan(1);
        expect(Number.parseFloat(list)).toBeGreaterThan(10);
        expect(spacing).toBeCloseTo(1.3);
      }
    }
  });

  test("the list of sections leads to headings in other alphabets", async () => {
    using page = await open("posts/ja-moss.html");
    expect(await page.run(`return [...document.querySelectorAll(".contents a")].filter((link) => document.getElementById(decodeURIComponent(link.hash.slice(1)))?.matches("h2")).length`)).toBe(3);
  });

  test("columns are aligned as the table asks", async () => {
    using page = await open("posts/with-code.html");
    expect(await page.run(`return [...document.querySelectorAll("td")].map((cell) => getComputedStyle(cell).textAlign.replace("-webkit-", ""))`)).toEqual(["start", "right"]);
  });

  test("filled callouts are readable on all 32 looks, in light and dark (WCAG AA)", async () => {
    using page = await open("posts/with-code.html");
    for (const scheme of ["light", "dark"]) {
      await page.view.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
      const hard = await page.run(`
        const box = document.querySelector(".callout.strong");
        const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const light = (colour) => {
          paint.fillStyle = colour;
          paint.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const hard = [];
        for (const design of ${JSON.stringify(designNames)}) for (const palette of [1, 2, 3, 4]) {
          Object.assign(document.body.dataset, { design, palette });
          const { color, backgroundColor } = getComputedStyle(box);
          const [dark, bright] = [light(color), light(backgroundColor)].sort((a, b) => a - b);
          if ((bright + 0.05) / (dark + 0.05) < 4.5) hard.push(design + " " + palette);
        }
        return hard;`);
      expect(hard).toEqual([]);
    }
  });
});
