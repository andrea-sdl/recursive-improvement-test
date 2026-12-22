// Turns content/*.md into pages.
//
//   bun run build     write everything
//   bun run check     fail if the written pages are out of date
//
// Reads   content/*.md, content/*.css, index.html, styles.css, site.json
// Writes  posts/*.html, posts/words.js, posts/pictures/ and the marked parts and
//         the look of index.html. Once site.json has the site's address, also
//         feed.xml, sitemap.xml, 404.html, manifest.webmanifest,
//         posts/not_saved.html and posts/covers/

import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import "../shared.js";
import { setCode } from "./code.js";
import { COVER_STYLE, takeCovers } from "./covers.js";
import { aboutFilm, filmDoubts, linkPlayers, playerFor, setPlayers } from "./film.js";
import { setText, setType } from "./type.js";

const { designFor, designNames, drawing, paletteFor, palettes, wordsIn } = globalThis.blog;

const POSTS_ON_HOME = 6;
const SECTIONS_FOR_CONTENTS = 3;
const RELATED = 3;
const MENTIONS = 5;
const TOPICS_ON_HOME = 12;
// Letters in the first paragraph, enough for three lines beside a large first letter.
const LONG_OPENING = 160;
// Wide enough for a phone, and for the text column on a sharp screen.
const PICTURE_WIDTHS = [640, 1280];
// For looking at a picture up close, with nothing around it. Only fetched when someone does.
const LARGE_PICTURE = 2560;
// Narrower pictures are hardly any larger on their own than in the text.
const WORTH_ENLARGING = 800;
const PICTURE_QUALITY = 80;
// Below this many bytes a picture is used as it is.
const SMALL_PICTURE = 100_000;
const SETTINGS = ["title", "date", "updated", "description", "topics", "series", "design", "palette", "colours", "language", "formerly", "draft"];
const ONLINE_ONLY = ["feed.xml", "sitemap.xml", "404.html", "manifest.webmanifest"];
const RTL_SCRIPTS = new Set(["Adlm", "Arab", "Hebr", "Mand", "Mend", "Nkoo", "Rohg", "Samr", "Syrc", "Thaa"]);
const BY_BUILD = "Written by tools/build.js";
const WRITTEN = `<!-- ${BY_BUILD}`;
const root = join(import.meta.dir, "..");
const styles = await Bun.file(join(root, "styles.css")).text();

export const escape = (text) => Bun.escapeHTML(String(text));

/** A title as HTML, keeping short hyphenated words such as "to-do" on one line. */
export const titleHtml = (title) =>
  escape(title).replace(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu, (word) => (word.length > 14 ? word : `<span class="whole">${word}</span>`));

// Browsers that can will get a page ready while the pointer rests on its link.
// Only links between pages of the site: relative ones that end in .html.
const SPECULATION = `<script type="speculationrules">{"prerender":[{"where":{"selector_matches":"a[href$='.html']:not([href*=':'], [aria-current])"},"eagerness":"moderate"}]}</script>\n`;

const designTitle = (name) => name[0].toUpperCase() + name.slice(1);
const isSlug = (text) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(text);
/** Whether a text is a date that exists, such as 2026-12-22. */
const isDay = (text) => {
  const parsed = new Date(`${text}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(+parsed) && parsed.toISOString().slice(0, 10) === text;
};
/** A search that leads to All posts, which reads it from the address. It needs no script on the page it is on. */
const searchForm = (label, up = "") => `<form class="search" role="search" action="${up}posts/index.html">
<label class="field"><span>${label}</span><input type="search" name="q" dir="auto" autocomplete="off" enterkeyhint="search" required></label>
<button class="button">Search</button>
</form>`;
/** The feed as a link people can see. */
const feedLink = (site, up = "") => (site.url ? `<a href="${up}feed.xml">RSS</a>\n` : "");
/**
 * What lets the blog be installed like an app and opened without a connection:
 * offline.js keeps the copies. Not on the local server, whose address other
 * projects use as well, and not for files opened from a folder.
 */
const offline = (site, up = "") =>
  site.url
    ? `<link rel="manifest" href="${up}manifest.webmanifest">
<link rel="apple-touch-icon" href="${up}icon.png">
<script>if (location.protocol === "https:") navigator.serviceWorker?.register("${up}offline.js").catch(() => {})</script>\n`
    : "";
/** The way from the host to the site, for pages that are shown at any address. */
const fromHost = (site) => `${new URL(site.url).pathname.replace(/\/$/, "")}/`;
const countPosts = (count) => (count === 1 ? "1 post" : `${count.toLocaleString("en")} posts`);

/** How far apart two #rrggbb colours are in lightness, from 1 to 21 (WCAG). */
export function contrast(a, b) {
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [dark, bright] = [light(a), light(b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dark + 0.05);
}

/** The background, text and accent of a post, from the post itself or from styles.css. */
export function coloursOf({ design, palette, colours }, css = styles) {
  if (colours) return colours;
  const rule = palette > 1 ? `:where([data-design="${design}"])[data-palette="${palette}"] {` : `\n[data-design="${design}"] {`;
  const [, block = ""] = css.split(rule);
  return ["ground", "ink", "mark"].map((name) => block.split("}")[0].match(new RegExp(`--${name}: (#[0-9a-f]{6});`))?.[1]);
}

/** Colours the bar of the browser on a phone like the top of the page. */
const barColour = (post) => `<meta name="theme-color" content="${coloursOf(post)[0]}">\n`;

/** A topic as it is written in addresses: "Getting started" becomes "getting-started". */
export const topicKey = (topic) => topic.normalize("NFC").toLowerCase().replace(/[\s-]+/g, "-");

const markdown = (text, ids, fail) => tidyTags(Bun.markdown.html(text, { headings: { ids }, autolinks: true }), fail);

/**
 * Bun leaves everything but a to z out of the address of a section, which makes
 * "citt" of "Città" and nothing at all of "港の朝". Those get one with all their
 * letters, as on GitHub. The others keep theirs, so links to them go on working.
 */
function nameSections(html) {
  const heading = /<h([1-6]) id="([^"]*)">([\s\S]*?)<\/h\1>/g;
  const plainText = (text) => plain(text.replace(/<[^>]*>|\[\^[^\]]*\]/g, "")).normalize("NFC");
  const isPlain = (text) => /[a-z0-9]/i.test(text) && !/(?![\0-\x7F])[\p{L}\p{N}]/u.test(text);
  const taken = new Set([...html.matchAll(heading)].filter(([, , , text]) => isPlain(plainText(text))).map(([, , id]) => id));
  return html.replace(heading, (all, level, _, inner) => {
    const text = plainText(inner);
    if (isPlain(text)) return all;
    const name = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "").trim().replace(/\s+/g, "-") || "section";
    let id = name;
    for (let i = 1; taken.has(id); i++) id = `${name}-${i}`;
    taken.add(id);
    return `<h${level} id="${id}">${inner}</h${level}>`;
  });
}

/**
 * Takes the texts of the notes, "[^name]: Some text", out of a post. A note goes
 * on over the lines right below it, and over indented ones after an empty line.
 */
function splitNotes(source, fail) {
  const notes = new Map();
  const rest = [];
  let fence = "";
  let note;
  for (const line of source.split("\n")) {
    const indented = /^(\t| {2,})\S/.test(line);
    const ticks = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    const start = line.match(/^ {0,3}\[\^([\p{L}\p{N}_-]+)\]:[ \t]*(.*)$/u);
    if (fence) {
      // Code can show how a note is written without being one.
      if (ticks?.startsWith(fence) && line.trim() === ticks) fence = "";
      rest.push(line);
    } else if (start) {
      if (notes.has(start[1])) fail(`the note "[^${start[1]}]:" is there twice`);
      note = [start[2]];
      notes.set(start[1], note);
    } else if (note && !line.trim()) {
      note.push("");
      rest.push("");
    } else if (note && (indented || (note.at(-1) && !ticks))) {
      note.push(line.replace(/^(\t| {1,4})/, ""));
    } else {
      note = undefined;
      fence = ticks ?? "";
      rest.push(line);
    }
  }
  return { text: rest.join("\n"), notes };
}

