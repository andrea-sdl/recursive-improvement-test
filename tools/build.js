// Turns content/*.md into pages.
//
//   bun run build     write everything
//   bun run check     fail if the written pages are out of date
//
// Reads   content/*.md, index.html, site.json
// Writes  posts/*.html, feed.xml, and the marked list inside index.html

import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { designFor, designNames, drawing } from "./designs.js";

const POSTS_ON_HOME = 6;
const root = join(import.meta.dir, "..");

export const escape = (text) => Bun.escapeHTML(String(text));

/** A title as HTML, keeping short hyphenated words such as "to-do" on one line. */
export const titleHtml = (title) =>
  escape(title).replace(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu, (word) => (word.length > 14 ? word : `<span class="whole">${word}</span>`));

/** Splits a Markdown file into its front matter and body, and checks both. */
export function parsePost(slug, source) {
  const fail = (why) => {
    throw new Error(`content/${slug}.md: ${why}`);
  };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail("use only lowercase letters, numbers and dashes in the file name");
  if (slug === "index") fail('"index" is taken by the list of all posts, pick another file name');

  const match = source.replaceAll("\r\n", "\n").match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/);
  if (!match) fail("must start with front matter between two --- lines");

  let meta;
  try {
    meta = Bun.YAML.parse(match[1]) ?? {};
  } catch (error) {
    fail(`front matter is not valid YAML (${error.message})`);
  }

  const { title, description = "", date, draft = false } = meta;
  const design = meta.design ?? designFor(slug);
  if (!title) fail("needs a title");
  const day = String(date ?? "");
  const parsed = new Date(`${day}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(+parsed) || parsed.toISOString().slice(0, 10) !== day) {
    fail("needs a real date written as YYYY-MM-DD");
  }
  if (!designNames.includes(design)) fail(`unknown design "${design}", pick one of ${designNames.join(", ")}`);

  return {
    slug,
    title: String(title),
    description: String(description),
    date: day,
    design,
    draft: draft === true,
    html: Bun.markdown.html(match[2], { headings: { ids: true }, autolinks: true })
      // Wide tables scroll inside their own box instead of widening the page.
      .replaceAll("<table>", '<div class="scroll" tabindex="0" role="region" aria-label="Table"><table>')
      .replaceAll("</table>", "</table></div>"),
  };
}

/** Newest first; same-day posts by file name, so the order never wobbles. */
export const byNewest = (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug);

const longDate = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const time = (post, format) => `<time datetime="${post.date}">${format.format(new Date(post.date))}</time>`;

/** A post as a full-width band in its own design. */
function band(post, base, label = "") {
  return `<a class="band" data-design="${post.design}" href="${base}${post.slug}.html" style="view-transition-name: post-${post.slug}">
  <span class="band-text">
    ${label ? `<span class="band-label">${label}</span>` : time(post, longDate)}
    <strong class="title">${titleHtml(post.title)}</strong>
    ${post.description ? `<span class="band-description">${escape(post.description)}</span>` : ""}
  </span>
  ${drawing(post.design, post.slug)}
</a>`;
}

function page({ site, title, description, path, body, head = "", bodyAttributes = "" }) {
  const canonical = site.url ? `${site.url}/${path}` : "";
  return `<!DOCTYPE html>
<!-- Written by tools/build.js. Edit content/ or tools/build.js instead. -->
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · ${escape(site.name)}</title>
<meta name="description" content="${escape(description)}">
<meta name="color-scheme" content="light dark">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
${canonical ? `<link rel="canonical" href="${escape(canonical)}">\n<meta property="og:url" content="${escape(canonical)}">\n<link rel="alternate" type="application/rss+xml" title="${escape(site.name)}" href="../feed.xml">\n` : ""}<link rel="icon" href="../icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../styles.css">
${head}</head>
<body${bodyAttributes}>
<a class="skip" href="#content">Skip to content</a>
<header class="site-header">
  <a class="site-name" href="../index.html">${escape(site.name)}</a>
  <nav aria-label="Main">
    <a href="index.html"${path === "posts/index.html" ? ' aria-current="page"' : ""}>All posts</a>
    <a href="../index.html#todo">To do</a>
  </nav>
</header>
${body}
</body>
</html>
`;
}

function postPage(site, post, newer, older) {
  const around = [older && band(older, "", "Older post"), newer && band(newer, "", "Newer post")].filter(Boolean);
  return page({
    site,
    title: post.title,
    description: post.description || post.title,
    path: `posts/${post.slug}.html`,
    bodyAttributes: ` class="post" data-design="${post.design}"`,
    body: `<main id="content">
<article>
<header class="cover" style="view-transition-name: post-${post.slug}">
  <div class="band-text">
    ${time(post, longDate)}
    <h1 class="title">${titleHtml(post.title)}</h1>
    ${post.description ? `<p class="band-description">${escape(post.description)}</p>` : ""}
  </div>
  ${drawing(post.design, post.slug)}
</header>
<div class="prose">
${post.html}</div>
</article>
</main>
${around.length ? `<nav class="bands around" aria-label="More posts">\n${around.join("\n")}\n</nav>` : ""}`,
  });
}

function archivePage(site, posts) {
  const years = Map.groupBy(posts, (post) => post.date.slice(0, 4));
  const used = designNames.filter((name) => posts.some((post) => post.design === name));
  const row = (post) =>
    `<li data-design="${post.design}"><a href="${post.slug}.html"><span class="swatch"></span><span class="row-title">${escape(post.title)}</span>${time(post, shortDate)}</a></li>`;

  return page({
    site,
    title: "All posts",
    description: `Every post on ${site.name}, newest first.`,
    path: "posts/index.html",
    head: `<script src="../archive.js" defer></script>\n`,
    body: `<main id="content" class="archive">
<h1>All posts</h1>
<form class="filters" role="search" hidden>
  <label class="field"><span>Search titles</span><input type="search" name="q" autocomplete="off"></label>
  <fieldset>
    <legend>Design</legend>
    <label class="chip"><input type="radio" name="design" value="" checked><span>All</span></label>
    ${used.map((name) => `<label class="chip" data-design="${name}"><input type="radio" name="design" value="${name}"><span>${name[0].toUpperCase()}${name.slice(1)}</span></label>`).join("\n    ")}
  </fieldset>
</form>
<p class="found" role="status">${posts.length === 1 ? "1 post" : `${posts.length} posts`}</p>
${[...years].map(([year, list]) => `<section class="year">\n<h2>${year}</h2>\n<ul>\n${list.map(row).join("\n")}\n</ul>\n</section>`).join("\n")}
</main>`,
  });
}

function feed(site, posts) {
  const item = (post) => {
    const url = escape(`${site.url}/posts/${post.slug}.html`);
    return `<item><title>${escape(post.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(post.date).toUTCString()}</pubDate><description>${escape(post.description)}</description></item>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${escape(site.name)}</title><link>${escape(site.url)}/</link><description>${escape(site.description)}</description>
${posts.slice(0, 20).map(item).join("\n")}
</channel></rss>
`;
}

/** Puts the newest posts and the feed link between their markers in the hand-written home page. */
export function fillHome(html, posts, site) {
  const fill = (text, name, content) => {
    const markers = new RegExp(`(<!-- ${name}:start[^>]*-->)[\\s\\S]*?(<!-- ${name}:end -->)`);
    if (!markers.test(text)) throw new Error(`index.html: the ${name}:start and ${name}:end comments are missing`);
    return text.replace(markers, (_, start, end) => `${start}\n${content}${end}`);
  };
  const list = posts.length
    ? posts.slice(0, POSTS_ON_HOME).map((post) => band(post, "posts/")).join("\n")
    : '<p class="empty">No posts yet.</p>';
  const link = site.url
    ? `<link rel="canonical" href="${escape(site.url)}/">\n<link rel="alternate" type="application/rss+xml" title="${escape(site.name)}" href="feed.xml">\n`
    : "";
  return fill(fill(html, "feed", link), "posts", `${list}\n`);
}

/** Every generated file, as a map of path to text. */
export function render({ site, home, posts }) {
  const url = (site.url ?? "").replace(/\/+$/, "");
  if (url && !/^https?:\/\//.test(url)) throw new Error('site.json: "url" must start with https://');
  const settings = { ...site, url };
  const sorted = posts.toSorted(byNewest);
  const files = new Map([
    ["index.html", fillHome(home, sorted, settings)],
    ["posts/index.html", archivePage(settings, sorted)],
  ]);
  sorted.forEach((post, i) => files.set(`posts/${post.slug}.html`, postPage(settings, post, sorted[i - 1], sorted[i + 1])));
  if (url) files.set("feed.xml", feed(settings, sorted));
  return files;
}

export async function build({ drafts = false, check = false } = {}) {
  const names = (await readdir(join(root, "content"))).filter((name) => name.endsWith(".md"));
  const posts = await Promise.all(
    names.map(async (name) => parsePost(name.slice(0, -3), await Bun.file(join(root, "content", name)).text())),
  );
  const files = render({
    site: await Bun.file(join(root, "site.json")).json(),
    home: await Bun.file(join(root, "index.html")).text(),
    posts: posts.filter((post) => drafts || !post.draft),
  });

  await mkdir(join(root, "posts"), { recursive: true });
  const existing = (await readdir(join(root, "posts"))).filter((name) => name.endsWith(".html")).map((name) => `posts/${name}`);
  if (await Bun.file(join(root, "feed.xml")).exists()) existing.push("feed.xml");

  const removed = existing.filter((path) => !files.has(path));
  const changed = [];
  for (const [path, text] of files) {
    const file = Bun.file(join(root, path));
    if (!(await file.exists()) || (await file.text()) !== text) changed.push(path);
  }
  if (!check) {
    await Promise.all(changed.map((path) => Bun.write(join(root, path), files.get(path))));
    await Promise.all(removed.map((path) => rm(join(root, path))));
  }
  return { changed, removed, count: files.size };
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  try {
    const { changed, removed, count } = await build({ check });
    const stale = [...changed, ...removed];
    if (check && stale.length) {
      console.error(`Out of date, run "bun run build":\n  ${stale.join("\n  ")}`);
      process.exit(1);
    }
    console.log(check ? `${count} pages up to date` : `${count} pages, ${changed.length} written, ${removed.length} removed`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
