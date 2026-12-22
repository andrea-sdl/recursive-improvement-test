---
title: Every post has its own design
description: Eight designs to start from, and how a post makes one its own.
date: 2026-12-22
topics: [Design, Getting started]
design: harbor
palette: 1
---

A post on this blog brings its own look with it. The colours, the typeface of the headings, the drawing and the way the cover is laid out all change from one post to the next. [All posts](index.html) shows them side by side.

## The eight designs

| Name | Cover | Palettes |
| --- | --- | --- |
| `harbor` | Waves below the title | <span data-design="harbor">1</span> <span data-design="harbor" data-palette="2">2</span> <span data-design="harbor" data-palette="3">3</span> <span data-design="harbor" data-palette="4">4</span> |
| `citrus` | Quarter circles beside the title | <span data-design="citrus">1</span> <span data-design="citrus" data-palette="2">2</span> <span data-design="citrus" data-palette="3">3</span> <span data-design="citrus" data-palette="4">4</span> |
| `moss` | Growth rings first, the title beside them | <span data-design="moss">1</span> <span data-design="moss" data-palette="2">2</span> <span data-design="moss" data-palette="3">3</span> <span data-design="moss" data-palette="4">4</span> |
| `signal` | Bars above the largest title | <span data-design="signal">1</span> <span data-design="signal" data-palette="2">2</span> <span data-design="signal" data-palette="3">3</span> <span data-design="signal" data-palette="4">4</span> |
| `lilac` | Swelling dots, everything centred | <span data-design="lilac">1</span> <span data-design="lilac" data-palette="2">2</span> <span data-design="lilac" data-palette="3">3</span> <span data-design="lilac" data-palette="4">4</span> |
| `ice` | A low sun over ridges, the title in the sky | <span data-design="ice">1</span> <span data-design="ice" data-palette="2">2</span> <span data-design="ice" data-palette="3">3</span> <span data-design="ice" data-palette="4">4</span> |
| `rose` | Winding ropes, the title on a label | <span data-design="rose">1</span> <span data-design="rose" data-palette="2">2</span> <span data-design="rose" data-palette="3">3</span> <span data-design="rose" data-palette="4">4</span> |
| `cocoa` | Overlapping scales, the title on a band across them | <span data-design="cocoa">1</span> <span data-design="cocoa" data-palette="2">2</span> <span data-design="cocoa" data-palette="3">3</span> <span data-design="cocoa" data-palette="4">4</span> |

On the lists all posts are laid out the same way, which makes them easier to look through. The rest shows once a post is open.

The newest post also dresses the home page. Its colours, typeface and drawing are what people see first, until the next post takes over.

The design goes on in the text. `moss` and `lilac` open a long first paragraph with a large letter, and every design has its own shape for a break between two parts. This is the one of `harbor`:

---

Each design has four palettes, which makes 32 looks. A post names the ones it wants:

```yaml
design: harbor
palette: 3
```

Whatever it leaves out is picked from its file name.

To choose by eye, run `bun run dev`, open the post and press "Try other looks". The page changes as you try them, and the panel shows the lines to copy into the post.

## Colours of its own

If none of the palettes fits, a post can bring its own three colours: the background, the text and an accent.

```yaml
design: rose
colours: ["#111111", "#f5f5f0", "#ff4b2b"]
```

They are used everywhere the post appears, on its page and on the lists. The build stops if the text would be hard to read on the background.

## A page of its own

For a post that should look like nothing else, put a stylesheet next to it with the same name. `my-post.css` changes the page of `my-post.md` and no other. This post has one, for the colours in the table above.

## The drawings

Nobody draws the covers by hand. Each one is worked out from the post's file name when the site is built, so two posts with the same design still get different drawings, and rebuilding never changes them. Some come out large and bold, others small and fine.

They move as the page scrolls, each design in its own way. Waves flow, the sun sets behind the ridges, and the long rope is pulled out. Scroll back up to see the ones of `harbor`. They keep still while you read, and don't move at all if your device is set to reduce motion.

They are part of the page itself, so there are no image files to download.

## The type

Every typeface here is one that already comes with your device. That keeps the pages light, and it also means a heading can look a little different on a Mac, a Windows computer or a phone.
