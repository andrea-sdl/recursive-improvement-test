import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { aroundOf, brokenLinks, byNewest, coloursOf, contrast, copiesOf, coverPicture, doubts, fillHome, mentionsOf, parsePost, prepareFilms, preparePictures, relatedTo, render, tellsPlace, titleHtml, topicsOf } from "../tools/build.js";
import { setCode } from "../tools/code.js";
import { aboutFilm, filmDoubts } from "../tools/film.js";
import { linksOut, report, tryLinks } from "../tools/links.js";
import { slugOf, starter } from "../tools/new.js";
import { setText, setType } from "../tools/type.js";

const { designFor, designNames, drawing, paletteFor, palettes, wordsIn } = globalThis.blog;

const post = (slug, { date = "2026-01-02", meta = "", body = "Hello." } = {}) =>
  parsePost(slug, `---\ntitle: ${slug}\ndate: ${date}\n${meta}\n---\n\n${body}\n`);
const home = "<body class=\"home\"><!-- head:start --><!-- head:end --><!-- nav:start --><!-- nav:end --><!-- posts:start --><!-- posts:end -->";
const site = { name: "My Blog", description: "Ideas", url: "" };

describe("reading a post", () => {
  test("reads the front matter and the Markdown", () => {
    const result = parsePost("a-post", "---\r\ntitle: 'One: two'\r\ndate: 2026-01-02\r\ndesign: moss\r\n---\r\n\r\n## Part *one*\r\n");
    expect(result).toMatchObject({ title: "One: two", date: "2026-01-02", design: "moss", draft: false });
    expect(result.html).toContain('<h2 id="part-one">Part <em>one</em></h2>');
  });

  test("marks a first paragraph that can take a large first letter", () => {
    const long = "Many words follow. ".repeat(12);
    const marked = (body) => post("a", { body }).html.includes('class="opening"');
    expect(marked(long)).toBe(true);
    expect(marked(`[A link](https://example.com) first. ${long}`)).toBe(true);
    expect(marked(`Élan. ${long}\n\n${long}`)).toBe(true);
    // Too short, or something else than a letter comes first.
    for (const body of ["Short.", `Short.\n\n${long}`, `“Quoted.” ${long}`, `\`code\` ${long}`, `![](https://example.com/a.jpg) ${long}`, `## Heading\n\n${long}`]) {
      expect(marked(body), body.slice(0, 20)).toBe(false);
    }
  });

  test("keeps dashes inside the text out of the front matter", () => {
    expect(post("a", { body: "One\n\n---\n\nTwo" }).html).toContain("<hr");
  });

  test.each([
    ["no front matter", "a", "Hello", "front matter"],
    ["no title", "a", "---\ndate: 2026-01-02\n---\n", "title"],
    ["a date that doesn't exist", "a", "---\ntitle: A\ndate: 2026-02-30\n---\n", "real date"],
    ["an update on a date that doesn't exist", "a", "---\ntitle: A\ndate: 2026-01-02\nupdated: soon\n---\n", '"updated" must be'],
    ["an update before the post", "a", "---\ntitle: A\ndate: 2026-01-02\nupdated: 2026-01-01\n---\n", "before the date"],
    ["an unknown design", "a", "---\ntitle: A\ndate: 2026-01-02\ndesign: plaid\n---\n", "unknown design"],
    ["an unknown palette", "a", "---\ntitle: A\ndate: 2026-01-02\npalette: 9\n---\n", "unknown palette"],
    ["a file name with spaces", "My post", "---\ntitle: A\ndate: 2026-01-02\n---\n", "lowercase"],
    ["the reserved name", "index", "---\ntitle: A\ndate: 2026-01-02\n---\n", "taken"],
    ["a draft that isn't true or false", "a", "---\ntitle: A\ndate: 2026-01-02\ndraft: yes\n---\n", "true or false"],
    ["a misspelt setting", "a", "---\ntitle: A\ndate: 2026-01-02\nDraft: true\n---\n", 'unknown setting "Draft"'],
    ["front matter that isn't settings", "a", "---\nhello\n---\n", "must be lines"],
    ["topics that aren't a list", "a", "---\ntitle: A\ndate: 2026-01-02\ntopics: Food\n---\n", "must be a list"],
    ["a series that is a list", "a", "---\ntitle: A\ndate: 2026-01-02\nseries: [Sailing]\n---\n", '"series" must be the name'],
    ["an earlier name that isn't a file name", "a", "---\ntitle: A\ndate: 2026-01-02\nformerly: [Old name.md]\n---\n", '"formerly" must be'],
    ["colours without quotes", "a", "---\ntitle: A\ndate: 2026-01-02\ncolours: #fff\n---\n", "three colours in quotes"],
    ["colours that can't be read", "a", '---\ntitle: A\ndate: 2026-01-02\ncolours: ["#ffffff", "#888888", "#ff0000"]\n---\n', "contrast 3.5"],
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
    expect(once).toContain("See all 9 posts");
    expect(once).toContain('action="posts/index.html"');
    expect(fillHome(home, posts.slice(0, 6), site)).not.toContain("See all");
    expect(fillHome(home, posts.slice(0, 6), site)).not.toContain("browse");
  });

  test("the home page is dressed like the newest post", () => {
    const [plain, own] = [post("a", { meta: "design: ice\npalette: 3" }), post("b", { meta: 'design: moss\ncolours: ["#111111", "#f5f5f0", "#ff4b2b"]' })];
    const once = fillHome(home, [plain, own], site);
    expect(once).toContain('<body class="home" data-design="ice" data-palette="3">');
    expect(once).toContain('<meta name="theme-color" content="#14233f">');
    expect(once.match(/Newest post, <time/g)).toHaveLength(1);
    // The next post takes over, and without any the page is plain again.
    const next = fillHome(once, [own, plain], site);
    expect(next).toContain('<body class="home" data-design="moss" style="--ground:#111111;--ink:#f5f5f0;--mark:#ff4b2b">');
    expect(next).toContain('<meta name="theme-color" content="#111111">');
    expect(fillHome(next, [], site)).toContain('<body class="home">');
    expect(() => fillHome(home.replace("home", "house"), [plain], site)).toThrow('<body class="home"> is missing');
  });

  test("the home page leads to every design in use and the most used topics", () => {
    const posts = Array.from({ length: 16 }, (_, i) => post(`p${i}`, { meta: `design: ${i ? "moss" : "rose"}\ntopics: [T${i}, Common]` }));
    const page = fillHome(home, posts, site);
    expect([...page.matchAll(/href="posts\/index\.html\?design=(\w+)".*?<span>(\d+ posts?)</g)].map((m) => m.slice(1))).toEqual([["moss", "15 posts"], ["rose", "1 post"]]);
    expect(page.match(/\?topic=/g)).toHaveLength(12);
    expect(page).toContain('?topic=common">Common</a> <span>16 posts</span>');
    expect(page).toContain("Most used topics");
    expect(fillHome(home, posts.map((p) => ({ ...p, topics: [] })), site)).not.toContain("browse-topics");
  });

  test("bands of the same design are kept apart when they meet", () => {
    const posts = ["moss", "moss", "ice"].map((design, i) => post(`p${i}`, { meta: `design: ${design}\npalette: 1` }));
    const repeated = (list) => fillHome(home, list, site).match(/data-repeated data-design="\w+"/g);
    expect(repeated(posts)).toEqual(['data-repeated data-design="moss"']);
    // In other colours they can be told apart as they are.
    expect(repeated(posts.with(1, { ...posts[1], palette: 2 }))).toBe(null);
  });

  test("the word index lists the posts that use each word", () => {
    const posts = [
      post("old", { date: "2025-01-01", body: "Caffè & *waves*" }),
      post("mid", { body: "Nothing" }),
      post("new", { date: "2026-06-01", body: "Waves, `constructor`" }),
    ];
    const read = (list) => {
      const blog = {};
      new Function("blog", render({ site, home, posts: list }).get("posts/words.js"))(blog);
      return blog.words;
    };
    // Oldest first, each number as the step from the one before.
    expect(read(posts)).toEqual({ caffe: "0", constructor: "2", nothing: "1", waves: "0 2" });
    expect(read([])).toEqual({});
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

describe("topics and sections", () => {
  test("topics are sorted, and one spelt in two ways is reported", () => {
    const a = post("a", { meta: "topics: [Travel, C++, 2026]" });
    expect([...topicsOf([a, post("b", { meta: "topics: [Getting started, Travel]" })])]).toEqual([
      ["2026", "2026"],
      ["c++", "C++"],
      ["getting-started", "Getting started"],
      ["travel", "Travel"],
    ]);
    expect(() => topicsOf([a, post("b", { meta: "topics: [travel]" })])).toThrow('content/b.md: the topic "travel" is written "Travel" in content/a.md');
  });

  test("a post links to its topics, and All posts can filter by them", () => {
    const posts = [post("a", { meta: "topics: [C++ & <b>, Getting started]" }), post("b")];
    const files = render({ site: { ...site, url: "https://example.com" }, home, posts });
    expect(files.get("posts/a.html")).toContain('<a href="index.html?topic=c%2B%2B-%26-%3Cb%3E">All posts about C++ &amp; &lt;b&gt;</a>');
    expect(files.get("posts/index.html")).toContain('data-topics="c++-&amp;-&lt;b&gt; getting-started"');
    expect(files.get("posts/index.html")).toContain('<option value="getting-started">Getting started</option>');
    expect(files.get("feed.xml")).toContain("<category>Getting started</category>");
    expect(render({ site, home, posts: [post("b")] }).get("posts/index.html")).not.toContain("<select");
  });

  test("only posts with three sections or more list them", () => {
    const page = (body) => render({ site, home, posts: [post("a", { body })] }).get("posts/a.html");
    expect(page("## One\n\n## Two")).not.toContain('class="contents"');
    const long = page("## One\n\n## Two & `code`\n\n### Not this\n\n## [Three](a.md)");
    expect(long.match(/<li><a href="#.*/g)).toEqual([
      '<li><a href="#one">One</a></li>',
      expect.stringMatching(/>Two &amp; code<\/a>/),
      '<li><a href="#three">Three</a></li>',
    ]);
  });
});

describe("notes", () => {
  test("are numbered in the order they are mentioned and listed under the text", () => {
    const { html } = post("a", { body: "One[^b], two[^a], one again[^b].\n\n[^a]: About *two*.\n[^b]: About one,\non two lines.\n\n    And more.\n\nThe end." });
    expect(html.match(/<sup.*?<\/sup>/g).map((mark) => mark.replace(/ aria-label="[^"]*"/, ""))).toEqual([
      '<sup class="mark"><a href="#note_1" id="mark_1">1</a></sup>',
      '<sup class="mark"><a href="#note_2" id="mark_2">2</a></sup>',
      '<sup class="mark"><a href="#note_1">1</a></sup>',
    ]);
    expect(html).toMatch(/<p>The end\.<\/p>\n<section class="notes"/);
    expect(html).toMatch(/<li id="note_1"><p>About one,\non two lines\.<\/p>\n<p>And more\. <a class="back" href="#mark_1"/);
    expect(html).toMatch(/<li id="note_2"><p>About <em>two<\/em>\. <a class="back" href="#mark_2"/);
  });

  test("can mention other notes, and stay out of code and of the list of sections", () => {
    const code = "`[^x]`\n\n```\n[^x]: Not a note\n```";
    const page = render({ site, home, posts: [post("a", { body: `## One[^a]\n\n## Two\n\n## Three\n\n${code}\n\n[^a]: See[^b].\n[^b]: Yes.` })] }).get("posts/a.html");
    expect(page).toContain("<code>[^x]</code>");
    expect(page).toContain("<code>[^x]: Not a note");
    expect(page).toContain('<li id="note_2"><p>Yes.');
    expect(page).toMatch(/<li><a href="#[^"]*">One<\/a><\/li>/);
  });

  test.each([
    ["a mention without a note", "One[^a].", '"[^a]" has no note'],
    ["a note nothing points at", "One.\n\n[^a]: Text", "nothing in the text points at"],
    ["the same note twice", "One[^a].\n\n[^a]: Text\n[^a]: Text", "there twice"],
  ])("explains %s", (_, body, message) => {
    expect(() => post("a", { body })).toThrow(message);
  });
});

describe("pictures", () => {
  test("a title is shown as the caption, and pictures on following lines go side by side", () => {
    const { html } = post("a", { body: '![A](a.jpg "Fish & \\"chips\\"")\n\n![B](b.jpg)\n\n![C](c.jpg)\n![D](d.jpg "Dee")\n\nText ![E](e.jpg "Eee") text' });
    expect(html).toContain("<figcaption>Fish &amp; “chips”</figcaption></figure>");
    expect(html).toMatch(/<p><img [^>]*src="b\.jpg"[^>]*><\/p>/);
    expect(html).toMatch(/<div class="pictures">\n<figure><img [^>]*c\.jpg[^>]*><\/figure>\n<figure><img [^>]*d\.jpg[^>]*><figcaption>Dee<\/figcaption><\/figure>\n<\/div>/);
    expect(html).toContain('title="Eee"');
  });
});

describe("similar posts", () => {
  const filler = Array.from({ length: 30 }, (_, i) => post(`filler-${i}`, { date: `2025-01-${String(i + 1).padStart(2, "0")}`, body: "Something else entirely." }));
  const names = (posts, slug) => {
    const sorted = posts.toSorted(byNewest);
    return relatedTo(sorted).get(sorted.find((other) => other.slug === slug)).map((other) => other.slug);
  };

  test("share a topic or unusual words, best first", () => {
    const posts = [
      post("bread", { date: "2026-01-01", meta: "topics: [Food]", body: "Sourdough, rye and a patient oven." }),
      ...filler,
      post("rye", { date: "2024-01-01", meta: "topics: [Food]", body: "Rye sourdough from a cold oven." }),
      post("oven", { date: "2023-01-01", body: "An oven for sourdough and rye." }),
      post("soup", { date: "2022-01-01", meta: "topics: [Food]", body: "Leeks." }),
      post("sea", { date: "2021-01-01", body: "Salt, wind and one oven." }),
    ];
    expect(names(posts, "bread")).toEqual(["rye", "oven", "soup"]);
    expect(names(posts, "sea")).toEqual([]);
  });

  test("leave out the older and newer post, which are linked already", () => {
    const posts = ["01", "02", "03", "04"].map((day) => post(`p${day}`, { date: `2026-01-${day}`, meta: "topics: [Food]" }));
    expect(names(posts, "p02")).toEqual(["p04"]);
    const files = render({ site, home, posts });
    expect(files.get("posts/p02.html").match(/view-transition-name:\s?post-p\d+/g).length).toBe(new Set(files.get("posts/p02.html").match(/post-p\d+/g)).size);
    expect(render({ site, home, posts: posts.slice(0, 2) }).get("posts/p01.html")).not.toContain("More like this");
  });
});

describe("a series", () => {
  const part = (slug, date, more = "") => post(slug, { date, meta: `series: Sailing\n${more}` });
  const around = (posts, slug) => {
    const sorted = posts.toSorted(byNewest);
    const { parts, before, after } = aroundOf(sorted).get(sorted.find((other) => other.slug === slug));
    return { parts: parts.map((other) => other.slug), before: before && `${before.label}: ${before.post.slug}`, after: after && `${after.label}: ${after.post.slug}` };
  };

  test("goes from part to part, and by date at its ends", () => {
    const posts = [post("old", { date: "2026-01-01" }), part("one", "2026-01-02"), post("between", { date: "2026-01-03" }), part("two", "2026-01-04"), post("new", { date: "2026-01-05" })];
    const parts = ["one", "two"];
    expect(around(posts, "one")).toEqual({ parts, before: "Older post: old", after: "Next part: two" });
    expect(around(posts, "two")).toEqual({ parts, before: "Previous part: one", after: "Newer post: new" });
    // Other posts go by date, whatever is in a series.
    expect(around(posts, "between")).toEqual({ parts: [], before: "Older post: one", after: "Newer post: two" });
  });

  test("puts parts of the same day in the order of their numbers", () => {
    const posts = [post("old", { date: "2026-01-01" }), ...["p-10", "p-2", "p-1"].map((slug) => part(slug, "2026-01-02")), post("new", { date: "2026-01-03" })];
    const parts = ["p-1", "p-2", "p-10"];
    expect(around(posts, "p-1")).toEqual({ parts, before: "Older post: old", after: "Next part: p-2" });
    expect(around(posts, "p-10")).toEqual({ parts, before: "Previous part: p-2", after: "Newer post: new" });
  });

  test("is listed above the text, can be searched for, and isn't repeated under More like this", () => {
    const posts = [part("one", "2026-01-01", "topics: [Boats]"), part("two", "2026-01-02", "topics: [Boats]"), part("tre", "2026-01-03", "topics: [Boats]\nlanguage: it")];
    const files = render({ site, home, posts });
    expect(files.get("posts/one.html")).toContain("<summary><span>Sailing</span>, part 1 of 3</summary>");
    expect(files.get("posts/one.html")).toMatch(/<li aria-current="true">one<\/li>\n<li><a href="two\.html">two<\/a><\/li>\n<li><a href="tre\.html" lang="it">tre/);
    expect(files.get("posts/tre.html")).toContain('<details class="series" lang="en">\n<summary><span lang="it">Sailing</span>, part 3 of 3');
    expect(files.get("posts/one.html")).not.toContain("More like this");
    expect(files.get("posts/words.js")).toContain('"sailing"');
    // The first one has nothing to fold out yet, and other posts say nothing.
    const alone = render({ site, home, posts: [posts[0], post("other")] });
    expect(alone.get("posts/one.html")).toContain('<p class="series"><span>Sailing</span>, part 1</p>');
    expect(alone.get("posts/other.html")).not.toContain('class="series"');
  });

  test("has to be spelt the same way everywhere", () => {
    expect(() => render({ site, home, posts: [part("a", "2026-01-02"), post("b", { meta: "series: sailing" })] })).toThrow('the series "sailing" is written "Sailing" in content/a.md');
  });
});

describe("posts that link to a post", () => {
  test("are found once each, also through an earlier name", () => {
    const to = post("to", { meta: "formerly: [before]", body: "[Me](to.md) and [there](https://example.com/posts/to.html)" });
    const from = post("from", { body: "[One](to.md#a) [two](./to.md) [three](%)" });
    const renamed = post("renamed", { body: "[One](before.md)" });
    const names = [...mentionsOf([to, from, renamed])].map(([, others]) => others.map(({ slug }) => slug));
    expect(names).toEqual([["from", "renamed"], [], []]);
  });

  test("leave out the parts of the same series, which are listed already", () => {
    const [a, b] = [post("a", { meta: "series: S" }), post("b", { meta: "series: S", body: "[a](a.md)" })];
    expect(mentionsOf([a, b]).get(a)).toEqual([]);
  });

  test("are listed under the text, with those beyond five folded away", () => {
    const page = (count) => render({ site, home, posts: [post("to"), ...Array.from({ length: count }, (_, i) => post(`from${i}`, { date: `2026-02-0${i + 1}`, body: "[to](to.md)" }))] }).get("posts/to.html");
    expect(page(0)).not.toContain("Mentioned in");
    expect(page(5)).toContain('<li><a href="from4.html">from4</a></li>\n<li><a href="from3.html">');
    expect(page(5)).not.toContain("more</summary>");
    expect(page(7)).toMatch(/<summary>2 more<\/summary>\n<ul>\n<li><a href="from1\.html">/);
  });
});

describe("a renamed post", () => {
  test("leaves a page at its old address that leads to the new one", () => {
    const files = render({ site: { ...site, url: "https://example.com" }, home, posts: [post("new", { meta: "formerly: [old, 2026]" })] });
    for (const path of ["posts/old.html", "posts/2026.html"]) {
      expect(files.get(path)).toContain('<meta http-equiv="refresh" content="0; url=new.html">');
      expect(files.get(path)).toContain('rel="canonical" href="https://example.com/posts/new.html"');
      expect(files.get(path)).toContain('location.replace("new.html" + location.hash)');
    }
    expect(files.get("sitemap.xml")).not.toContain("old.html");
  });

  test("can't take the address of another post", () => {
    expect(() => render({ site, home, posts: [post("a", { meta: "formerly: [b]" }), post("b")] })).toThrow("content/a.md");
    expect(() => render({ site, home, posts: ["a", "b"].map((slug) => post(slug, { meta: "formerly: [c]" })) })).toThrow("in use");
  });
});

describe("a post's own look", () => {
  const colours = 'colours: ["#111111", "#f5f5f0", "#ff4b2b"]';
  const own = "--ground:#111111;--ink:#f5f5f0;--mark:#ff4b2b";

  test("its colours follow it to every page it appears on", () => {
    const files = render({ site, home, posts: [post("a", { meta: colours }), post("b")] });
    for (const path of ["index.html", "posts/index.html", "posts/a.html", "posts/b.html"]) {
      // Twice on the home page, which is dressed like its newest post.
      expect(files.get(path).split(own), path).toHaveLength(path === "index.html" ? 3 : 2);
    }
  });

  test("its palette follows it too, unless it has its own colours", () => {
    const files = render({ site, home, posts: [post("a", { meta: "design: ice\npalette: 3" }), post("b", { meta: "palette: 1" })] });
    for (const path of ["index.html", "posts/index.html", "posts/a.html", "posts/b.html"]) {
      const count = path === "index.html" ? 3 : 2;
      expect(files.get(path).split('data-design="ice" data-palette="3"'), path).toHaveLength(count);
      expect(files.get(path).split("data-palette"), path).toHaveLength(count);
    }
    expect(render({ site, home, posts: [post("a", { meta: `palette: 3\n${colours}` })] }).get("posts/a.html")).not.toContain("data-palette");
  });

  test("its stylesheet comes last and only on its page", () => {
    const files = render({ site, home, posts: [{ ...post("a"), stylesheet: true }, post("b")] });
    expect(files.get("posts/a.html")).toMatch(/styles\.css[\s\S]*content\/a\.css/);
    expect(files.get("posts/b.html")).not.toContain("../content/");
  });
});

describe("a site with an address", () => {
  const files = render({
    site: { ...site, url: "https://example.com/blog" },
    home,
    posts: [post("a", { body: "[b](b.md) ![pic](../images/pic.jpg)" }), post("b")],
  });

  test("links in the feed have the full address", () => {
    expect(files.get("feed.xml")).toContain("&lt;a href=&quot;https://example.com/blog/posts/b.html&quot;");
    expect(files.get("feed.xml")).toContain("src=&quot;https://example.com/blog/images/pic.jpg&quot;");
  });

  test("the sitemap lists every page", () => {
    expect(files.get("sitemap.xml").match(/<loc>.*?<\/loc>/g)).toEqual(
      ["", "posts/index.html", "posts/a.html", "posts/b.html"].map((path) => `<loc>https://example.com/blog/${path}</loc>`),
    );
  });

  test("a shared link shows the first picture, with its full address", () => {
    expect(files.get("posts/a.html")).toContain('<meta property="og:image" content="https://example.com/blog/images/pic.jpg">');
    expect(files.get("posts/b.html")).not.toContain("og:image");
    const page = (body) => render({ site: { ...site, url: "https://example.com" }, home, posts: [post("a", { body })] }).get("posts/a.html");
    expect(page("![x](https://pics.example/a.png?a=1&b=2)")).toContain('content="https://pics.example/a.png?a=1&amp;b=2"');
    expect(page("![x](../images/plan.svg)")).not.toContain("og:image");
  });

  test("a post without a picture is shared with the one of its cover", () => {
    const address = { ...site, url: "https://example.com" };
    const [a, b] = [post("a"), post("b", { body: "![x](../images/pic.jpg)" })];
    const picture = coverPicture(address, a);
    expect(picture.path).toMatch(/^posts\/covers\/a-[0-9a-f]{10}\.png$/);
    expect(picture.html).toContain('<h1 class="title">a</h1>');
    const shared = render({ site: address, home, posts: [{ ...a, cover: picture.path }, { ...b, cover: "posts/covers/b.png" }] });
    expect(shared.get("posts/a.html")).toContain(`<meta property="og:image" content="https://example.com/${picture.path}">`);
    expect(shared.get("index.html")).toContain(`<meta property="og:image" content="https://example.com/${picture.path}">`);
    // Its own picture comes first.
    expect(shared.get("posts/b.html")).toContain('content="https://example.com/images/pic.jpg"');

    // The name changes with what shows, and only then.
    const path = (other, own) => coverPicture(address, { ...a, ...other }, own).path;
    expect(path({ html: "Other text", date: "2026-05-05", description: "Other" })).toBe(picture.path);
    for (const other of [{ title: "A" }, { design: "ice" }, { palette: 5 - a.palette }, { colours: ["#111111", "#f5f5f0", "#ff4b2b"] }]) expect(path(other)).not.toBe(picture.path);
    expect(path({}, ".title { color: red }")).not.toBe(picture.path);
  });

  test("an update is shown on the post and passed on to search engines", () => {
    const posts = [post("a", { meta: "updated: 2026-03-04" }), post("b", { meta: "updated: 2026-01-02" }), post("c", { date: "2026-02-01" })];
    const updated = render({ site: { ...site, url: "https://example.com" }, home, posts });
    expect(updated.get("posts/a.html")).toContain(', updated <time datetime="2026-03-04">March 4, 2026</time></p>');
    expect(updated.get("posts/a.html")).toContain('<meta property="article:modified_time" content="2026-03-04">');
    // On the day the post came out it says nothing new.
    expect(updated.get("posts/b.html")).not.toContain("updated");
    expect(updated.get("sitemap.xml").match(/<lastmod>.*?<\/lastmod>/g)).toEqual(Array(3).fill("<lastmod>2026-03-04</lastmod>"));
  });

  test("the page for missing addresses works at any depth", () => {
    const links = [...files.get("404.html").matchAll(/(?:href|src)="([^"]*)"/g)].map(([, link]) => link);
    expect(links.filter((link) => link !== "#page_content" && !link.startsWith("/blog/"))).toEqual([]);
    expect(files.get("404.html")).toContain('role="search" action="/blog/posts/index.html"');
  });

  test("people can see a link to the feed once there is one", () => {
    const marked = '<a href="feed.xml">RSS</a>';
    expect(files.get("index.html")).toContain(marked);
    expect(files.get("posts/index.html")).toContain('<a href="../feed.xml">RSS</a>');
    expect(files.get("404.html")).toContain('<a href="/blog/feed.xml">RSS</a>');
    const offline = render({ site, home: files.get("index.html"), posts: [post("a")] });
    for (const name of ["index.html", "posts/index.html", "posts/a.html"]) expect(offline.get(name), name).not.toContain("feed.xml");
  });
});

describe("without a connection", () => {
  const url = "https://example.com/blog";
  const files = render({ site: { ...site, url }, home, posts: [post("a", { meta: "design: moss\npalette: 1" })] });
  const names = ["index.html", "posts/index.html", "posts/a.html", "posts/not_saved.html", "404.html"];

  test("every page starts what keeps the copies, only once the site has an address", () => {
    for (const name of names) expect(files.get(name), name).toMatch(/<link rel="manifest" href="[^"]*manifest\.webmanifest">[\s\S]*serviceWorker\?\.register\("[^"]*offline\.js"\)/);
    const plain = render({ site, home: files.get("index.html"), posts: [post("a")] });
    expect([...plain.keys()].filter((name) => /manifest|not_saved/.test(name))).toEqual([]);
    for (const [name, text] of plain) expect(text, name).not.toMatch(/serviceWorker|rel="manifest"/);
  });

  test("everything it keeps from the first visit on is there", async () => {
    const list = (await Bun.file(join(import.meta.dir, "../offline.js")).text()).match(/const ALWAYS = \[([\s\S]*?)\]/)[1];
    const kept = [...list.matchAll(/"([^"]+)"/g)].map(([, path]) => path);
    for (const path of kept) expect(files.has(path) || (await Bun.file(join(import.meta.dir, "..", path)).exists()), path).toBe(true);
    // And the other way round: every script and stylesheet the pages use is kept.
    for (const name of names) {
      const base = name === "404.html" || name === "posts/not_saved.html" ? "http://x/blog/" : `http://x/blog/${name}`;
      for (const [, link] of files.get(name).matchAll(/<(?:script|link rel="stylesheet")[^>]* (?:src|href)="([^"]*)"/g)) {
        expect(kept, name).toContain(new URL(link, base).pathname.replace("/blog/", ""));
      }
    }
  });

  test("the page for posts that were never opened works at any address, and isn't listed", () => {
    const links = [...files.get("posts/not_saved.html").matchAll(/(?:href|src)="([^"]*)"/g)].map(([, link]) => link);
    expect(links.filter((link) => link !== "#page_content" && !link.startsWith("/blog/"))).toEqual([]);
    expect(files.get("sitemap.xml")).not.toContain("not_saved");
  });

  test("the app has the name of the blog and the colour of the newest post", () => {
    const app = JSON.parse(files.get("manifest.webmanifest"));
    expect(app.name).toBe("My Blog");
    expect(app.background_color).toBe("#1d4b39");
    // It would count from the host, and two blogs on one host would be the same app.
    expect(app.id).toBeUndefined();
  });
});

describe("starting a post", () => {
  test("the file name comes from the title", () => {
    expect(slugOf("  Caffè, twice a day!  ")).toBe("caffe-twice-a-day");
    expect(slugOf("It's here")).toBe("its-here");
  });

  test("the post is a valid draft, whatever is in the title", () => {
    const title = 'A "quoted": title # with \\ signs';
    const { slug, text } = starter(title, "2026-01-02");
    expect(parsePost(slug, text)).toMatchObject({ title: "A “quoted”: title # with \\ signs", date: "2026-01-02", description: "", draft: true });
    expect(() => starter("日本", "2026-01-02")).toThrow("--name");
    expect(starter("日本", "2026-01-02", "japan")).toMatchObject({ slug: "japan", text: expect.stringContaining('title: "日本"') });
    expect(() => starter("日本", "2026-01-02", "Ja pan")).toThrow("lowercase");
  });
});

describe("links in posts", () => {
  test("a link to another post's Markdown file leads to its page", () => {
    const { html } = post("a", { body: "[b](b.md#part) [c](./c.md) [out](https://example.com/d.md)" });
    expect(html).toContain('href="b.html#part"');
    expect(html).toContain('href="./c.html"');
    expect(html).toContain('href="https://example.com/d.md"');
  });

  test("links and images that lead nowhere are reported", async () => {
    const body = "[b](b.md) [gone](gone.md) ![pic](../images/pic.jpg) [out](https://example.com) [top](#top) [home](../#todo) `<a href=\"code.html\">`";
    const there = ["posts/b.html", "index.html"];
    const broken = await brokenLinks([post("a", { body })], (path) => there.includes(path));
    expect(broken).toHaveLength(2);
    expect(broken[0]).toContain('content/a.md: "gone.html"');
    expect(broken[1]).toContain("images/pic.jpg");
  });
});

describe("parts and pictures", () => {
  test("a link to a part of a page that doesn't exist is reported", async () => {
    const pages = { "posts/b.html": '<h2 id="there">', "posts/a.html": '<h2 id="here">' };
    const body = "[1](b.md#there) [2](b.md#gone) [3](#here) [4](#nowhere) [5](%zz.html)";
    const broken = await brokenLinks([post("a", { body })], (path) => path in pages, (path) => pages[path]);
    expect(broken.map((message) => message.match(/"(.*?)"/)[1])).toEqual(["b.html#gone", "#nowhere", "%zz.html"]);
  });

  test("pictures get their size, except from other sites or when unknown", async () => {
    const body = "![a](../images/a.png) ![b](https://example.com/b.png) ![c](../images/c.svg)";
    const html = await preparePictures(post("a", { body }), (path) => (path === "images/a.png" ? { width: 30, height: 20 } : null));
    expect(html.match(/width="30" height="20"/g)).toHaveLength(1);
    expect(html).toMatch(/<img width="30" height="20"[^>]*a\.png/);
  });

  test("large pictures are shown through smaller copies", async () => {
    const photo = { width: 4000, height: 3000, format: "jpeg" };
    const bytes = new Uint8Array(200_000);
    const copies = copiesOf("images/My Boat (1).JPG", bytes, photo);
    expect(copies.map(({ width }) => width)).toEqual([640, 1280, 2560]);
    expect(copies[0].path).toMatch(/^posts\/pictures\/my-boat-1-[0-9a-f]{10}-640\.webp$/);
    // Another picture under the same name gets other copies.
    expect(copiesOf("images/My Boat (1).JPG", bytes.with(9, 1), photo)[0].path).not.toBe(copies[0].path);
    // Never larger than the picture itself, nor two that are almost the same.
    expect(copiesOf("images/a.png", bytes, { width: 2000, format: "png" }).map(({ width }) => width)).toEqual([640, 1280, 2000]);
    expect(copiesOf("images/a.png", bytes, { width: 1400, format: "png" }).map(({ width }) => width)).toEqual([640, 1280]);
    expect(copiesOf("images/a.png", bytes, { width: 900, format: "png" }).map(({ width }) => width)).toEqual([640, 900]);
    expect(copiesOf("images/a.png", bytes, { width: 500, format: "png" }).map(({ width }) => width)).toEqual([500]);

    const boat = post("a", { body: '![Boat](../images/boat.jpg "src=")' });
    boat.html = await preparePictures(boat, () => ({ ...photo, copies }));
    expect(boat.html).toContain(`srcset="${copies[0].path.slice(6)} 640w, ${copies[1].path.slice(6)} 1280w" sizes="auto,`);
    expect(boat.html).toContain(` src="${copies[1].path.slice(6)}"`);
    expect(boat.html).not.toContain("boat.jpg");
    // The largest one is only for looking at up close.
    expect(boat.html).toContain(`<figure><a class="enlarge" href="${copies[2].path.slice(6)}"><img `);
    const files = render({ site: { ...site, url: "https://example.com" }, home, posts: [boat] });
    expect(files.get("feed.xml")).not.toContain("srcset");
    expect(files.get("posts/a.html")).toContain(`og:image" content="https://example.com/${copies[1].path}"`);
  });

  test("wide pictures can be enlarged, unless they are links already", async () => {
    const enlarged = async (body, width) => (await preparePictures(post("a", { body }), () => ({ width, height: 600 }))).match(/<a [^>]*>/g) ?? [];
    expect(await enlarged("![A](../images/a.png)", 1000)).toEqual(['<a class="enlarge" href="../images/a.png">']);
    expect(await enlarged("![A](../images/a.png)", 500)).toEqual([]);
    expect(await enlarged("[![A](../images/a.png)](https://example.com) ![](../images/b.png)", 1000)).toEqual([
      '<a href="https://example.com">',
      '<a class="enlarge" href="../images/b.png" aria-label="Enlarge the picture" lang="en">',
    ]);
    const page = async (width) => {
      const one = post("a", { body: "![A](../images/a.png)" });
      one.html = await preparePictures(one, () => ({ width, height: 600 }));
      return render({ site, home, posts: [one] }).get("posts/a.html");
    };
    expect(await page(1000)).toContain('src="../enlarge.js"');
    expect(await page(500)).not.toContain("enlarge.js");
  });

  test("small, moving and other kinds of pictures are used as they are", () => {
    const about = { width: 4000, height: 3000, format: "png" };
    const large = (text) => Buffer.concat([Buffer.from(text), Buffer.alloc(200_000)]);
    expect(copiesOf("images/a.png", new Uint8Array(5000), about)).toEqual([]);
    expect(copiesOf("images/a.gif", large("GIF89a"), { ...about, format: "gif" })).toEqual([]);
    expect(copiesOf("images/a.png", large("\x89PNG IHDR acTL"), about)).toEqual([]);
    expect(copiesOf("images/a.webp", large("RIFF WEBPVP8X ANIM"), { ...about, format: "webp" })).toEqual([]);
  });

  test("a kind of picture most browsers can't show is reported", async () => {
    const broken = await brokenLinks([post("a", { body: "![x](../images/IMG_1.HEIC)" })], () => true);
    expect(broken).toEqual([expect.stringContaining("save it as a JPEG")]);
  });
});

describe("films and recordings", () => {
  /** A part of an MP4 file: its length, its name and what is in it. */
  const box = (name, ...parts) => {
    const inside = Buffer.concat(parts.map((part) => (typeof part === "string" ? Buffer.from(part, "latin1") : part)));
    const head = Buffer.alloc(8);
    head.writeUInt32BE(inside.length + 8);
    head.write(name, 4, "latin1");
    return Buffer.concat([head, inside]);
  };
  const track = (width, height, turned = false) => {
    const about = Buffer.alloc(84);
    about.writeInt32BE(turned ? 0 : 65536, 40);
    about.writeInt32BE(turned ? 65536 : 0, 44);
    about.writeUInt32BE(width * 65536, 76);
    about.writeUInt32BE(height * 65536, 80);
    return box("trak", box("tkhd", about));
  };
  const film = (...parts) => new Blob([box("ftyp", "isom"), box("mdat", "x".repeat(5000)), box("moov", ...parts)]);

  test("become players, with their caption, and can stand next to pictures", () => {
    const { html } = post("a", { body: '![A "boat"](../images/a.mp4 "In March")\n\n![Bells](../images/b.MP3)\n\n![](c.webm)\n![](d.jpg)\n\n`![](e.mp4)`' });
    expect(html).toContain('<figure><video controls preload="metadata" playsinline src="../images/a.mp4#t=0.001" aria-label="A &quot;boat&quot;"></video><figcaption>In March</figcaption></figure>');
    expect(html).toContain('<audio controls preload="metadata" src="../images/b.MP3" aria-label="Bells"></audio>');
    expect(html).toMatch(/<div class="pictures">\n<figure><video [^>]*><\/video><\/figure>\n<figure><img /);
    expect(html.match(/<(video|audio) /g)).toHaveLength(3);
  });

  test("get their size and their captions", () => {
    const films = new Map([["images/a.mp4", { width: 360, height: 640, captions: "WEBVTT" }], ["images/b.mp4", {}]]);
    const a = post("a", { meta: "language: it", body: "![A](../images/a.mp4) ![B](../images/b.mp4) ![C](https://example.com/images/a.mp4) ![D](%zz.mp4)" });
    const html = prepareFilms(a, films);
    expect(html).toContain('<video controls width="360" height="640" preload');
    expect(html).toContain('<track kind="captions" label="Captions" srclang="it" src="../images/a.vtt"></video>');
    expect(html.match(/<track|width=/g)).toHaveLength(2);
    // Doing it again changes nothing.
    expect(prepareFilms({ ...a, html }, films)).toBe(html);
  });

  test("have a link in the feed, for readers that leave players out, and aren't offered as a picture", () => {
    const files = render({ site: { ...site, url: "https://example.com" }, home, posts: [post("a", { body: "![A](../images/a.mp4)" })] });
    expect(files.get("feed.xml")).toContain(Bun.escapeHTML('</video> <a href="https://example.com/images/a.mp4">Open the film</a>'));
    expect(files.get("posts/a.html")).not.toContain("Open the film");
    expect(files.get("posts/a.html")).not.toContain("og:image");
  });

  test("one that isn't there is reported like a picture", async () => {
    expect(await brokenLinks([post("a", { body: "![A](../images/a.mp4)" })], () => false)).toEqual([expect.stringContaining("leads to images/a.mp4")]);
  });

  test("say how large they are, also when filmed upright", async () => {
    // The sound comes first here, and has no size.
    expect(await aboutFilm(film(track(0, 0), track(1920, 1080)))).toMatchObject({ width: 1920, height: 1080, place: false, hevc: false });
    expect(await aboutFilm(film(track(1920, 1080, true)))).toMatchObject({ width: 1080, height: 1920 });
    const webm = Uint8Array.fromHex("1a45dfa380" + "1853806701ffffffffffffff" + "1654ae6b8d" + "ae8b" + "d78101" + "e086" + "b08140" + "ba8124");
    expect(await aboutFilm(new Blob([webm]))).toMatchObject({ width: 64, height: 36 });
  });

  test("say where they were taken and whether every browser plays them", async () => {
    const place = async (...parts) => (await aboutFilm(film(track(640, 360), ...parts))).place;
    expect(await place(box("udta", box("\xa9xyz", "+41.8902+012.4922/")))).toBe(true);
    expect(await place(box("meta", "com.apple.quicktime.location.ISO6709"))).toBe(true);
    expect(await place(box("udta", box("loci", "\0".repeat(30))))).toBe(true);
    expect(await place(box("udta", "some loci of a curve"))).toBe(false);
    expect((await aboutFilm(film(box("stsd", box("hvc1", ""))))).hevc).toBe(true);
  });

  test("files that are cut off or something else do no harm", async () => {
    const whole = await film(track(640, 360)).bytes();
    for (const bytes of [new Uint8Array(), whole.slice(0, 5), whole.slice(0, -100), new Uint8Array(500), new TextEncoder().encode("ID3 not a film at all, but a song"), Uint8Array.fromHex("1a45dfa380" + "1853806701")]) {
      expect((await aboutFilm(new Blob([bytes]))).width).toBeUndefined();
    }
  });

  test("the build names what may go wrong with them", () => {
    const about = { hevc: false, bytes: 5000, srt: false };
    expect(filmDoubts("images/a.mp4", { ...about, captions: "WEBVTT", srt: true })).toEqual([]);
    expect(filmDoubts("images/a.mp4", { ...about, hevc: true })).toEqual([expect.stringContaining("H.264")]);
    expect(filmDoubts("images/a.MOV", about)).toEqual([expect.stringContaining("H.264")]);
    expect(filmDoubts("images/a.mp4", { ...about, bytes: 300 * 1024 * 1024 })).toEqual([expect.stringContaining("is 300 MB")]);
    expect(filmDoubts("images/a.mp4", { ...about, captions: "1" })).toEqual([expect.stringContaining("images/a.vtt: ")]);
    expect(filmDoubts("images/a.mp4", { ...about, srt: true })).toEqual([expect.stringContaining("a.vtt")]);
    const found = doubts([post("a", { body: "![](a.mp4)\n\n![](b.mp3)\n\n![A](c.mp4)" })], [], "2026-12-22");
    expect(found).toEqual([expect.stringContaining("the film a.mp4 has"), expect.stringContaining("the recording b.mp3 has")]);
  });
});

describe("designs", () => {
  test("adding a design later leaves most posts as they are", () => {
    const slugs = Array.from({ length: 800 }, (_, i) => `post-${i}`);
    const before = slugs.map(designFor);
    const last = designNames.pop();
    const without = slugs.map(designFor);
    designNames.push(last);
    expect(before.every((name, i) => name === last || name === without[i])).toBe(true);
    // Every design gets its share.
    for (const name of designNames) expect(before.filter((other) => other === name).length, name).toBeGreaterThan(60);
  });

  test("every palette gets its share of the posts, whatever the design", () => {
    const looks = Object.groupBy(Array.from({ length: 3200 }, (_, i) => `post-${i}`), (slug) => `${designFor(slug)} ${paletteFor(slug)}`);
    expect(Object.keys(looks)).toHaveLength(designNames.length * palettes.length);
    for (const [name, slugs] of Object.entries(looks)) expect(slugs.length, name).toBeGreaterThan(50);
  });

  test("every drawing has its accent, at every scale", () => {
    for (const name of designNames) {
      for (let i = 0; i < 200; i++) expect(drawing(name, `post-${i}`), `${name} ${i}`).toMatch(/(?<!d="" )(?:fill|stroke)="var\(--mark\)"/);
    }
  });

  test("a drawing depends only on the design and the file name", () => {
    for (const name of designNames) {
      expect(drawing(name, "a")).toBe(drawing(name, "a"));
      expect(drawing(name, "a")).not.toBe(drawing(name, "b"));
      expect(drawing(name, "a")).not.toContain("NaN");
    }
    expect(designNames).toContain(designFor("anything"));
  });

  test("every design has parts that styles.css moves", async () => {
    const styles = await Bun.file(join(import.meta.dir, "../styles.css")).text();
    for (const name of designNames) {
      const parts = new Set([...drawing(name, "a").matchAll(/ class="([a-z]+)"/g)].map(([, part]) => part));
      expect(parts.size, name).toBeGreaterThan(0);
      for (const part of parts) expect(styles, `${name} ${part}`).toContain(`.${part}`);
    }
  });

  test("the marked rope in rose is one line", () => {
    for (let i = 0; i < 50; i++) expect(drawing("rose", `post-${i}`)).toMatch(/<path d="M[^M]*" [^>]*class="rope"/);
  });

  test("words are split the same way for the index and the search", () => {
    expect(wordsIn("The to-do list's CAFFÈ, 2026")).toEqual(["the", "to", "do", "list", "s", "caffe", "2026"]);
    // Marks that make another letter stay: these are "ga" and not "ka", "ki" and not "ka".
    expect(wordsIn("Й أهلا وسَهلا 학교 कि")).toEqual(["и", "اهلا", "وسهلا", "학교", "कि"]);
  });

  test("text without spaces is split into pairs of letters, and a search in it too", () => {
    expect(wordsIn("古い地図が、T港")).toEqual(["古い", "い地", "地図", "図が", "が", "t", "港"]);
    const text = new Set(wordsIn("ตลาดน้ำ 古い地図を見ながら歩きました"));
    for (const search of ["地図", "歩きました", "古い", "น้ำ"]) expect(wordsIn(search).every((word) => [...text].some((other) => other.startsWith(word))), search).toBe(true);
    expect(wordsIn("新聞").every((word) => text.has(word))).toBe(false);
  });

  test("every design has its own shape for a break in the text", async () => {
    const css = await Bun.file(join(import.meta.dir, "../styles.css")).text();
    const shapes = designNames.map((name) => css.split(`\n[data-design="${name}"] {`)[1]?.split("\n}")[0].match(/--rule: (url\(.*\));/)?.[1]);
    expect(shapes).not.toContain(undefined);
    expect(new Set(shapes).size).toBe(designNames.length);
  });

  test("text is readable on every design (WCAG AA)", () => {
    for (const name of designNames) {
      for (const palette of palettes) {
        const [ground, ink, mark] = coloursOf({ design: name, palette });
        expect([ground, ink, mark], `${name} ${palette}`).not.toContain(undefined);
        expect(contrast(ground, ink), `${name} ${palette}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("inside a post", () => {
  const html = (body, meta = "") => parsePost("a", `---\ntitle: A\ndate: 2026-01-01\n${meta}\n---\n\n${body}\n`).html;

  test("quotes can be callouts, with a label of their own and quotes inside", () => {
    expect(html("> [!NOTE]\n> Text.")).toBe('<div class="callout" role="note">\n<p class="callout-label" lang="en">Note</p>\n<p>Text.</p>\n</div>\n');
    expect(html("> [!tip]\n>\n> Text.")).toContain('lang="en">Tip</p>\n<p>Text.</p>\n</div>');
    const nested = html("> [!WARNING] Mind *this*\n> Text.\n>\n> > Quote.\n>\n> After.\n\n> Plain.");
    expect(nested).toStartWith('<div class="callout strong" role="note">\n<p class="callout-label">Mind <em>this</em></p>\n<p>Text.</p>\n<blockquote>\n<p>Quote.</p>\n</blockquote>\n<p>After.</p>\n</div>\n');
    expect(nested).toEndWith("<blockquote>\n<p>Plain.</p>\n</blockquote>\n");
    expect(html("```\n> [!FOO]\n```")).toContain("[!FOO]");
    expect(() => html("> [!FOO]\n> Text.")).toThrow('unknown callout "[!FOO]", pick one of NOTE, TIP');
  });

  test("the label of a callout isn't a word to search for, unless the writer chose it", () => {
    const words = (body) => render({ site: { name: "B", description: "", url: "" }, home, posts: [parsePost("a", `---\ntitle: A\ndate: 2026-01-01\n---\n${body}\n`)] }).get("posts/words.js");
    expect(words("> [!CAUTION]\n> Text.")).not.toContain("caution");
    expect(words("> [!CAUTION] Slippery\n> Text.")).toContain("slippery");
  });

  test("a heading of the first level is refused, but not in code", () => {
    expect(() => html("# Hello")).toThrow('start the ones in the text with "##"');
    expect(html("```sh\n# Hello\n```")).toContain("<i># Hello</i>");
  });

  test("posts written from right to left are laid out that way, and the words of the page aren't", () => {
    const files = render({ site: { ...site, url: "https://example.com" }, home, posts: [
      post("salam", { meta: "language: ar\nseries: Trips", body: `${"كلمات كثيرة ".repeat(20)}\n\n\`\`\`js\na();\n\`\`\`` }),
      post("yol", { meta: "language: az-Arab" }),
      post("ciao", { meta: "language: it\nseries: Trips", body: "Vedi [questo](salam.md).\n\n```js\na();\n```" }),
    ] });
    const page = files.get("posts/salam.html");
    expect(page).toContain('<article dir="rtl">');
    expect(page).toContain('<h1 class="title" lang="ar" dir="rtl">');
    expect(page).toContain('<details class="series" lang="en" dir="ltr">');
    expect(page).toContain('<ul class="similar" lang="en" dir="ltr">');
    expect(page).toContain('<div class="code" dir="ltr">');
    // Its letters are joined, so none is set apart.
    expect(page).not.toContain('class="opening"');
    expect(files.get("posts/yol.html")).toContain('<article dir="rtl">');
    expect(files.get("index.html")).toContain('lang="ar" dir="rtl">salam');
    expect(files.get("feed.xml")).toContain(Bun.escapeHTML('<div lang="ar" dir="rtl">'));
    const other = files.get("posts/ciao.html");
    expect(other).toContain("<article>");
    expect(other).toContain('<div class="code"><pre');
    expect(other).toContain('<ul class="similar" lang="en">');
  });

  test("sections have an address in every alphabet", () => {
    const ids = (body) => [...post("a", { body }).html.matchAll(/<h\d id="([^"]*)"/g)].map(([, id]) => id);
    expect(ids("## 港の朝\n\n## 港の朝\n\n## Perché *no*?\n\n## القسم الأول\n\n## 😀\n\n## कि का")).toEqual(["港の朝", "港の朝-1", "perché-no", "القسم-الأول", "section", "कि-का"]);
    // As they were before, so that links to them go on working.
    expect(ids("## Don't stop\n\n## One & two\n\n## Don't stop")).toEqual(Bun.markdown.html("## Don't stop\n\n## One & two\n\n## Don't stop", { headings: { ids: true } }).match(/(?<=id=")[^"]*/g));
    // Never the same one twice.
    expect(new Set(ids("## Section\n\n## 😀\n\n## È\n\n## È 1\n\n## È")).size).toBe(5);
  });

  test("the language is marked wherever the words of the post are", () => {
    const post = (slug, meta) => parsePost(slug, `---\ntitle: ${slug}\ndescription: D\ndate: 2026-01-01\n${meta}\n---\n\nText.\n`);
    const files = render({ site: { name: "B", description: "", url: "" }, home, posts: [post("ciao", "language: IT"), post("hello", "language: en")] });
    expect(files.get("posts/ciao.html")).toContain('<h1 class="title" lang="it">');
    expect(files.get("posts/ciao.html")).toContain('<div class="prose" lang="it">');
    expect(files.get("posts/ciao.html")).toContain('<ul class="similar" lang="en">');
    expect(files.get("posts/index.html")).toContain('<span class="row-title" lang="it">ciao');
    expect(files.get("index.html")).toContain('<strong class="title" lang="it">ciao');
    expect(files.get("posts/hello.html")).toContain('<div class="prose">');
    expect(() => post("a", "language: Italian please")).toThrow('"language" must be a code such as it');
  });
});

describe("code", () => {
  test("has its comments in italics and its keywords in bold", () => {
    expect(setCode('const a = "// no"; // yes, for once', "js")).toBe("<b>const</b> a = &quot;// no&quot;; <i>// yes, for once</i>");
    expect(setCode("a.new = `for ${b} // no`;", "ts")).toBe("a.new = `for ${b} // no`;");
    expect(setCode("cd a && FOO=1 b # done\ncurl https://a.b/#c | sort", "sh")).toBe("<b>cd</b> a &amp;&amp; FOO=1 b <i># done</i>\n<b>curl</b> https://a.b/#c | <b>sort</b>");
    expect(setCode("<a href='x'>if</a>", "html")).toBe("&lt;<b>a</b> href=&#x27;x&#x27;&gt;if&lt;/<b>a</b>&gt;");
    expect(setCode("- name: a#b # c", "yaml")).toBe("- <b>name</b>: a#b <i># c</i>");
    expect(setCode('{ "a": "b" }', "json")).toBe("{ <b>&quot;a&quot;</b>: &quot;b&quot; }");
    expect(setCode("select 1 -- one", "sql")).toBe("<b>select</b> 1 <i>-- one</i>");
  });

  test("keeps every character, in all languages and unknown ones", () => {
    const code = "a < b && c > \"d\" 'e' `f` // g\n# h /* i */ <!-- j --> &amp; -- k\n";
    for (const name of ["js", "c", "sh", "py", "rb", "php", "sql", "css", "html", "json", "yaml", "toml", "", "klingon"]) {
      const text = setCode(code, name).replace(/<\/?[bi]>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
      expect(text).toBe(code);
      const post = parsePost("a", `---\ntitle: A\ndate: 2026-01-01\n---\n\n\`\`\`${name}\n${code}\`\`\`\n`);
      expect(post.html).toContain(setCode(code, name));
    }
  });
});

describe("the words of a post", () => {
  test.each([
    [`"Hello," she said.`, "“Hello,” she said."],
    ["It's the dogs' day, isn't it?", "It’s the dogs’ day, isn’t it?"],
    [`"He said 'no' twice"`, "“He said ‘no’ twice”"],
    [`"'No,' he said"`, "“‘No,’ he said”"],
    [`("yes")--"no"`, "(“yes”)—“no”"],
    [`"wait--"`, "“wait—”"],
    [`"...and then"`, "“…and then”"],
    ["'Tis the '90s, rock 'n' roll in the summer of '68", "’Tis the ’90s, rock ’n’ roll in the summer of ’68"],
    [`born in "1984"`, "born in “1984”"],
    // Feet and inches, signs on their own, options of commands and paths are something else.
    [`5'10" tall, a 12" record, 6' deep`, `5'10" tall, a 12" record, 6' deep`],
    [`the " key and the ' key`, `the " key and the ' key`],
    ["one -- two, 2019--2020, a---b, --name, ../..", "one – two, 2019–2020, a—b, --name, ../.."],
    ["“Curly” already, and it’s fine", "“Curly” already, and it’s fine"],
  ])("%s", (typed, shown) => expect(setText(typed)).toBe(shown));

  test.each([
    ["it", `L'ora "giusta"`, "L’ora “giusta”"],
    ["de", `"Das ist 'gut'", sagt sie`, "„Das ist ‚gut‘“, sagt sie"],
    ["de-CH", `"Ja"`, "«Ja»"],
    ["de-AT", `"Ja"`, "„Ja“"],
    ["fr", `"L'eau"`, "«\u00A0L’eau\u00A0»"],
    ["nl", "'s Avonds en 't huis", "’s Avonds en ’t huis"],
    ["sv", `"Ja"`, "”Ja”"],
    // In Hebrew these signs are part of words, and Japanese has no marks here.
    ["he", `צה"ל`, `צה"ל`],
    ["ja", `"a" -- b`, `"a" -- b`],
  ])("has the marks of its language: %s", (language, typed, shown) => expect(setText(typed, language)).toBe(shown));

  test("are set across tags, and code, addresses and attributes are left alone", () => {
    const { html } = post("a", { body: `"*Hi*," said "\`a "b" -- c\`" [and "so"](https://example.com/it's "It's")[^n].\n\nhttps://example.com/a--b\n\n\`\`\`js\nlet a = "b"; // it's...\n\`\`\`\n\n[^n]: A "note"` });
    expect(html).toContain("“<em>Hi</em>,” said “<code>a &quot;b&quot; -- c</code>”");
    expect(html).toContain("and “so”</a>");
    expect(html).toContain('href="https://example.com/it&#x27;s" title="It\'s"');
    expect(html).toContain(">https://example.com/a--b</a>");
    expect(html).toContain("it&#x27;s...");
    expect(html).toContain("A “note”");
    expect(setType("<p>'a'<sup class=\"mark\"><a>1</a></sup></p>", "de")).toBe("<p>‚a‘<sup class=\"mark\"><a>1</a></sup></p>");
  });

  test("keep everything else on the page", async () => {
    const straight = (html) => html.replace(/[“”]|&quot;/g, '"').replace(/[‘’]/g, "'").replaceAll("—", "--").replaceAll("–", "--").replaceAll("…", "...");
    for (const name of ["how-to-write-a-post", "every-post-has-its-own-design", "where-the-to-do-list-lives"]) {
      const { html } = parsePost(name, await Bun.file(join(import.meta.dir, "../content", `${name}.md`)).text());
      expect(straight(setType(html))).toBe(straight(html));
    }
  });

  test("are set in titles, descriptions and captions, without changing addresses", () => {
    const result = parsePost("a", `---\ntitle: "It's \\"on\\""\ndescription: Don't\ndate: 2026-01-02\n---\n\n## It's here\n\n![A](../images/a.jpg "It's low tide")\n`);
    expect(result).toMatchObject({ title: "It’s “on”", description: "Don’t" });
    expect(result.html).toContain('<h2 id="its-here">It’s here</h2>');
    expect(result.html).toContain("<figcaption>It’s low tide</figcaption>");
  });
});

describe("HTML in a post", () => {
  test("comments are left out, except in code", () => {
    const { html } = post("a", { body: "One <!-- ask Marco --> two.\n\n<!--\n<a href='gone.md'>x</a>\n-->\n\n`<!-- shown -->`[^n]\n\n[^n]: Note <!-- hidden -->" });
    expect(html).not.toMatch(/Marco|gone|hidden/);
    expect(html).toContain("&lt;!-- shown --&gt;");
    expect(() => post("a", { body: "One\n\n<!-- two\n\nThree" })).toThrow('no "-->"');
  });

  test("tags with single quotes or none are treated like the others", async () => {
    const written = post("a", { body: `<a href='b.md' title='"x"'>b</a>\n\n<img src=c.png hidden>\n\n<script>if (a<b) c = '<i id=d>';</script>` });
    expect(written.html).toContain('<a href="b.html" title="&quot;x&quot;">');
    expect(written.html).toContain('src="c.png" hidden>');
    expect(written.html).toContain("c = '<i id=d>'");
    expect(await brokenLinks([written], () => false)).toHaveLength(2);
  });
});

describe("what may be a mistake", () => {
  test("finds out whether a photo says where it was taken", () => {
    // The smallest file that does: a list with one line that leads to the list about the place.
    const photo = (order, latitude, before, tag = 0x8825) => {
      const bytes = Buffer.alloc(80);
      const [short, long] = order === "II" ? ["writeUInt16LE", "writeUInt32LE"] : ["writeUInt16BE", "writeUInt32BE"];
      bytes.write(order);
      bytes[long](8, 4);
      bytes[short](1, 8);
      bytes[short](tag, 10);
      bytes[long](26, 18);
      bytes[short](1, 26);
      bytes[short](2, 28);
      bytes[long](44, 36);
      latitude.forEach((number, i) => {
        bytes[long](number, 44 + i * 8);
        bytes[long](1, 48 + i * 8);
      });
      return new Uint8Array(Buffer.concat([Buffer.from(before, "latin1"), bytes]));
    };
    const starts = ["\xff\xd8\xff\xe1..Exif\0\0", "\x89PNG....eXIf", "RIFF....WEBPEXIF...."];
    for (const order of ["II", "MM"]) {
      for (const start of starts) {
        expect(tellsPlace(photo(order, [41, 53, 24], start)), start).toBe(true);
        // On the equator.
        expect(tellsPlace(photo(order, [0, 0, 3], start)), start).toBe(true);
        // Not known, about something else, or cut off.
        expect(tellsPlace(photo(order, [0, 0, 0], start)), start).toBe(false);
        expect(tellsPlace(photo(order, [41, 53, 24], start, 0x8769)), start).toBe(false);
        expect(tellsPlace(photo(order, [41, 53, 24], start).slice(0, -60)), start).toBe(false);
      }
    }
    expect(tellsPlace(new TextEncoder().encode('<x:xmpmeta exif:GPSLatitude="41,53.4N">'))).toBe(true);
    expect(tellsPlace(new TextEncoder().encode("Exif and nothing else"))).toBe(false);
    expect(tellsPlace(new Uint8Array())).toBe(false);
  });

  test("is a date to come, a picture without a description or a file that isn't a post", () => {
    const posts = [
      post("later", { date: "2027-01-01" }),
      post("draft", { date: "2027-01-01", meta: "draft: true" }),
      post("pictures", { body: '![](a.jpg)\n\n![Boat](b.jpg)\n\n<img src="c.jpg" alt="" role="presentation">\n\n<img src=d.jpg>' }),
    ];
    const found = doubts(posts, ["later.md", "later.css", "old.markdown", "2026/post.md", "LOUD.MD", ".DS_Store"], "2026-12-22");
    expect(found.map((line) => line.match(/^content\/([^:]+):(?: the picture (\S+))?/).slice(1).filter(Boolean).join(" "))).toEqual([
      "old.markdown", "2026/post.md", "LOUD.MD", "later.md", "pictures.md a.jpg", "pictures.md d.jpg",
    ]);
  });
});

test("a renamed post stays the same one in the feed", () => {
  const files = render({ site: { ...site, url: "https://example.com" }, home, posts: [post("new-name", { meta: "formerly: [first, second]" }), post("other")] });
  expect(files.get("feed.xml")).toContain('<link>https://example.com/posts/new-name.html</link><guid isPermaLink="false">https://example.com/posts/first.html</guid>');
  expect(files.get("feed.xml")).toContain("<guid>https://example.com/posts/other.html</guid>");
  expect(files.get("feed.xml")).toContain('<atom:link href="https://example.com/feed.xml" rel="self"');
});

describe("links to other sites", () => {
  test("are tried once each, and only the gone ones are called gone", async () => {
    let visits = 0;
    let now = 0;
    let most = 0;
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        visits++;
        most = Math.max(most, ++now);
        await Bun.sleep(5);
        now--;
        const { pathname } = new URL(request.url);
        if (pathname === "/slow") await Bun.sleep(1000);
        const to = (status, location) => new Response(null, { status, headers: { Location: location } });
        return {
          "/fine": () => new Response("Hello"),
          "/moved": () => to(301, "/fine"),
          "/for-now": () => to(302, "/fine"),
          "/moved-away": () => to(301, "/gone"),
          "/round": () => to(302, "/round"),
          "/private": () => new Response("", { status: 403 }),
        }[pathname]?.() ?? new Response("", { status: pathname === "/slow" ? 200 : 404 });
      },
    });
    const at = (path) => `http://127.0.0.1:${server.port}${path}`;
    try {
      const links = linksOut([
        post("b", { date: "2026-02-01", body: `[x](${at("/gone")}#part) [own](a.md)` }),
        post("a", { date: "2020-03-04", body: ["/gone", "/fine", "/fine#part", "/moved", "/for-now", "/moved-away", "/round", "/private", "/slow"].map((path) => `[x](${at(path)})`).join(" ") }),
      ]);
      expect(links.size).toBe(8);
      const results = await tryLinks(links, 200);
      const states = Object.fromEntries(results.map(({ url, state }) => [new URL(url).pathname, state]));
      expect(states).toEqual({ "/gone": "gone", "/fine": "fine", "/moved": "moved", "/for-now": "fine", "/moved-away": "gone", "/round": "unclear", "/private": "unclear", "/slow": "unclear" });
      // One page at a time on each site.
      expect(most).toBe(1);
      expect(visits).toBe(1 + 1 + 2 + 2 + 2 + 10 + 1 + 1);

      const text = report(results);
      expect(text).toContain("in content/a.md, content/b.md");
      expect(text).toContain(`https://web.archive.org/web/20200304/${at("/gone")}`);
      expect(text).toContain(`now at ${at("/fine")}`);
      expect(text).not.toContain("/for-now");
    } finally {
      server.stop(true);
    }
  });
});