/** Numbers the places that point at a note, and lists the notes under the text. */
function addNotes(html, notes, fail) {
  const order = [];
  const seen = new Set();
  const mark = (text) =>
    text.replace(/<(pre|code)\b[\s\S]*?<\/\1>|<[^>]*>|\[\^([\p{L}\p{N}_-]+)\]/gu, (all, _, name) => {
      if (name === undefined) return all;
      if (!notes.has(name)) fail(`"${all}" has no note. Add a line that starts with "${all}:", or put it between backticks if it isn't a note`);
      if (!order.includes(name)) order.push(name);
      const number = order.indexOf(name) + 1;
      // The way back leads to the first place that points at the note.
      const id = seen.has(name) ? "" : ` id="mark_${number}"`;
      seen.add(name);
      return `<sup class="mark"><a href="#note_${number}"${id} aria-label="Note ${number}">${number}</a></sup>`;
    });

  const text = mark(html);
  const items = [];
  // A note can point at another one, which makes the list longer on the way.
  for (const name of order) {
    const number = items.length + 1;
    const back = `<a class="back" href="#mark_${number}" aria-label="Back to where note ${number} is mentioned" lang="en">Back</a>`;
    const note = mark(markdown(notes.get(name).join("\n"), false, fail)).trim();
    items.push(`<li id="note_${number}">${note.endsWith("</p>") ? `${note.slice(0, -4)} ${back}</p>` : `${note}\n${back}`}</li>`);
  }
  const unused = [...notes.keys()].find((name) => !seen.has(name));
  if (unused !== undefined) fail(`nothing in the text points at the note "[^${unused}]:"`);
  return items.length ? `${text}<section class="notes" aria-label="Notes">\n<ol>\n${items.join("\n")}\n</ol>\n</section>\n` : text;
}

/** Shows the title of a picture, ![](a.jpg "Title"), as its caption, and puts pictures on lines that follow each other side by side. */
const arrangePictures = (html) =>
  html.replace(/<p>((?:\s*<img [^>]*>)+)\s*<\/p>/g, (all, images) => {
    const figures = [...images.matchAll(/<img [^>]*>/g)].map(([img]) => {
      const caption = img.match(/ title="([^"]*)"/)?.[1];
      return caption ? `<figure>${img.replace(/ title="[^"]*"/, "")}<figcaption>${caption}</figcaption></figure>` : `<figure>${img}</figure>`;
    });
    if (figures.length > 1) return `<div class="pictures">\n${figures.join("\n")}\n</div>`;
    return figures[0].includes("<figcaption>") ? figures[0] : all;
  });

/** The kinds of callout, "> [!NOTE]", as on GitHub. The true ones are filled with colour. */
const CALLOUTS = { note: false, tip: false, important: false, warning: true, caution: true };

/** Turns quotes that start with "[!NOTE]" into callouts. Words after it on the same line take the place of "Note". */
function addCallouts(html, fail) {
  // Quotes can be inside each other, so the end that belongs to each start is kept track of.
  const ends = [];
  return html.replace(/<blockquote>(?:\n<p>\[!(\w+)\][ \t]*(.*?)(<\/p>|<br ?\/?>\n|\n))?|<\/blockquote>/g, (all, name, own, end) => {
    if (all === "</blockquote>") return ends.pop() ?? all;
    if (name === undefined) {
      ends.push(all.replace("<", "</"));
      return all;
    }
    const kind = name.toLowerCase();
    if (!Object.hasOwn(CALLOUTS, kind)) fail(`unknown callout "[!${name}]", pick one of ${Object.keys(CALLOUTS).join(", ").toUpperCase()}`);
    ends.push("</div>");
    const label = own ? `<p class="callout-label">${own}</p>` : `<p class="callout-label" lang="en">${designTitle(kind)}</p>`;
    return `<div class="callout${CALLOUTS[kind] ? " strong" : ""}" role="note">\n${label}${end === "</p>" ? "" : "\n<p>"}`;
  });
}

