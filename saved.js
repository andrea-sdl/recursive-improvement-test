// On the page that is shown when there is no connection: lists the posts this
// browser has a copy of, the last one opened first. offline.js keeps the copies.
{
  const blog = new URL(".", document.currentScript.src).href;

  async function listSaved() {
    const cache = await caches.open(`blog ${blog}`);
    const posts = (await cache.keys()).filter(({ url }) => /\/posts\/[a-z0-9-]+\.html$/.test(url));
    const items = await Promise.all(
      posts.reverse().map(async (request) => {
        const page = new DOMParser().parseFromString(await (await cache.match(request)).text(), "text/html");
        // The old address of a renamed post has no cover.
        const title = page.querySelector("article .title");
        if (!title) return [];
        const link = document.createElement("a");
        link.href = request.url;
        link.textContent = title.textContent;
        link.lang = title.lang || "en";
        link.dir = "auto";
        const item = document.createElement("li");
        item.append(link);
        return [item];
      }),
    );
    const section = document.getElementById("saved_posts");
    section.querySelector("ul").replaceChildren(...items.flat());
    section.hidden = !items.flat().length;
  }

  // Without the copies there is nothing to list, and the page says enough.
  listSaved().catch(() => {});
  // The address is still the one that was asked for.
  addEventListener("online", () => location.reload());
}
