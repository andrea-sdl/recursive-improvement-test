# My Blog

A blog where every post has its own design, with a to-do list on the home page.

Open `index.html` in a browser to see it. There is nothing to install to read the site, and no packages to install to work on it. Writing posts needs [Bun](https://bun.sh) 1.5 or newer.

## Write a post

```sh
bun run new "My first post"
```

This adds a draft to `content/`. You can also add the Markdown file yourself. Its name becomes the address, so use lowercase letters, numbers and dashes.

```markdown
---
title: My first post
date: 2026-12-22
description: One sentence for the list of posts.   # optional
topics: [Food, Travel]                             # optional
series: Learning to sail                           # optional, for a post in several parts
design: harbor                                     # optional
palette: 3                                         # optional: 1 to 4
colours: ["#111111", "#f5f5f0", "#ff4b2b"]         # optional: background, text, accent
formerly: [my-old-name]                            # optional: earlier file names
updated: 2027-01-15                                # optional: the day of a later change
language: it                                       # optional, for a post that isn't in English
draft: true                                        # optional, remove it to publish
---

Text goes here.
```

Link to another post by its file name, `[like this](my-first-post.md)`. Pictures go in a folder called `images`: `![What it shows](../images/picture.jpg "Optional caption")`. On lines that follow each other, they are shown side by side. For a picture that is only decoration, write `<img src="../images/picture.jpg" alt="" role="presentation">`, so the build doesn't ask for a description.

The build makes smaller WebP copies of large pictures in `posts/pictures`, and the pages use those. Pressing a picture that is at least 800 pixels wide opens its largest copy, up to 2560 pixels wide. Commit them with the rest. They leave out where and when a photo was taken, but the originals in `images` are published too and still have it. The build names the ones in your posts that say where they were taken. Moving pictures, vector ones and those under 100 KB are used as they are.

Films and recordings are written like pictures, `![What it shows](../images/boat.mp4 "Optional caption")`, and become players. They are used as they are, so make long films smaller first: GitHub refuses files over 100 MB. MP4 with H.264 plays in every browser. Captions go in a file with the same name that ends in `.vtt`. The build says so when a film may not play everywhere, is too large for GitHub, tells where it was taken, or has captions that browsers can't read. `tools/film.js` has the kinds of files it knows. Without a connection, films don't play.

Once the site has an address, the first picture in a post is also the one other sites show next to a link to it. For a post without one, the build takes a picture of its cover and puts it in `posts/covers`. Commit those too. It needs Chrome, Chromium or Edge for this. Without one it says so, and links to those posts are shown without a picture. To make them all again, for example after changing the covers in `styles.css`, delete the folder and build.

Three dashes on a line of their own, with an empty line before and after, make a break between two parts of the text. Each design has its own shape for it.

Start the headings in the text with `##`. The title is the only one of the first level, and the build stops at another.

Callouts are written as on GitHub: `> [!NOTE]` on the first line of a quote, or `TIP`, `IMPORTANT`, `WARNING` or `CAUTION`. Words after it on the same line replace the label.

Code with the name of its language after the three backticks gets its comments in italics and its keywords in bold. The languages are listed in `tools/code.js`.

Straight quotes, `--` and `...` are set as curly quotes, dashes and an ellipsis, in titles and descriptions too. The quote marks are those of the post's `language`, for the languages listed in `tools/type.js`. Posts in other languages keep what you typed, and so does code.

Comments, `<!-- like this -->`, are left out of the page.

For a note under the text, write `[^name]` where it belongs and `[^name]: The note` on a line of its own. The build stops if one is there without the other. Pressing the number opens the note next to it, and all notes are listed under the text as well.

The top of the home page has the design and the colours of the newest post, so it changes each time you publish one.

With more than six posts, the home page also has a search field, a link to each design and the twelve most used topics.

Topics are what the post is about. All posts can be narrowed down to one, and a post links to the others that share its topics. A topic needs no setting up, but it has to be written the same way everywhere, capitals included.

Posts with the same `series` are its parts, from the oldest to the newest. Parts of the same day go by file name, so `sailing-1` comes before `sailing-2`. Each part has a list of all of them above its text, and leads to the previous and the next one. The name has to be written the same way in every part.

A post also names the posts that link to it, under "Mentioned in". The build finds them, so there is nothing to keep up to date.

The designs are `harbor`, `citrus`, `moss`, `signal`, `lilac`, `ice`, `rose` and `cocoa`. Each has a cover layout, typeface and drawing of its own, and four palettes, which makes 32 looks. What a post leaves out is picked from its file name. `colours` takes the place of the palette.

The drawings move as the page scrolls, each design in its own way. This is done in CSS, under "How each drawing moves" in `styles.css`. Browsers that can't do it show them still, and so does a device set to reduce motion.

To choose by eye, run `bun run dev`, open the post and press "Try other looks". The panel shows the lines to copy into the post.

A post can be in any language, with `language` set to its code. One that is written from right to left, such as `ar` or `he`, gets a page that is laid out that way. The menu and labels stay in English. A title without any letters from a to z needs a file name of its own: `bun run new "古い地図" --name old-map`.

To rename a post, rename its file and add the old name to `formerly`. The old address then leads to the new one. With more than one old name, keep the oldest first: feed readers know the post by that one. A post without a `design` or `palette` line may look different with its new name, and its drawing changes.

To go further, add a stylesheet with the same name as the post, such as `content/my-first-post.css`. It applies to that post's page only, and its rules win over the ones in `styles.css`.

| Command | What it does |
| --- | --- |
| `bun run new "Title"` | Starts a post. `--name my-file` picks the file name |
| `bun run dev` | Shows the site at `localhost:3000`, drafts included, reloads when you save, and says what is wrong if a post has a mistake. It writes no files |
| `bun run build` | Writes the pages, and stops if a post links to something that is missing. Run it before you commit. It also lists what may be a mistake: a date still to come, a picture without a description, a photo or film that says where it was taken, a film that some browsers can't play, a file in `content` that isn't a post |
| `bun run check` | Fails if the written pages are out of date |
| `bun run links` | Tries every link to another site and lists the ones that are gone or have moved. It needs a connection, and changes nothing |
| `bun test` | Runs the tests. Some need Chrome, Chromium or Edge and are skipped without it. `BUN_CHROME_PATH` says where the browser is, if Bun doesn't find it |

## What is where

| Path | Edit by hand? |
| --- | --- |
| `index.html` | Yes, except between the `start` and `end` comments and the look on `<body>`, which the build fills in |
| `content/` | Yes, these are the posts and their own stylesheets |
| `site.json` | Yes: name, description and address of the site |
| `styles.css`, `todo.css` | Yes. The typefaces, palettes and breaks of the designs are at the top of `styles.css`, and their covers are under "How each design lays out its cover" |
| `todo.js`, `archive.js`, `copy.js`, `enlarge.js`, `notes.js` | Yes: the to-do list, the All posts page, the button that copies code, what shows a picture up close, and what opens a note where it is mentioned |
| `read.js`, `resume.js` | Yes: what remembers in the reader's browser which posts were read and where they left off, and the link on the home page that leads back there |
| `offline.js`, `saved.js` | Yes: what keeps copies of the pages for when there is no connection, and what lists them |
| `shared.js` | Yes: the drawings, used by both the build and the All posts page |
| `tools/` | Yes: the build, how code and words are set, the players for films, the pictures of covers, the check of links to other sites, the local server with its panel of looks, and the command that starts a post |
| `tests/` | Yes: `build.test.js` for the build, `browser.test.js` for the pages in a real browser |
| `posts/`, `feed.xml`, `sitemap.xml`, `404.html`, `manifest.webmanifest` | No, the build writes these |

## Put it online

The folder is the website, so any static host works, including GitHub Pages from the root of the main branch.

Once it has an address, set `url` in `site.json` and build again. That turns on the RSS feed and the link to it at the top of every page, the sitemap, the "page not found" page and the canonical links.

It also lets people install the blog like an app, and open it without a connection when it is served over `https`. The to-do list, the list of all posts and the posts they opened before are there then. While there is a connection they always get the newest version, unless it takes more than four seconds to answer. `offline.js` does this. When you add a script or a stylesheet that every page needs, add it to the list at the top of that file.

To change the icon, replace both `icon.svg` and `icon.png`, which is the same picture at 512 by 512 pixels for devices that can't use the first.

The empty `.nojekyll` file tells GitHub Pages to publish the folder as it is. Keep it: without it, GitHub runs the posts through its own site builder.