const plain = (html) => html.replace(/&(lt|gt|quot|#39|#x27|amp);/g, (_, name) => ({ lt: "<", gt: ">", quot: '"', amp: "&" })[name] ?? "'");

/** Sets code in type, in a box that has room for the Copy button. Code reads from the left in every language. */
const arrangeCode = (html, rtl) =>
  html.replace(/<pre><code(?: class="language-([^"]*)")?>([\s\S]*?)<\/code><\/pre>/g, (_, name = "", code) =>
    `<div class="code"${rtl ? ' dir="ltr"' : ""}><pre tabindex="0" translate="no"><code>${setCode(plain(code), name)}</code></pre></div>`);

/**
 * Marks a first paragraph that can take a large first letter, which some designs
 * give it: a long one that starts with a letter, not with a picture, code or a quote mark.
 * Not for scripts such as Arabic, where the first letter is joined to the next.
 */
const markOpening = (html) =>
  html.replace(/^<p>(?=((?:<(?:a|em|strong)\b[^>]*>)*\p{L}[\s\S]*?)<\/p>)/u, (all, text) =>
    text.replace(/<[^>]*>/g, "").length < LONG_OPENING ? all : '<p class="opening">',
  );

/**
 * Leaves out the comments in a post, which are for whoever writes it, and puts
 * the attributes of tags written by hand between double quotes, where the rest
 * of the build looks for them.
 */
function tidyTags(html, fail) {
  return html.replace(
    /<(script|style|textarea)\b[\s\S]*?<\/\1>|<!--[\s\S]*?(-->|$)|<[a-z][^\s>/]*(?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)+\s*\/?>/gi,
    (all, _, end) => {
      // The browser would take everything after it for the comment, the end of the page included.
      if (end === "") fail('a comment that starts with "<!--" has no "-->" at its end');
      if (end || /^<(?:script|style|textarea)\b/i.test(all)) return end ? "" : all;
      return all.replace(/(\s[^\s"'>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g, (_, name, double, single, bare) =>
        `${name}="${double ?? (single ?? bare).replaceAll('"', "&quot;")}"`);
    },
  );
}

/** Splits a Markdown file into its front matter and body, and checks both. */
export function parsePost(slug, source) {
  const fail = (why) => {
    throw new Error(`content/${slug}.md: ${why}`);
  };
  if (!isSlug(slug)) fail("use only lowercase letters, numbers and dashes in the file name");
  if (slug === "index") fail('"index" is taken by the list of all posts, pick another file name');

  const match = source.replaceAll("\r\n", "\n").match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/);
  if (!match) fail("must start with front matter between two --- lines");

  let meta;
  try {
    meta = Bun.YAML.parse(match[1]) ?? {};
  } catch (error) {
    fail(`front matter is not valid YAML (${error.message})`);
  }

  if (typeof meta !== "object" || Array.isArray(meta)) fail('front matter must be lines such as "title: My post"');
  // A misspelt "draft" would publish the post, so nothing unknown gets through.
  const unknown = Object.keys(meta).find((key) => !SETTINGS.includes(key));
  if (unknown !== undefined) fail(`unknown setting "${unknown}", the settings are ${SETTINGS.join(", ")}`);

  const { title, date, colours, draft = false } = meta;
  const description = meta.description ?? "";
  const design = meta.design ?? designFor(slug);
  const palette = meta.palette ?? paletteFor(slug);
  const topics = meta.topics ?? [];
  const formerly = meta.formerly ?? [];
  const series = meta.series ?? "";
  if (!title) fail("needs a title");
  const day = String(date ?? "");
  if (!isDay(day)) fail("needs a real date written as YYYY-MM-DD");
  const updated = String(meta.updated ?? "");
  if (updated && !isDay(updated)) fail('"updated" must be a real date written as YYYY-MM-DD');
  if (updated && updated < day) fail(`"updated" is ${updated}, which is before the date of the post`);
  if (!designNames.includes(design)) fail(`unknown design "${design}", pick one of ${designNames.join(", ")}`);
  if (!palettes.includes(palette)) fail(`unknown palette "${palette}", pick one of ${palettes.join(", ")}`);
  if (!Array.isArray(topics) || !topics.every((topic) => ["string", "number"].includes(typeof topic) && String(topic).trim())) {
    fail('"topics" must be a list, such as [Food, Travel]');
  }
  if (!["string", "number"].includes(typeof series)) fail('"series" must be the name of one series, such as Learning to sail');
  if (!Array.isArray(formerly) || !formerly.every((name) => isSlug(String(name)) && name !== "index")) {
    fail('"formerly" must be a list of earlier file names without the .md, such as [my-old-name]');
  }
  if (typeof draft !== "boolean") fail(`"draft" must be true or false, not "${draft}"`);
  if (colours !== undefined) {
    if (!Array.isArray(colours) || colours.length !== 3 || !colours.every((colour) => /^#[0-9a-f]{6}$/i.test(colour))) {
      fail('"colours" must be three colours in quotes: ["#background", "#text", "#accent"], each with six digits');
    }
    const ratio = contrast(colours[0], colours[1]);
    if (ratio < 4.5) {
      fail(`the text colour is hard to read on the background (contrast ${(Math.floor(ratio * 10) / 10).toFixed(1)}, needs 4.5)`);
    }
  }

  let language = "";
  try {
    language = Intl.getCanonicalLocales(meta.language ?? [])[0] ?? "";
  } catch {
    fail(`"language" must be a code such as it, fr or pt-BR, not "${meta.language}"`);
  }

  const { text, notes } = splitNotes(match[2], fail);
  const body = nameSections(markdown(text, true, fail));
  const rtl = isRtl(language);
  // Last, so that quote marks change neither the address of a section nor the name of a note.
  const opened = setType(arrangePictures(addNotes(body, notes, fail)), language);
  if (body.includes("<h1 id=")) fail('the title is the only heading of the first level, start the ones in the text with "##"');

  return {
    slug,
    title: setText(String(title), language),
    description: setText(String(description), language),
    date: day,
    // Changed on the day it came out says nothing new.
    updated: updated === day ? "" : updated,
    topics: [...new Set(topics.map((topic) => String(topic).trim()))],
    series: setText(String(series).trim(), language),
    design,
    palette,
    colours,
    // The pages are in English, so there is no need to mark that.
    language: language === "en" ? "" : language,
    formerly: formerly.map(String),
    draft,
    html: setPlayers(arrangeCode(addCallouts(rtl ? opened : markOpening(opened), fail), rtl))
      // Wide tables scroll inside their own box instead of widening the page.
      .replaceAll("<table>", '<div class="scroll" tabindex="0" role="region" aria-label="Table"><table>')
      .replaceAll("</table>", "</table></div>")
      .replaceAll("<img ", '<img loading="lazy" ')
      // Posts can link to each other's Markdown files, which also works in an editor.
      .replace(/(<a [^>]*?href="(?:\.\/)?[a-z0-9-]+)\.md(?=["#])/g, "$1.html"),
  };
}

/** Newest first; same-day posts by file name, so the order never wobbles. */
export const byNewest = (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);

/** Every name in use, as a map of address to name. Stops at one spelt in two ways, which would split it. */
function namesIn(posts, kind, namesOf) {
  const first = new Map();
  for (const post of posts) {
    const { slug } = post;
    for (const name of namesOf(post)) {
      const key = topicKey(name);
      const seen = first.get(key);
      if (!seen) first.set(key, { name, slug });
      else if (seen.name !== name) {
        throw new Error(`content/${slug}.md: the ${kind} "${name}" is written "${seen.name}" in content/${seen.slug}.md, use the same spelling`);
      }
    }
  }
  return new Map([...first].map(([key, { name }]) => [key, name]));
}

/** Every topic in use, sorted, as a map of address to name. */
export const topicsOf = (posts) =>
  new Map([...namesIn(posts, "topic", ({ topics }) => topics)].sort((a, b) => a[1].localeCompare(b[1], "en")));

/**
 * What a post leads on to, as a map of post to { parts, before, after }: the
 * parts of its series, first to last, and the posts linked at the end of its
 * page. In a series those are the parts around it, otherwise the ones by date.
 * @param posts newest first
 */
export function aroundOf(posts) {
  namesIn(posts, "series", ({ series }) => (series ? [series] : []));
  const all = Map.groupBy(posts, ({ series }) => series);
  // Parts of the same day go by file name, with part-2 before part-10.
  for (const parts of all.values()) parts.sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug, "en", { numeric: true }));
  return new Map(
    posts.map((post, i) => {
      const parts = post.series ? all.get(post.series) : [];
      const place = parts.indexOf(post);
      const beside = (part, partLabel, step, label) => {
        if (part) return { post: part, label: partLabel };
        let other = i + step;
        // Parts of the same day can be next by date, and would be out of order here.
        while (parts.includes(posts[other])) other += step;
        return posts[other] && { post: posts[other], label };
      };
      return [post, {
        parts,
        before: beside(parts[place - 1], "Previous part", 1, "Older post"),
        after: beside(place < 0 ? undefined : parts[place + 1], "Next part", -1, "Newer post"),
      }];
    }),
  );
}

/** Which posts link to each post in their text, as a map of post to posts. Parts of one series have each other listed already. */
export function mentionsOf(posts) {
  const at = new Map(posts.flatMap((post) => [post.slug, ...post.formerly].map((name) => [`posts/${name}.html`, post])));
  const mentions = new Map(posts.map((post) => [post, new Set()]));
  for (const post of posts) {
    for (const [, link] of post.html.matchAll(/<a [^>]*?href="([^"]*)"/g)) {
      let to;
      try {
        to = at.get(target(post.slug, link)?.path);
      } catch {
        // brokenLinks names the links that aren't addresses.
      }
      if (to && to !== post && !(post.series && post.series === to.series)) mentions.get(to).add(post);
    }
  }
  return new Map([...mentions].map(([post, others]) => [post, [...others]]));
}

const longDate = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const mediumDate = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const time = ({ date }, format) => `<time datetime="${date}">${format.format(new Date(date))}</time>`;

/** The design of a post as attributes, with its own colours if it has them. */
function look({ design, palette, colours }, style = "") {
  const own = colours ? `--ground:${colours[0]};--ink:${colours[1]};--mark:${colours[2]}` : "";
  const all = [own, style].filter(Boolean).join(";");
  // The first set of colours is the one a design has by itself.
  return `data-design="${design}"${palette > 1 && !colours ? ` data-palette="${palette}"` : ""}${all ? ` style="${all}"` : ""}`;
}

/** Whether a language is written from right to left. "az-Arab" is, and "az" isn't. */
const isRtl = (language) => language !== "" && RTL_SCRIPTS.has(new Intl.Locale(language).maximize().script);

/** Says that the words of a post are in another language than the page, for screen readers, for splitting long words and for the side they start from. */
const inLanguage = ({ language }) => (language ? ` lang="${language}"${isRtl(language) ? ' dir="rtl"' : ""}` : "");

/** The opposite: words of the page in the middle of a post in another language. */
const inEnglish = ({ language }) => (language ? ` lang="en"${isRtl(language) ? ' dir="ltr"' : ""}` : "");

/** Turns the whole layout of a post around, cover and list of sections included. */
const sideOf = ({ language }) => (isRtl(language) ? ' dir="rtl"' : "");

/** Whether two posts would run together when one follows the other. */
const sameGround = (a, b) => a?.design === b.design && a.palette === b.palette && String(a.colours) === String(b.colours);

/** Posts as full-width bands, each in its own design. */
const bands = (list) =>
  list
    .map(({ post, base = "", label = "" }, i) => band(post, base, label, sameGround(list[i - 1]?.post, post)))
    .join("\n");

function band(post, base, label, repeated) {
  return `<a class="band"${repeated ? " data-repeated" : ""} ${look(post, `view-transition-name:post-${post.slug}`)} href="${base}${post.slug}.html">
  <span class="band-text">
    ${label ? `<span class="band-label">${label}</span>` : time(post, longDate)}
    <strong class="title"${inLanguage(post)}>${titleHtml(post.title)}</strong>
    ${post.description ? `<span class="band-description"${inLanguage(post)}>${escape(post.description)}</span>` : ""}
  </span>
  ${drawing(post.design, post.slug)}
</a>`;
}

/** @param up the way from the page to the root of the site */
function page({ site, title, description, path, body, head = "", bodyAttributes = "", up = "../" }) {
  const canonical = site.url && path ? `${site.url}/${path}` : "";
  return `<!DOCTYPE html>
${WRITTEN}. Edit content/ or tools/build.js instead. -->
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · ${escape(site.name)}</title>
<meta name="description" content="${escape(description)}">
<meta name="color-scheme" content="light dark">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
${canonical ? `<link rel="canonical" href="${escape(canonical)}">\n<meta property="og:url" content="${escape(canonical)}">\n` : ""}${site.url ? `<link rel="alternate" type="application/rss+xml" title="${escape(site.name)}" href="${up}feed.xml">\n` : ""}<link rel="icon" href="${up}icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}styles.css">
${offline(site, up)}${head}${SPECULATION}</head>
<body${bodyAttributes}>
<a class="skip" href="#page_content">Skip to content</a>
<header class="site-header">
  <a class="site-name" href="${up}index.html">${escape(site.name)}</a>
  <nav aria-label="Main">
    <a href="${up}posts/index.html"${path === "posts/index.html" ? ' aria-current="page"' : ""}>All posts</a>
    <a href="${up}index.html#todo">To do</a>
${feedLink(site, up)}  </nav>
</header>
${body}
</body>
</html>
`;
}

/**
 * Links to the sections of a post, for posts long enough to need them. They sit
 * beside the text on wide screens, and open from the button on narrow ones.
 * The ids have an underscore so they can't clash with the id of a heading.
 */
function contents({ html, ...post }) {
  const sections = [...html.matchAll(/<h2 id="([^"]*)">([\s\S]*?)<\/h2>/g)];
  if (sections.length < SECTIONS_FOR_CONTENTS) return { button: "", list: "" };
  const items = sections.map(([, id, text]) => `<li><a href="#${id}">${text.replace(/<sup class="mark">.*?<\/sup>|<[^>]*>/g, "")}</a></li>`);
  // After the text, so that a search that opens a post at a word finds it in the text first.
  return {
    button: `<button class="contents-button" type="button" popovertarget="post_sections">In this post</button>\n`,
    list: `<nav class="contents" id="post_sections" popover aria-label="In this post" onclick="if (event.target.closest('a')) this.hidePopover()">\n<ul${inLanguage(post)}>\n${items.join("\n")}\n</ul>\n</nav>\n`,
  };
}

/** A post as a small cover, on All posts and under a post. */
const tile = (post, { attributes, art = "", format = shortDate }) =>
  `<li ${attributes}><a href="${post.slug}.html"><span class="swatch">${art}</span><span class="row-title"${inLanguage(post)}>${titleHtml(post.title)}</span>${time(post, format)}</a></li>`;

/** Two Chinese characters say as much as a longer word in letters. */
const isWord = (word) => /^\p{Script=Han}{2}$/u.test(word);

/** The different words in a post's text. */
const wordsOf = ({ description, series, html }) => new Set(wordsIn(`${description} ${series} ${html.replace(/<p class="callout-label" lang="en">.*?<\/p>|<[^>]*>|&#?\w+;/g, " ")}`));

/**
 * The posts most like each post, as a map of post to posts, best first.
 *
 * Two posts are alike when they share words that few other posts use, and more
 * so when they share a topic. Only plain arithmetic is used, with no logarithms,
 * so every computer gets the same order.
 * @param posts newest first
 * @param words a map of post to its words
 * @param around what aroundOf gives: those posts are linked from the page already
 */
export function relatedTo(posts, words = new Map(posts.map((post) => [post, wordsOf(post)])), around = aroundOf(posts)) {
  // A word in many posts says little about any of them.
  const rare = Math.min(60, Math.max(2, posts.length / 10));
  const using = new Map();
  const about = new Map();
  const add = (map, key, number) => (map.has(key) ? map.get(key).push(number) : map.set(key, [number]));
  posts.forEach((post, number) => {
    for (const word of words.get(post)) if (word.length > 2 || isWord(word)) add(using, word, number);
    for (const topic of post.topics) add(about, topic, number);
  });

  const related = new Map();
  posts.forEach((post) => {
    const weight = new Float64Array(posts.length);
    const shared = new Uint16Array(posts.length);
    const topics = new Uint16Array(posts.length);
    for (const word of words.get(post)) {
      const others = using.get(word);
      if (!others || others.length > rare) continue;
      for (const other of others) {
        weight[other] += 1 / Math.sqrt(others.length);
        shared[other]++;
      }
    }
    for (const topic of post.topics) for (const other of about.get(topic)) topics[other]++;

    const { parts, before, after } = around.get(post);
    const linked = new Set([post, ...parts, before?.post, after?.post]);
    const best = [];
    posts.forEach((candidate, other) => {
      if (!(topics[other] || shared[other] > 2) || linked.has(candidate)) return;
      // Long posts share more words with everything, so length counts against them.
      const score = (0.01 + weight[other] / Math.sqrt(words.get(posts[other]).size + 1)) * (1 + topics[other]);
      const place = best.findIndex((entry) => entry.score < score);
      if (place >= 0) best.splice(place, 0, { score, other });
      else if (best.length < RELATED) best.push({ score, other });
      best.length = Math.min(best.length, RELATED);
    });
    related.set(post, best.map(({ other }) => posts[other]));
  });
  return related;
}

/** The first picture in a post, if other sites can show it. */
function firstPicture({ html }) {
  const link = html.match(/<img [^>]*?src="([^"]*)"/)?.[1];
  // Pictures written into the page itself have no address, and vector ones aren't shown.
  return link && !/^data:|\.svg$/i.test(link) ? link.replaceAll("&amp;", "&") : "";
}

/** What other sites show next to a link to a post: its first picture, or else the one of its cover. */
function sharedPicture(site, post) {
  const link = firstPicture(post) || (post.cover ?? "").replace("posts/", "");
  if (!site.url || !link) return "";
  const url = new URL(link, `${site.url}/posts/${post.slug}.html`);
  return `<meta property="og:image" content="${escape(url)}">\n<meta name="twitter:card" content="summary_large_image">\n`;
}

const ownStylesheet = ({ slug, stylesheet }) => (stylesheet ? `<link rel="stylesheet" href="../content/${slug}.css">\n` : "");

const cover = (post) => `<header class="cover" style="view-transition-name: post-${post.slug}">
  <div class="band-text">
    ${post.updated ? `<p>${time(post, longDate)}, updated ${time({ date: post.updated }, longDate)}</p>` : time(post, longDate)}
    <h1 class="title"${inLanguage(post)}>${titleHtml(post.title)}</h1>
    ${post.description ? `<p class="band-description"${inLanguage(post)}>${escape(post.description)}</p>` : ""}
  </div>
  ${drawing(post.design, post.slug)}
</header>`;

/**
 * The page a picture of a cover is taken of, and the path of that picture. Like
 * with photos, the name has a fingerprint in it of everything that shows.
 * @param own the text of the post's own stylesheet
 */
export function coverPicture(site, post, own = "") {
  const shown = [site.name, titleHtml(post.title), post.language + sideOf(post), look(post), coloursOf(post), drawing(post.design, post.slug), own, COVER_STYLE];
  const fingerprint = new Bun.CryptoHasher("sha256").update(JSON.stringify(shown)).digest("hex").slice(0, 10);
  return {
    slug: post.slug,
    path: `posts/covers/${post.slug}-${fingerprint}.png`,
    html: page({ site, title: post.title, description: "", bodyAttributes: ` class="post" ${look(post)}`, head: ownStylesheet(post) + COVER_STYLE, body: `<main${sideOf(post)}>${cover(post)}</main>` }),
  };
}

const linkTo = (post) => `<a href="${post.slug}.html"${inLanguage(post)}>${titleHtml(post.title)}</a>`;

/** Above the text of a post in a series: which part it is, and the others behind it. */
function seriesList(post, parts) {
  if (!parts.length) return "";
  const lang = inEnglish(post);
  const place = `<span${inLanguage(post)}>${escape(post.series)}</span>, part ${parts.indexOf(post) + 1}`;
  if (parts.length === 1) return `<p class="series"${lang}>${place}</p>\n`;
  const items = parts.map((part) => (part === post ? `<li aria-current="true"${inLanguage(part)}>${titleHtml(part.title)}</li>` : `<li>${linkTo(part)}</li>`));
  return `<details class="series"${lang}>\n<summary>${place} of ${parts.length}</summary>\n<ol>\n${items.join("\n")}\n</ol>\n</details>\n`;
}

/** Under the text: the posts that link to this one, the newest first and the rest folded away. */
function mentionsList(post, mentions) {
  if (!mentions.length) return "";
  const list = (posts) => `<ul>\n${posts.map((other) => `<li>${linkTo(other)}</li>`).join("\n")}\n</ul>`;
  const rest = mentions.slice(MENTIONS);
  return `<section class="mentions" aria-labelledby="post_mentions"${inEnglish(post)}>
<p id="post_mentions">Mentioned in</p>
${list(mentions.slice(0, MENTIONS))}
${rest.length ? `<details>\n<summary>${rest.length} more</summary>\n${list(rest)}\n</details>\n` : ""}</section>\n`;
}

function postPage(site, post, { parts, before, after, related, mentions }) {
  const sections = contents(post);
  const around = [before, after].filter(Boolean);
  return page({
    site,
    title: post.title,
    description: post.description || post.title,
    path: `posts/${post.slug}.html`,
    bodyAttributes: ` class="post" ${look(post)}`,
    head:
      `<meta property="og:type" content="article">\n<meta property="article:published_time" content="${post.date}">\n` +
      (post.updated ? `<meta property="article:modified_time" content="${post.updated}">\n` : "") +
      sharedPicture(site, post) +
      `<script src="../read.js" defer></script>\n` +
      (post.html.includes('<div class="code">') ? `<script src="../copy.js" defer></script>\n` : "") +
      (post.html.includes('<a class="enlarge"') ? `<script src="../enlarge.js" defer></script>\n` : "") +
      (post.html.includes('<section class="notes"') ? `<script src="../notes.js" defer></script>\n` : "") +
      barColour(post) +
      ownStylesheet(post),
    body: `<main id="page_content">
<article${sideOf(post)}>
${cover(post)}
${sections.button}<div class="prose"${inLanguage(post)}>
${seriesList(post, parts)}${post.html}${mentionsList(post, mentions)}<ul class="similar"${inEnglish(post)}>
${post.topics.map((topic) => `<li><a href="index.html?topic=${escape(encodeURIComponent(topicKey(topic)))}">All posts about ${escape(topic)}</a></li>\n`).join("")}<li><a href="index.html?design=${post.design}">All posts in the ${designTitle(post.design)} design</a></li>
</ul>
</div>
${sections.list}</article>
${
      related.length
        ? `<section class="related" aria-labelledby="related_posts">
<h2 id="related_posts">More like this</h2>
<ul>
${related.map((other) => tile(other, { attributes: look(other, `view-transition-name:post-${other.slug}`), art: drawing(other.design, other.slug), format: mediumDate })).join("\n")}
</ul>
</section>\n`
        : ""
    }</main>
${around.length ? `<nav class="bands around" aria-label="More posts">\n${bands(around)}\n</nav>` : ""}`,
  });
}

/** Left at the old address of a post that was renamed. */
function movedPage(site, post) {
  return page({
    site,
    title: post.title,
    description: "This post has a new address.",
    // The canonical link names the new address too.
    path: `posts/${post.slug}.html`,
    // The script keeps the part of the page a link points at. Without scripts the browser goes to the top.
    head: `<script>location.replace("${post.slug}.html" + location.hash)</script>\n<meta http-equiv="refresh" content="0; url=${post.slug}.html">\n`,
    bodyAttributes: ` class="post" ${look(post)}`,
    body: `<main id="page_content" class="prose">
<h1>This post has moved</h1>
<p><a href="${post.slug}.html"${inLanguage(post)}>${titleHtml(post.title)}</a></p>
</main>`,
  });
}

/** What a static host shows for an address that doesn't exist, however deep it is. */
function missingPage(site) {
  const up = fromHost(site);
  return page({
    site,
    title: "Page not found",
    description: "There is no page at this address.",
    up,
    head: `<meta name="robots" content="noindex">\n${barColour({ design: "rose", palette: 1 })}`,
    bodyAttributes: ' class="post" data-design="rose"',
    body: `<main id="page_content">
<div class="cover">
  <div class="band-text">
    <h1 class="title">There is no page here</h1>
    <p class="band-description">It may have been renamed or removed. You can look for it here, or go through <a href="${up}posts/index.html">all posts</a>.</p>
    ${searchForm("Search posts", up)}
  </div>
  ${drawing("rose", "404")}
</div>
</main>`,
  });
}

/** What offline.js shows in the place of a page that was never opened, when there is no connection. saved.js fills in the list. */
function notSavedPage(site) {
  const up = fromHost(site);
  return page({
    site,
    title: "No connection",
    description: "This page can be opened once there is a connection.",
    up,
    head: `<meta name="robots" content="noindex">\n${barColour({ design: "ice", palette: 3 })}<script src="${up}saved.js" defer></script>\n`,
    bodyAttributes: ' class="post" data-design="ice" data-palette="3"',
    // A low cover, so that the list is on the first screen.
    body: `<main id="page_content">
<div class="cover" style="--height: 13rem; min-height: 0">
  <div class="band-text">
    <h1 class="title">There is no connection</h1>
    <p class="band-description">This page hasn’t been opened on this device before, so there is no copy of it. It opens by itself once you are back online. The <a href="${up}index.html#todo">to-do list</a> and the list of <a href="${up}posts/index.html">all posts</a> work in the meantime.</p>
  </div>
  ${drawing("ice", "offline")}
</div>
<section class="prose" id="saved_posts" hidden>
<h2>Posts you can read now</h2>
<ul></ul>
</section>
</main>`,
  });
}

/** What the blog looks like as an app: its name, its icon and the colours of the newest post while it opens. */
function manifest(site, [newest]) {
  const [ground] = newest ? coloursOf(newest) : ["#1f3bb3"];
  return `${JSON.stringify(
    {
      // JSON has no comments. Browsers leave out what they don't know.
      _: `${BY_BUILD}. Edit site.json or tools/build.js instead.`,
      name: site.name,
      description: site.description,
      start_url: "index.html",
      scope: "./",
      display: "standalone",
      // With a way back, where there is a choice.
      display_override: ["minimal-ui", "standalone"],
      background_color: ground,
      theme_color: ground,
      icons: [
        { src: "icon.svg", type: "image/svg+xml", sizes: "any" },
        { src: "icon.png", type: "image/png", sizes: "512x512", purpose: "any" },
        { src: "icon.png", type: "image/png", sizes: "512x512", purpose: "maskable" },
      ],
      shortcuts: [
        { name: "To do", url: "index.html#todo" },
        { name: "All posts", url: "posts/index.html" },
      ],
    },
    null,
    2,
  )}\n`;
}

function archivePage(site, posts, topics) {
  const years = Map.groupBy(posts, (post) => post.date.slice(0, 4));
  const used = designNames.filter((name) => posts.some((post) => post.design === name));
  const row = (post) =>
    tile(post, { attributes: look(post) + (post.topics.length ? ` data-topics="${escape(post.topics.map(topicKey).join(" "))}"` : "") });

  return page({
    site,
    title: "All posts",
    description: `Every post on ${site.name}, newest first.`,
    path: "posts/index.html",
    // Drawn before the first paint, so the page can grow back out of a post.
    head: `<script src="../shared.js" defer blocking="render"></script>\n<script src="../archive.js" defer blocking="render"></script>\n`,
    body: `<main id="page_content" class="archive">
<h1>All posts</h1>
<form class="filters" role="search" hidden>
  <label class="field"><span>Search posts</span><input type="search" name="q" dir="auto" autocomplete="off"></label>
${
    topics.size
      ? `  <label class="field topic"><span>Topic</span><select name="topic">
    <option value="">All</option>
    ${[...topics].map(([key, name]) => `<option value="${escape(key)}">${escape(name)}</option>`).join("\n    ")}
  </select></label>\n`
      : ""
  }  <fieldset class="view">
    <legend>Show as</legend>
    <div class="strip">
    <label class="chip"><input type="radio" name="view" value="covers" checked><span>Covers</span></label>
    <label class="chip"><input type="radio" name="view" value="list"><span>List</span></label>
    </div>
  </fieldset>
  <fieldset class="designs">
    <legend>Design</legend>
    <div class="strip">
    <label class="chip"><input type="radio" name="design" value="" checked><span>All</span></label>
    ${used.map((name) => `<label class="chip" data-design="${name}"><input type="radio" name="design" value="${name}"><span>${designTitle(name)}</span></label>`).join("\n    ")}
    </div>
  </fieldset>
</form>
<div class="results">
  <p class="found" role="status">${countPosts(posts.length)}</p>
  <button class="text-button" id="meant" type="button" hidden></button>
  <label class="unread" hidden><input type="checkbox" id="unread"><span>Only ones I haven’t read</span></label>
  <button class="text-button" id="random" type="button" hidden>Open a random one</button>
  <button class="text-button" id="clear" type="button" hidden>Show all posts</button>
</div>
${years.size > 1 ? `<nav class="years" aria-label="Years">\n${[...years.keys()].map((year) => `<a href="#y${year}">${year}</a>`).join("\n")}\n</nav>` : ""}
${[...years].map(([year, list]) => `<section class="year" id="y${year}">\n<h2>${year}</h2>\n<ul>\n${list.map(row).join("\n")}\n</ul>\n</section>`).join("\n")}
</main>`,
  });
}

/**
 * Which posts use which word, for the search on the All posts page.
 * Posts are numbered from the oldest, so a new post only adds to the lines.
 * Each number is written as the step from the one before, in base 36, which
 * keeps the file at about a third of the size.
 */
function wordIndex(posts, words) {
  const index = new Map();
  posts.toReversed().forEach((post, number) => {
    for (const word of words.get(post)) {
      if (!index.has(word)) index.set(word, []);
      index.get(word).push(number);
    }
  });
  const steps = (numbers) => numbers.map((number, i) => (number - (numbers[i - 1] ?? 0)).toString(36)).join(" ");
  const lines = [...index.keys()].sort().map((word) => `"${word}":"${steps(index.get(word))}"`);
  return `// Written by tools/build.js.\nblog.words = {\n${lines.join(",\n")}\n};\n`;
}

/** Where a link in a post leads, as a path from the root, or null when it leaves the site. */
function target(slug, link) {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(link)) return null;
  const url = new URL(link.replaceAll("&amp;", "&"), `http://site/posts/${slug}.html`);
  const path = decodeURIComponent(url.pathname).slice(1);
  return { path: path === "" || path.endsWith("/") ? `${path}index.html` : path, part: decodeURIComponent(url.hash.slice(1)) };
}

