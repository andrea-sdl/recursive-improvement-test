// Takes the pictures other sites show next to a link to a post: its cover, 1200
// by 630 pixels, with only the title on it. The build calls this for posts that
// have no picture of their own, once the site has an address.
//
// It needs Chrome, Chromium or Edge, like tests/browser.test.js, and takes the
// same BUN_CHROME_PATH and CHROME_ARGS. Without one the posts are shared
// without a picture, and nothing else changes.

import { join } from "node:path";

const WIDTH = 1200;
const HEIGHT = 630;
const PATIENCE = 20_000;

/** What makes a post's page into its picture. People see it small, so there are few words and they are large. */
export const COVER_STYLE = `<style>
html { overflow: hidden; scrollbar-gutter: auto; }
.site-header, .skip, .cover :is(p, time) { display: none; }
.post .cover { --gutter: 4rem; --height: 16rem; height: ${HEIGHT}px; min-height: 0; }
.post .cover .title { font-size: calc(6.5rem * var(--size, 1) * var(--fit, 1)); hyphens: manual; overflow-wrap: normal; }
.post .cover .band-text { justify-content: end; padding-block: 4rem; }
.post[data-design="rose"] .cover .band-text { max-width: 58rem; margin: 4rem; padding: 3rem; }
.post[data-design="cocoa"] .cover .band-text { margin-block: 4rem; padding-block: 3rem; }
</style>
`;

// Makes the title smaller until all of it fits, with its longest word in one piece.
const FIT = `(() => {
  const cover = document.querySelector(".cover");
  const title = cover.querySelector(".title");
  for (let fit = 1; fit > 0.2; fit -= 0.04) {
    title.style.setProperty("--fit", fit);
    // Words at the bottom of a cover grow out of it at the top, which no scroll size tells.
    const room = title.getBoundingClientRect().top >= 48 && cover.scrollHeight <= cover.clientHeight;
    if (room && title.scrollWidth <= title.clientWidth) return;
  }
})()`;

const within = (promise) => {
  let timer;
  const late = new Promise((_, fail) => {
    timer = setTimeout(() => fail(new Error("the browser doesn't answer")), PATIENCE);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};

/**
 * Writes the pictures that are missing and gives back the paths of those that worked out.
 * @param covers a list of { slug, path, html }
 * @param root the folder of the site, for the stylesheets
 */
export async function takeCovers(covers, root) {
  const pages = new Map(covers.map(({ slug, html }) => [`/posts/${slug}.html`, html]));
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pages.has(pathname)) return new Response(pages.get(pathname), { headers: { "Content-Type": "text/html; charset=utf-8" } });
      const file = Bun.file(join(root, pathname));
      return pathname.endsWith(".css") && (await file.exists()) ? new Response(file) : new Response("", { status: 404 });
    },
  });
  const taken = new Set();
  let view;
  try {
    view = new Bun.WebView({ width: WIDTH, height: HEIGHT, backend: { type: "chrome", argv: process.env.CHROME_ARGS?.split(" ") ?? [] } });
    for (const { slug, path } of covers) {
      await within(view.navigate(new URL(`/posts/${slug}.html`, server.url).href));
      await within(view.evaluate(FIT));
      const picture = await within(view.screenshot());
      await Bun.write(join(root, path), picture);
      taken.add(path);
    }
  } catch (error) {
    console.warn(`${covers.length - taken.size} of ${covers.length} pictures of covers were not made: ${error.message}`);
  } finally {
    view?.close();
    server.stop(true);
  }
  return taken;
}
