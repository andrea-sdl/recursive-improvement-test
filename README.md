# My Blog

A blog where every post has its own design, with a to-do list on the home page.

Open `index.html` in a browser to see it. There is nothing to install to read the site, and no packages to install to work on it. Writing posts needs [Bun](https://bun.sh) 1.5 or newer.

## Write a post

Add a Markdown file to `content/`. Its name becomes the address, so use lowercase letters, numbers and dashes.

```markdown
---
title: My first post
date: 2026-12-22
description: One sentence for the list of posts.   # optional
design: harbor                                     # optional
draft: true                                        # optional
---

Text goes here.
```

Link to another post by its file name, `[like this](my-first-post.md)`. Pictures go in a folder called `images`: `![What it shows](../images/picture.jpg)`.

The designs are `harbor`, `citrus`, `moss`, `signal`, `lilac` and `ice`. Without one, the post gets a design based on its file name.

| Command | What it does |
| --- | --- |
| `bun run dev` | Shows the site at `localhost:3000`, drafts included, and reloads when you save. It writes no files |
| `bun run build` | Writes the pages, and stops if a post links to something that is missing. Run it before you commit |
| `bun run check` | Fails if the written pages are out of date |
| `bun test` | Runs the tests |

## What is where

| Path | Edit by hand? |
| --- | --- |
| `index.html` | Yes, except between the `start` and `end` comments, which the build fills in |
| `content/` | Yes, these are the posts |
| `site.json` | Yes: name, description and address of the site |
| `styles.css`, `todo.css` | Yes. The colours and typefaces of the designs are at the top of `styles.css` |
| `todo.js`, `archive.js` | Yes: the to-do list, and the All posts page |
| `shared.js` | Yes: the drawings, used by both the build and the All posts page |
| `tools/` | Yes: the build and the local server |
| `posts/`, `feed.xml` | No, the build writes these |

## Put it online

The folder is the website, so any static host works, including GitHub Pages from the root of the main branch.

Once it has an address, set `url` in `site.json` and build again. That turns on the RSS feed and the canonical links.