/**
 * Links and images in posts that lead nowhere, as readable messages.
 * @param read gives the text of a page of the site, to look for the part a link points at
 */
export async function brokenLinks(posts, exists, read = () => undefined) {
  const broken = [];
  for (const { slug, html } of posts) {
    for (const [, link] of html.matchAll(/<[a-z][^>]*?\s(?:href|src)="([^"]*)"/g)) {
      const report = (why) => broken.push(`content/${slug}.md: "${link}" ${why}`);
      let to;
      try {
        to = target(slug, link);
      } catch {
        report("is not a valid address");
        continue;
      }
      if (!to) continue;
      const { path, part } = to;
      if (/\.hei[cf]$/i.test(path)) {
        report("is a kind of picture most browsers can't show, save it as a JPEG");
        continue;
      }
      if (path !== `posts/${slug}.html` && !(await exists(path))) {
        report(`leads to ${path}, which doesn't exist or is a draft`);
        continue;
      }
      const text = part && part !== "top" && !part.startsWith(":~:") && read(path);
      if (text && !text.includes(` id="${escape(part)}"`)) report(`leads to a part of ${path} that doesn't exist`);
    }
  }
  return broken;
}

/**
 * The smaller copies of a picture that the pages use, as { path, width }, the
 * smallest first. One wider than the last of PICTURE_WIDTHS is for looking at up close.
 * The name has a fingerprint of the picture in it, so a changed picture gets new
 * copies, and "bun run check" can tell by the name alone that they are up to date.
 * @param bytes the picture's file
 */
