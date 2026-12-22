import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { byNewest, fillHome, parsePost, render, titleHtml } from "../tools/build.js";
import { designFor, designNames, drawing } from "../tools/designs.js";

const post = (slug, { date = "2026-01-02", meta = "", body = "Hello." } = {}) =>
  parsePost(slug, `---\ntitle: ${slug}\ndate: ${date}\n${meta}\n---\n\n${body}\n`);
const home = "<!-- feed:start --><!-- feed:end --><!-- posts:start --><!-- posts:end -->";
const site = { name: "My Blog", description: "Ideas", url: "" };

describe("reading a post", () => {
  test("reads the front matter and the Markdown", () => {
    const result = parsePost("a-post", "---\r\ntitle: 'One: two'\r\ndate: 2026-01-02\r\ndesign: moss\r\n---\r\n\r\n## Part *one*\r\n");
    expect(result).toMatchObject({ title: "One: two", date: "2026-01-02", design: "moss", draft: false });
    expect(result.html).toContain('<h2 id="part-one">Part <em>one</em></h2>');
  });

  test("keeps dashes inside the text out of the front matter", () => {
    expect(post("a", { body: "One\n\n---\n\nTwo" }).html).toContain("<hr");
  });

  test.each([
    ["no front matter", "a", "Hello", "front matter"],
    ["no title", "a", "---\ndate: 2026-01-02\n---\n", "title"],
    ["a date that doesn't exist", "a", "---\ntitle: A\ndate: 2026-02-30\n---\n", "real date"],
    ["an unknown design", "a", "---\ntitle: A\ndate: 2026-01-02\ndesign: plaid\n---\n", "unknown design"],
    ["a file name with spaces", "My post", "---\ntitle: A\ndate: 2026-01-02\n---\n", "lowercase"],
    ["the reserved name", "index", "---\ntitle: A\ndate: 2026-01-02\n---\n", "taken"],
  ])("explains %s", (_, slug, source, message) => {
    expect(() => parsePost(slug, source)).toThrow(message);
  });
});

describe("writing pages", () => {
  test("titles are escaped, and short hyphenated words stay whole", () => {
    expect(titleHtml("<b> & to-do")).toBe('&lt;b&gt; &amp; <span class="whole">to-do</span>');
  });

  test("sorts newest first and links each post to its neighbours", () => {
    const posts = [post("old", { date: "2025-01-01" }), post("new", { date: "2026-06-01" }), post("mid")];
    expect(posts.toSorted(byNewest).map((p) => p.slug)).toEqual(["new", "mid", "old"]);
    const page = render({ site, home, posts }).get("posts/mid.html");
    expect(page).toMatch(/href="old\.html"[\s\S]*Older post[\s\S]*href="new\.html"[\s\S]*Newer post/);
  });

  test("the home page shows six posts and can be filled again and again", () => {
    const posts = Array.from({ length: 9 }, (_, i) => post(`p${i}`));
    const once = fillHome(home, posts, site);
    expect(once.match(/class="band"/g)).toHaveLength(6);
    expect(fillHome(once, posts, site)).toBe(once);
    expect(fillHome(once, [], site)).toContain("No posts yet.");
  });

  test("dollar signs in a post survive", () => {
    expect(fillHome(home, [post("a", { meta: "description: costs $1 & $&" })], site)).toContain("costs $1 &amp; $&amp;");
  });

  test("the feed and canonical links appear once the site has an address", () => {
    const posts = [post("a")];
    expect(render({ site, home, posts }).has("feed.xml")).toBe(false);
    const files = render({ site: { ...site, url: "https://example.com/blog/" }, home, posts });
    expect(files.get("feed.xml")).toContain("<link>https://example.com/blog/posts/a.html</link>");
    expect(files.get("posts/a.html")).toContain('rel="canonical" href="https://example.com/blog/posts/a.html"');
    expect(files.get("index.html")).toContain('href="feed.xml"');
  });
});

describe("designs", () => {
  test("a drawing depends only on the design and the file name", () => {
    for (const name of designNames) {
      expect(drawing(name, "a")).toBe(drawing(name, "a"));
      expect(drawing(name, "a")).not.toBe(drawing(name, "b"));
      expect(drawing(name, "a")).not.toContain("NaN");
    }
    expect(designNames).toContain(designFor("anything"));
  });

  test("text is readable on every design (WCAG AA)", async () => {
    const css = await Bun.file(join(import.meta.dir, "../styles.css")).text();
    const light = (hex) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const name of designNames) {
      const block = css.match(new RegExp(`\\[data-design="${name}"\\] \\{([^}]*)\\}`))?.[1] ?? "";
      const [ground, ink] = ["ground", "ink"].map((key) => light(block.match(new RegExp(`--${key}: (#[0-9a-f]{6})`))[1]));
      const contrast = (Math.max(ground, ink) + 0.05) / (Math.min(ground, ink) + 0.05);
      expect(contrast, name).toBeGreaterThanOrEqual(4.5);
    }
  });
});
