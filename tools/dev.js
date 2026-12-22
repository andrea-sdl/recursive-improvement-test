// Local server with live reload:  bun run dev
//
// Pages are kept in memory and nothing is written, so drafts can be shown here
// without ending up in a commit. "bun run build" writes the pages.

import { watch } from "node:fs";
import { join, normalize } from "node:path";
import { pages } from "./build.js";

const root = join(import.meta.dir, "..");
const open = new Set();
const encoder = new TextEncoder();
const reloader = `<script>new EventSource("/__reload").onmessage = () => location.reload()</script>`;

let files = new Map();

async function rebuild() {
  try {
    files = await pages({ drafts: true });
  } catch (error) {
    console.error(error.message);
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
    const page = files.get(path.slice(1));
    const file = Bun.file(join(root, path));
    if (page === undefined || !path.endsWith(".html")) {
      if (page !== undefined) return new Response(page, { headers: { "Content-Type": file.type } });
      return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
    }
    return new Response(page.replace("</head>", () => `${reloader}</head>`), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  },
});

let timer;
watch(root, { recursive: true }, (_, name) => {
  if (!name || /^(\.|posts\/|node_modules\/|feed\.xml)/.test(name)) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    await rebuild();
    for (const controller of open) controller.enqueue(encoder.encode("data: reload\n\n"));
  }, 80);
});

console.log(`Blog running at ${server.url}`);