export function copiesOf(path, bytes, { width, format }) {
  if (bytes.length < SMALL_PICTURE || !["jpeg", "png", "webp"].includes(format) || isAnimated(bytes)) return [];
  const name = path.split("/").at(-1).replace(/\.\w+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "picture";
  const fingerprint = new Bun.CryptoHasher("sha256").update(`${PICTURE_QUALITY} `).update(bytes).digest("hex").slice(0, 10);
  const widths = new Set(PICTURE_WIDTHS.map((most) => Math.min(most, width)));
  // Not for a picture that is hardly wider than the copy before it.
  if (width > PICTURE_WIDTHS.at(-1) * 1.25) widths.add(Math.min(LARGE_PICTURE, width));
  return [...widths].map((width) => ({ path: `posts/pictures/${name}-${fingerprint}-${width}.webp`, width }));
}

/**
 * Things in posts that may be mistakes, as readable messages. They don't stop the build.
 * @param names the files in the content folder
 * @param today as YYYY-MM-DD
 */
export function doubts(posts, names, today) {
  const found = names
    .filter((name) => /\.(md|mdx|markdown)$/i.test(name) && !/^[^/\\]*\.md$/.test(name))
    .map((name) => `content/${name}: isn't a post, because those are right in the content folder and end in .md`);
  for (const { slug, date, draft, html } of posts) {
    if (date > today && !draft) found.push(`content/${slug}.md: is on the site already, although its date is ${date}. Add "draft: true" to keep it off until then`);
    for (const [tag, name] of html.matchAll(/<(img|video|audio)\b[^>]*>/g)) {
      // Said to be only decoration.
      if (/\srole="(presentation|none)"/.test(tag) || /\s(alt|aria-label|title)="[^"]*[^"\s][^"]*"/.test(tag.replace(name === "img" ? / title="[^"]*"/ : "", ""))) continue;
      const link = tag.match(/\ssrc="([^"#]*)/)?.[1] ?? "";
      const what = { img: ["picture", "can't see it"], video: ["film", "can't see it"], audio: ["recording", "can't hear it"] }[name];
      found.push(`content/${slug}.md: the ${what[0]} ${link} has no description for people who ${what[1]}`);
    }
  }
  return found;
}

