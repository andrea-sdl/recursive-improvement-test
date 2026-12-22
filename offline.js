// Lets the blog open without a connection: the home page with the to-do list, the
// list of all posts, and every post that was opened before.
//
// This is a service worker. The browser keeps it running next to the pages, and
// every request of the blog goes through it. The pages start it once the site
// has an address ("offline" in tools/build.js). It has to stay in this folder,
// because a service worker only looks after the folder it is in.
//
// What is online always comes first, so nobody gets an old page while there is a
// connection. The copies are only used when there is none, or a very slow one.

// Other sites can be on the same host, each in its own folder. saved.js uses this name too.
const CACHE = `blog ${registration.scope}`;
// Opened in the place of a page that has no copy.
const NOT_SAVED = "posts/not_saved.html";
// Kept from the first visit on.
const ALWAYS = [
  "index.html",
  "posts/index.html",
  NOT_SAVED,
  "styles.css",
  "todo.css",
  "todo.js",
  "shared.js",
  "archive.js",
  "read.js",
  "resume.js",
  "notes.js",
  "copy.js",
  "enlarge.js",
  "saved.js",
  "icon.svg",
];
// How many other files are kept, such as posts and their pictures. The oldest go first.
const MOST = 300;
// How long to wait for an answer when there is a copy, in milliseconds.
const PATIENCE = 4000;

const full = (path) => new URL(path, registration.scope).href;
const always = new Set(ALWAYS.map(full));

/**
 * The address a copy is kept under. A search is part of the address of All posts,
 * but it is one page. Some hosts leave out "index.html" or ".html".
 */
const place = (address) =>
  address
    .replace(/[?#].*$/, "")
    .replace(/\/$/, "/index.html")
    .replace(/(\/[^/.]+)$/, "$1.html");

async function save(address, response) {
  const cache = await caches.open(CACHE);
  // Browsers refuse to show a page that was reached through another address, unless it is wrapped anew.
  const copy = response.redirected ? new Response(await response.blob(), { headers: response.headers }) : response;
  await cache.put(place(address), copy);
  const others = (await cache.keys()).filter(({ url }) => !always.has(url));
  await Promise.all(others.slice(0, -MOST).map((old) => cache.delete(old)));
}

/** Keeps an answer for later, or forgets the copy of something that isn't on the blog any more. */
async function note(address, response) {
  if (response.status === 200) await save(address, response.clone());
  else if (response.status === 404 || response.status === 410) await (await caches.open(CACHE)).delete(place(address));
}

const saved = async (address) => (await caches.open(CACHE)).match(place(address), { ignoreVary: true });

const keep = async (address) => note(address, await fetch(address, { cache: "no-cache" }));

async function answer(event) {
  const { request } = event;
  const online = fetch(request);
  // Also when the answer comes too late for this time.
  event.waitUntil(online.then((response) => note(request.url, response)).catch(() => {}));
  const copy = await saved(request.url);
  try {
    if (!copy) return await online;
    const late = new Promise((_, fail) => setTimeout(fail, PATIENCE));
    return await Promise.race([online, late]);
  } catch (error) {
    const instead = copy ?? (request.mode === "navigate" ? await saved(full(NOT_SAVED)) : undefined);
    if (instead) return instead;
    throw error;
  }
}

addEventListener("install", (event) => {
  skipWaiting();
  event.waitUntil(
    (async () => {
      // The page that is open now was there before this, so it has to be fetched again.
      const open = await clients.matchAll({ includeUncontrolled: true, type: "window" });
      const wanted = new Set([...always, ...open.map(({ url }) => place(url)).filter((url) => url.startsWith(registration.scope))]);
      // One that doesn't work out is no reason to go without the others.
      await Promise.allSettled([...wanted].map(keep));
    })(),
  );
});

addEventListener("activate", (event) => event.waitUntil(clients.claim()));

addEventListener("fetch", (event) => {
  const { method, url, headers } = event.request;
  // Films ask for one part at a time, which is left to the browser.
  if (method !== "GET" || !url.startsWith(registration.scope) || headers.has("range")) return;
  event.respondWith(answer(event));
});
