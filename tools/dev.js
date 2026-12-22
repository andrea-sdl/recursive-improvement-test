// Local server with live reload:  bun run dev
//
// Drafts are shown here. Stopping the server rebuilds without them, so they
// don't end up in a commit; "bun run check" catches it if that is skipped.

import { watch } from "node:fs";
import { join, normalize } from "node:path";
import { build } from "./build.js";

const root = join(import.meta.dir, "..");
const open = new Set();
const encoder = new TextEncoder();
const reloader = `<script>new EventSource("/__reload").onmessage = () => location.reload()</script>`;

async function rebuild() {
  try {
    await build({ drafts: true });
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
    const file = Bun.file(join(root, path));
    if (!(await file.exists())) return new Response("Not found", { status: 404 });
    if (!path.endsWith(".html")) return new Response(file);
    const html = (await file.text()).replace("</head>", () => `${reloader}</head>`);
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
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

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await build().catch((error) => console.error(error.message));
    process.exit(0);
  });
}

console.log(`Blog running at ${server.url}`);