/**
 * Whether a picture says where it was taken. Cameras and phones write that into
 * the file, in one of two ways or both: as numbers (Exif) or as text (XMP).
 */
export function tellsPlace(bytes) {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
  if (file.includes("GPSLatitude")) return true;
  // How JPEG, PNG and WebP start the part with the numbers, and how far on they are.
  for (const [name, skip] of [["Exif\0\0", 6], ["eXIf", 4], ["EXIF", 8]]) {
    const start = file.indexOf(name, 0, "latin1") + skip;
    if (start < skip) continue;
    const order = file.toString("latin1", start, start + 2);
    if (order !== "II" && order !== "MM") continue;
    const short = (at) => (order === "II" ? file.readUInt16LE(at) : file.readUInt16BE(at));
    const long = (at) => (order === "II" ? file.readUInt32LE(at) : file.readUInt32BE(at));
    /** Where the value of a setting is, in a list that starts at a place in the file. */
    const find = (list, setting) => {
      for (let i = 0; i < short(list); i++) if (short(list + 2 + i * 12) === setting) return start + long(list + 10 + i * 12);
      return 0;
    };
    try {
      const place = find(start + long(start + 4), 0x8825);
      const latitude = place && find(place, 2);
      // Degrees, minutes and seconds, as fractions. Some cameras write zeros when they don't know.
      if (latitude && [0, 8, 16].some((step) => long(latitude + step) > 0)) return true;
    } catch {
      // It says that it goes on after the end of the file.
    }
  }
  return false;
}

/** Whether a PNG or WebP picture moves. A copy would only have its first frame. */
function isAnimated(bytes) {
  // Both formats say so near the start of the file.
  const start = Buffer.from(bytes.subarray(0, 4096)).toString("latin1");
  return start.includes("acTL") || (start.startsWith("RIFF") && start.includes("ANIM"));
}

/**
 * Writes the size of each picture into the page, so the text below it doesn't
 * jump when the picture arrives, and points the page at the smaller copies. A
 * wide picture also becomes a link to its largest copy, which enlarge.js opens
 * on the page itself.
 * @param look gives { width, height, copies } for a path, or null
 */
