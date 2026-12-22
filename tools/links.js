// Tries the links from posts to other sites:  bun run links
//
// Pages elsewhere disappear or move over the years, and nobody says so. This
// lists the ones that did, with the posts to change. It changes nothing itself,
// and isn't part of the build, which works without a connection.
//
// It visits one page at a time on each site, and several sites at once.

import { readPosts } from "./build.js";

const SITES_AT_ONCE = 12;
const PATIENCE = 15_000;
const MOST_STEPS = 10;

/** The addresses on other sites that posts link to or show, as a map of address to the posts, oldest first. */
export function linksOut(posts) {
  const links = new Map();
  for (const post of posts.toSorted((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug))) {
    for (const [, link] of post.html.matchAll(/<[a-z][^>]*?\s(?:href|src)="((?:https?:)?\/\/[^"]*)"/gi)) {
      const address = link.replaceAll("&amp;", "&");
      // The part of the page isn't sent to the site, so it makes no difference here.
      const url = URL.parse(address.startsWith("//") ? `https:${address}` : address);
      if (!url) continue;
      url.hash = "";
      if (!links.has(url.href)) links.set(url.href, new Set());
      links.get(url.href).add(post);
    }
  }
  return new Map([...links].map(([url, posts]) => [url, [...posts]]));
}

/**
 * Follows an address to where it ends.
 * @returns { state, why } with state "fine", "gone", "moved" or "unclear". "moved" has the new address in "to".
 */
export async function tryLink(start, patience = PATIENCE) {
  let url = start;
  let forGood = true;
  try {
    for (let step = 0; step < MOST_STEPS; step++) {
      const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(patience), headers: { Accept: "text/html,*/*" } });
      // Only the answer matters, not the page.
      await response.body?.cancel();
      const { status } = response;
      const next = status >= 300 && status < 400 ? response.headers.get("location") : null;
      if (next !== null) {
        // A site can also send people on for now, for example to their language.
        if (status !== 301 && status !== 308) forGood = false;
        const to = new URL(next, url);
        to.hash = "";
        url = to.href;
        continue;
      }
      if (status === 404 || status === 410) return { state: "gone", why: `the site says it doesn't exist (${status})` };
      if (status >= 400) return { state: "unclear", why: `the site answers with ${status}, which it may only do to programs` };
      return forGood && url !== start ? { state: "moved", to: url } : { state: "fine" };
    }
    return { state: "unclear", why: "the site keeps sending it on" };
  } catch (error) {
    return { state: "unclear", why: error.name === "TimeoutError" ? "no answer in time" : "no connection to the site" };
  }
}

/** Tries every address and gives back a list of { url, posts, state, why, to }, in the order of the map. */
export async function tryLinks(links, patience) {
  const sites = [...Map.groupBy(links.keys(), (url) => new URL(url).host).values()];
  const results = new Map();
  const worker = async () => {
    for (let site = sites.shift(); site; site = sites.shift()) {
      for (const url of site) results.set(url, await tryLink(url, patience));
    }
  };
  await Promise.all(Array.from({ length: SITES_AT_ONCE }, worker));
  return [...links].map(([url, posts]) => ({ url, posts, ...results.get(url) }));
}

/** The results as text to read, without the links that are fine. */
export function report(results) {
  const names = ({ posts }) => posts.map(({ slug }) => `content/${slug}.md`).join(", ");
  // The archive leads to the copy closest to a day, so this is the page as the post meant it.
  const copy = ({ url, posts }) => `https://web.archive.org/web/${posts[0].date.replaceAll("-", "")}/${url}`;
  const part = (title, state, line) => {
    const some = results.filter((result) => result.state === state);
    return some.length ? [`${title}\n${some.map((result) => `\n  ${result.url}\n    in ${names(result)}\n    ${line(result)}`).join("\n")}\n`] : [];
  };
  return [
    ...part("Gone:", "gone", (result) => `${result.why}. There may be an old copy at ${copy(result)}`),
    ...part("Moved for good:", "moved", (result) => `now at ${result.to}`),
    ...part("Couldn't tell, try these yourself:", "unclear", (result) => result.why),
  ].join("\n");
}

if (import.meta.main) {
  try {
    const { posts } = await readPosts();
    const links = linksOut(posts);
    if (!links.size) console.log("No post links to another site.");
    else {
      console.log(`Trying ${links.size === 1 ? "1 link" : `${links.size} links`} to other sites…\n`);
      const results = await tryLinks(links);
      const count = (state) => results.filter((result) => result.state === state).length;
      const text = report(results);
      if (text) console.log(text);
      console.log(`${count("fine")} fine, ${count("moved")} moved, ${count("gone")} gone, ${count("unclear")} unclear`);
      if (count("gone")) process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
