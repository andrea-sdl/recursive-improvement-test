// Local server with live reload:  bun run dev
//
// Pages are kept in memory and nothing is written, so drafts can be shown here
// without ending up in a commit. "bun run build" writes the pages.
// When a post has a mistake in it, the browser shows what is wrong.
// Posts get a button for trying other designs and colours (look.js).

import { watch } from "node:fs";
import { join, normalize } from "node:path";
import { escape, pages, parsePost } from "./build.js";

const root = join(import.meta.dir, "..");
const open = new Set();
const encoder = new TextEncoder();
// Reloads on a change, and also once the server is back after a restart.
const reloader = `<script>{
  const changes = new EventSource("/__reload");
  changes.onmessage = () => location.reload();
  changes.onerror = () => { changes.onopen = () => location.reload(); };
}</script>`;

let files = new Map();
let problem = "";
let warned = "";

const problemPage = () => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Something to fix</title>
<link rel="stylesheet" href="/styles.css">
</head>
<body>
<main class="prose">
<h1>Something to fix</h1>
${problem.split("\n").map((line) => `<p>${escape(line)}</p>`).join("\n")}
<p>This page goes back to the blog when you save the correction.</p>
</main>
</body>
</html>`;

/** The panel for trying other looks, on the pages of posts. */
async function looks(path) {
  const slug = path.match(/^\/posts\/([a-z0-9-]+)\.html$/)?.[1];
  const source = Bun.file(join(root, "content", `${slug}.md`));
  if (!slug || problem || !(await source.exists())) return "";
  const { draft } = parsePost(slug, await source.text());
  return `<script src="/shared.js" defer></script>\n<script src="/tools/look.js" data-draft="${draft}" defer></script>\n`;
}

/** Says what may be a mistake, once and not again at every save. */
function warn(list) {
  const text = list.map((line) => `\n  ${line}`).join("");
  if (text && text !== warned) console.warn(`Worth a look:${text}`);
  warned = text;
}

async function rebuild() {
  try {
    files = await pages({ drafts: true, warn });
    problem = "";
  } catch (error) {
    problem = error.message;
    console.error(problem);
  }
}

await rebuild();

const server = Bun.serve({
  hostname: "localhost",
  port: Number(process.env.PORT ?? 3000),
  idleTimeout: 0,
  routes: {
    "/__reload": () => {
      let self;
      const stream = new ReadableStream({
        start(controller) {
          self = controller;
          open.add(self);
          self.enqueue(encoder.encode(": connected\n\n"));
        },
        cancel() {
          open.delete(self);
        },
      });
      return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" } });
    },
  },
  async fetch(request) {
    let path;
    try {
      path = normalize(decodeURIComponent(new URL(request.url).pathname));
    } catch {
      return new Response("Bad request", { status: 400 });
    }
    if (path.endsWith("/")) path += "index.html";
    // Only the site itself: nothing from dot folders such as .git.
    if (path.split("/").some((part) => part.startsWith("."))) return new Response("Not found", { status: 404 });
    const page = problem && path.endsWith(".html") ? problemPage() : files.get(path.slice(1));
    const file = Bun.file(join(root, path));
    // A smaller copy of a picture, made when a page asks for it.
    if (typeof page === "function") return new Response(await page(), { headers: { "Content-Type": file.type } });
    if (page === undefined || !path.endsWith(".html")) {
      if (page !== undefined) return new Response(page, { headers: { "Content-Type": file.type } });
      return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
    }
    const extra = reloader + (await looks(path).catch(() => ""));
    return new Response(page.replace("</head>", () => `${extra}</head>`), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  },
});

let timer;
watch(root, { recursive: true }, (_, name) => {
  if (!name || /^(\.|posts\/|node_modules\/|feed\.xml|sitemap\.xml|404\.html|manifest\.webmanifest)/.test(name)) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    await rebuild();
    for (const controller of open) controller.enqueue(encoder.encode("data: reload\n\n"));
  }, 80);
});

console.log(`Blog running at ${server.url}`);