export async function preparePictures({ slug, html }, look) {
  const picture = /<img (?![^>]*\s(?:width|height)=)[^>]*?src="([^"]*)"[^>]*>|<a\b|<\/a>/g;
  const found = await Promise.all(
    [...html.matchAll(picture)].map(async ([, link]) => {
      if (link === undefined) return null;
      try {
        const to = target(slug, link);
        return to && (await look(to.path));
      } catch {
        return null;
      }
    }),
  );
  let i = 0;
  let linked = false;
  return html.replace(picture, (img, link) => {
    const about = found[i++];
    if (link === undefined) linked = img === "<a";
    if (!about) return img;
    const { width, height, copies = [] } = about;
    const size = `<img width="${width}" height="${height}" `;
    const from = ({ path }) => path.replace("posts/", "");
    // A picture that is a link already leads where the writer wants. Without a description the link would have no name.
    const enlarge = (img) => {
      if (linked || width < WORTH_ENLARGING) return img;
      const name = /\salt="[^"]+"/.test(img) ? "" : ' aria-label="Enlarge the picture" lang="en"';
      return `<a class="enlarge" href="${copies.length ? from(copies.at(-1)) : link}"${name}>${img}</a>`;
    };
    if (!copies.length) return enlarge(size + img.slice(5));
    const inText = copies.filter((copy) => copy.width <= PICTURE_WIDTHS.at(-1));
    // The browser picks a copy by the room the picture gets. Those that can't tell yet go by the width of the text.
    const choice = inText.length > 1 ? `srcset="${inText.map((copy) => `${from(copy)} ${copy.width}w`).join(", ")}" sizes="auto, (width < 42rem) 100vw, 38rem" ` : "";
    return enlarge(size + choice + img.slice(5).replace(`src="${link}"`, () => `src="${from(inText.at(-1))}"`));
  });
}

/** The addresses of the films and recordings of a post that are part of the site, also of those written as HTML. */
function playedIn({ slug, html }) {
  return [...html.matchAll(/<(?:video|audio|source)\b[^>]*?\ssrc="([^"]*)"/g)].flatMap(([, link]) => {
    try {
      const path = target(slug, link)?.path;
      return path && playerFor(path) ? [path] : [];
    } catch {
      // brokenLinks names the links that aren't addresses.
      return [];
    }
  });
}

/**
 * Writes the size of each film into the page, like that of pictures, and adds its
 * captions: the file next to it with the same name that ends in .vtt.
 * @param films a map of path to { width, height, captions }
 */
export function prepareFilms({ slug, html, language }, films) {
  return html.replace(/<video controls (?!width=|[^>]*><track )([^>]*?src="([^"]*)"[^>]*>)/g, (all, rest, link) => {
    let about;
    try {
      about = films.get(target(slug, link)?.path);
    } catch {}
    if (!about) return all;
    const size = about.width ? `width="${about.width}" height="${about.height}" ` : "";
    const captions = about.captions === undefined ? "" : `<track kind="captions" label="Captions" srclang="${language || "en"}" src="${link.replace(/\.\w+(?:[?#].*)?$/, ".vtt")}">`;
    return `<video controls ${size}${rest}${captions}`;
  });
}

function feed(site, posts) {
  const item = (post) => {
    const url = `${site.url}/posts/${post.slug}.html`;
    // Feed readers show the post somewhere else, so its links need the full address.
    // One size of each picture is enough there.
    const html = linkPlayers(post.html).replace(/ srcset="[^"]*" sizes="[^"]*"/g, "").replace(/(<[a-z][^>]*?\s(?:href|src)=")([^"]*)(?=")/g, (_, before, link) => before + escape(new URL(link.replaceAll("&amp;", "&"), url)));
    const text = post.language ? `<div${inLanguage(post)}>${html}</div>` : html;
    // A post keeps the name it came out with, or feed readers would show it as new after it is renamed.
    const [first] = post.formerly;
    const guid = first ? `<guid isPermaLink="false">${escape(`${site.url}/posts/${first}.html`)}</guid>` : `<guid>${escape(url)}</guid>`;
    return `<item><title>${escape(post.title)}</title><link>${escape(url)}</link>${guid}<pubDate>${new Date(post.date).toUTCString()}</pubDate>${post.topics.map((topic) => `<category>${escape(topic)}</category>`).join("")}<description>${escape(post.description)}</description><content:encoded>${escape(text)}</content:encoded></item>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>
${WRITTEN} -->
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${escape(site.name)}</title><link>${escape(site.url)}/</link><description>${escape(site.description)}</description><atom:link href="${escape(site.url)}/feed.xml" rel="self" type="application/rss+xml"/>
${posts.slice(0, 20).map(item).join("\n")}
</channel></rss>
`;
}

/** Every page of the site, for search engines. */
function sitemap(site, posts) {
  const newest = posts.map((post) => post.updated || post.date).sort().at(-1);
  const entry = (path, date) => `<url><loc>${escape(`${site.url}/${path}`)}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
${WRITTEN} -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[entry("", newest), entry("posts/index.html", newest), ...posts.map((post) => entry(`posts/${post.slug}.html`, post.updated))].join("\n")}
</urlset>
`;
}

/** The ways into the older posts, under the newest ones on the home page: every design in use, and the topics with the most posts. */
function browse(posts) {
  const count = (test) => posts.filter(test).length;
  const designs = designNames.map((name) => ({ name, posts: count((post) => post.design === name) })).filter(({ posts }) => posts);
  const topics = [...topicsOf(posts)].map(([key, name]) => ({ key, name, posts: count((post) => post.topics.includes(name)) }));
  // The most used ones are picked, and then listed by name like everywhere else.
  const most = new Set(topics.toSorted((a, b) => b.posts - a.posts).slice(0, TOPICS_ON_HOME));
  const shown = topics.filter((topic) => most.has(topic));
  return `<a class="more" href="posts/index.html">See all ${countPosts(posts.length)}</a>
${searchForm("Search all posts")}
<nav class="browse" aria-labelledby="browse_designs">
<h2 id="browse_designs">Browse by design</h2>
<ul class="browse-designs">
${designs.map(({ name, posts }) => `<li><a data-design="${name}" href="posts/index.html?design=${name}">${drawing(name, name)}<span class="row-title">${designTitle(name)}</span><span>${countPosts(posts)}</span></a></li>`).join("\n")}
</ul>
${shown.length ? `<h2>${shown.length < topics.length ? "Most used topics" : "Browse by topic"}</h2>
<ul class="browse-topics">
${shown.map(({ key, name, posts }) => `<li><a href="posts/index.html?topic=${escape(encodeURIComponent(key))}">${escape(name)}</a> <span>${countPosts(posts)}</span></li>`).join("\n")}
</ul>\n` : ""}</nav>`;
}

/** Puts the newest posts and the generated head tags between their markers in the hand-written home page. */
export function fillHome(html, posts, site) {
  const fill = (text, name, content) => {
    const markers = new RegExp(`(<!-- ${name}:start[^>]*-->)[\\s\\S]*?(<!-- ${name}:end -->)`);
    if (!markers.test(text)) throw new Error(`index.html: the ${name}:start and ${name}:end comments are missing`);
    return text.replace(markers, (_, start, end) => `${start}\n${content}${end}`);
  };
  const list = posts.length
    ? bands(posts.slice(0, POSTS_ON_HOME).map((post, i) => ({ post, base: "posts/", label: i ? "" : `Newest post, ${time(post, longDate)}` }))) +
      (posts.length > POSTS_ON_HOME ? `\n${browse(posts)}` : "")
    : '<p class="empty">No posts yet.</p>';
  const link = site.url
    ? `<link rel="canonical" href="${escape(site.url)}/">\n<link rel="alternate" type="application/rss+xml" title="${escape(site.name)}" href="feed.xml">\n`
    : "";
  // The page is dressed like its newest post.
  const [newest] = posts;
  const head = link + offline(site) + (newest ? barColour(newest) + sharedPicture(site, newest) : "") + SPECULATION;
  const body = /<body class="home"[^>]*>/;
  if (!body.test(html)) throw new Error('index.html: <body class="home"> is missing');
  const dressed = html.replace(body, () => `<body class="home"${newest ? ` ${look(newest)}` : ""}>`);
  return fill(fill(fill(dressed, "head", head), "nav", feedLink(site)), "posts", `${list}\n`);
}

/** Every generated file, as a map of path to text. */
export function render({ site, home, posts }) {
  const url = (site.url ?? "").replace(/\/+$/, "");
  if (url && !/^https?:\/\//.test(url)) throw new Error('site.json: "url" must start with https://');
  const settings = { ...site, url };
  const sorted = posts.toSorted(byNewest);
  const words = new Map(sorted.map((post) => [post, wordsOf(post)]));
  const around = aroundOf(sorted);
  const related = relatedTo(sorted, words, around);
  const mentions = mentionsOf(sorted);
  const files = new Map([
    ["index.html", fillHome(home, sorted, settings)],
    ["posts/index.html", archivePage(settings, sorted, topicsOf(sorted))],
    ["posts/words.js", wordIndex(sorted, words)],
  ]);
  for (const post of sorted) {
    const links = { ...around.get(post), related: related.get(post), mentions: mentions.get(post) };
    files.set(`posts/${post.slug}.html`, postPage(settings, post, links));
  }
  for (const post of sorted) {
    for (const name of post.formerly) {
      const path = `posts/${name}.html`;
      if (files.has(path)) throw new Error(`content/${post.slug}.md: "formerly" names ${name}, but that address is in use`);
      files.set(path, movedPage(settings, post));
    }
  }
  if (url) {
    files.set("feed.xml", feed(settings, sorted));
    files.set("sitemap.xml", sitemap(settings, sorted));
    files.set("404.html", missingPage(settings));
    files.set("manifest.webmanifest", manifest(settings, sorted));
    // No post can have this name, because of the underscore.
    files.set("posts/not_saved.html", notSavedPage(settings));
  }
  return files;
}

/** Turns a picture the right way up, leaves out where and when it was taken, and keeps its colours. */
const shrink = async (path, width) => new Bun.Image(await Bun.file(path).bytes()).resize(width).webp({ quality: PICTURE_QUALITY }).bytes();

/** Reads every post, and gives them back with the names of all files in the content folder. */
export async function readPosts() {
  const names = await readdir(join(root, "content"), { recursive: true });
  const named = (extension) => names.filter((name) => name.endsWith(extension) && !/[/\\]/.test(name)).map((name) => name.slice(0, -extension.length));
  const slugs = named(".md");
  const stylesheets = new Set(named(".css"));
  const lost = [...stylesheets].find((name) => !slugs.includes(name));
  if (lost !== undefined) throw new Error(`content/${lost}.css: there is no post called ${lost}.md`);

  const posts = await Promise.all(
    slugs.map(async (slug) => ({
      ...parsePost(slug, await Bun.file(join(root, "content", `${slug}.md`)).text()),
      stylesheet: stylesheets.has(slug),
    })),
  );
  return { posts, names };
}

/**
 * Reads the posts and settings and renders every page, without writing anything.
 * The copies of pictures are functions that make them, because that takes a moment
 * and most of them are there already.
 * @param warn gets a list of what may be mistakes
 * @param takeCovers makes missing pictures of covers and gives back their paths. Without it only those that are there are used.
 */
export async function pages({ drafts = false, warn = () => {}, takeCovers = () => new Set() } = {}) {
  const { posts: all, names } = await readPosts();
  const posts = all.filter((post) => drafts || !post.draft);
  const found = doubts(posts, names, Temporal.Now.plainDateISO().toString());
  const copies = new Map();
  const placed = new Set();
  const look = async (path) => {
    // Vector pictures and anything else Bun can't read are left as they are.
    try {
      const bytes = await Bun.file(join(root, path)).bytes();
      const about = await new Bun.Image(bytes).metadata();
      if (tellsPlace(bytes)) placed.add(path);
      const smaller = copiesOf(path, bytes, about);
      for (const { path: copy, width } of smaller) copies.set(copy, () => shrink(join(root, path), width));
      return { ...about, copies: smaller };
    } catch {
      return null;
    }
  };
  const films = new Map();
  for (const post of posts) {
    post.html = await preparePictures(post, look);
    for (const path of playedIn(post)) {
      const file = Bun.file(join(root, path));
      if (films.has(path) || !(await file.exists())) continue;
      const [captions, srt] = ["vtt", "srt"].map((extension) => Bun.file(join(root, path.replace(/\w+$/, extension))));
      const about = { ...(await aboutFilm(file)), bytes: file.size, srt: await srt.exists() };
      if (playerFor(path) === "video" && (await captions.exists())) about.captions = (await captions.text()).split("\n")[0];
      films.set(path, about);
      if (about.place) placed.add(path);
      found.push(...filmDoubts(path, about));
    }
    post.html = prepareFilms(post, films);
  }
  for (const path of [...placed].sort()) found.push(`${path}: says where it was taken, and anyone can download it. Take the location out with a photo app if it should stay private`);
  warn(found);

  const site = await Bun.file(join(root, "site.json")).json();
  const covers = new Map();
  if (site.url) {
    const missing = [];
    for (const post of posts) {
      if (firstPicture(post)) continue;
      const picture = coverPicture(site, post, post.stylesheet ? await Bun.file(join(root, "content", `${post.slug}.css`)).text() : "");
      covers.set(picture.path, post);
      if (!(await Bun.file(join(root, picture.path)).exists())) missing.push(picture);
    }
    const taken = missing.length ? await takeCovers(missing, root) : new Set();
    for (const { path } of missing) if (!taken.has(path)) covers.delete(path);
    for (const [path, post] of covers) post.cover = path;
  }

  const files = render({
    site,
    home: await Bun.file(join(root, "index.html")).text(),
    posts,
  });
  for (const [path, make] of copies) files.set(path, make);
  for (const path of covers.keys()) files.set(path, Bun.file(join(root, path)));
  // A page left over from an earlier build doesn't count: this build removes it.
  const exists = (path) => files.has(path) || (!/^posts\/[^/]*\.html$/.test(path) && Bun.file(join(root, path)).exists());
  const broken = await brokenLinks(posts, exists, (path) => files.get(path));
  if (broken.length) throw new Error(broken.join("\n"));
  return files;
}

export async function build({ check = false } = {}) {
  let warnings = [];
  const files = await pages({ warn: (list) => (warnings = list), ...(check ? {} : { takeCovers }) });

  await mkdir(join(root, "posts"), { recursive: true });
  const existing = (await readdir(join(root, "posts"))).filter((name) => name.endsWith(".html")).map((name) => `posts/${name}`);
  const pictures = await readdir(join(root, "posts/pictures")).catch(() => []);
  existing.push(...pictures.filter((name) => /-[0-9a-f]{10}-\d+\.webp$/.test(name)).map((name) => `posts/pictures/${name}`));
  const covers = await readdir(join(root, "posts/covers")).catch(() => []);
  existing.push(...covers.filter((name) => /-[0-9a-f]{10}\.png$/.test(name)).map((name) => `posts/covers/${name}`));
  for (const path of ONLINE_ONLY) {
    const file = Bun.file(join(root, path));
    // One made by hand stays.
    if ((await file.exists()) && (await file.text()).includes(BY_BUILD)) existing.push(path);
  }

  const removed = existing.filter((path) => !files.has(path));
  const changed = [];
  for (const [path, content] of files) {
    const file = Bun.file(join(root, path));
    // Computers don't all make exactly the same copy of a picture, so for those the name decides.
    if (!(await file.exists()) || (typeof content === "string" && (await file.text()) !== content)) changed.push(path);
  }
  if (!check) {
    // One at a time: a large photo takes a lot of memory while it is open.
    for (const path of changed) {
      const content = files.get(path);
      await Bun.write(join(root, path), typeof content === "string" ? content : await content());
    }
    await Promise.all(removed.map((path) => rm(join(root, path))));
  }
  return { changed, removed, warnings, count: files.size };
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  try {
    const { changed, removed, warnings, count } = await build({ check });
    if (warnings.length) console.warn(`Worth a look:\n  ${warnings.join("\n  ")}`);
    const stale = [...changed, ...removed];
    if (check && stale.length) {
      console.error(`Out of date, run "bun run build":\n  ${stale.join("\n  ")}`);
      process.exit(1);
    }
    console.log(check ? `${count} files up to date` : `${count} files, ${changed.length} written, ${removed.length} removed`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
