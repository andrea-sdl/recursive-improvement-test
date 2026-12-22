---
title: Every post has its own design
description: Eight designs to start from, and how a post makes one its own.
date: 2026-12-22
topics: [Design, Getting started]
design: harbor
palette: 1
---

A post on this blog brings its own look with it. The colours, the typeface of the headings and the drawing on the cover all change from one post to the next. [All posts](index.html) shows them side by side, each the way its page will look.

## The eight designs

| Name | Drawing | Palettes |
| --- | --- | --- |
| `harbor` | Rows of waves | <span data-design="harbor">1</span> <span data-design="harbor" data-palette="2">2</span> <span data-design="harbor" data-palette="3">3</span> <span data-design="harbor" data-palette="4">4</span> |
| `citrus` | Quarter circles | <span data-design="citrus">1</span> <span data-design="citrus" data-palette="2">2</span> <span data-design="citrus" data-palette="3">3</span> <span data-design="citrus" data-palette="4">4</span> |
| `moss` | Growth rings | <span data-design="moss">1</span> <span data-design="moss" data-palette="2">2</span> <span data-design="moss" data-palette="3">3</span> <span data-design="moss" data-palette="4">4</span> |
| `signal` | Hanging bars | <span data-design="signal">1</span> <span data-design="signal" data-palette="2">2</span> <span data-design="signal" data-palette="3">3</span> <span data-design="signal" data-palette="4">4</span> |
| `lilac` | Swelling dots | <span data-design="lilac">1</span> <span data-design="lilac" data-palette="2">2</span> <span data-design="lilac" data-palette="3">3</span> <span data-design="lilac" data-palette="4">4</span> |
| `ice` | Ridges and a low sun | <span data-design="ice">1</span> <span data-design="ice" data-palette="2">2</span> <span data-design="ice" data-palette="3">3</span> <span data-design="ice" data-palette="4">4</span> |
| `rose` | Winding ropes | <span data-design="rose">1</span> <span data-design="rose" data-palette="2">2</span> <span data-design="rose" data-palette="3">3</span> <span data-design="rose" data-palette="4">4</span> |
| `cocoa` | Overlapping scales | <span data-design="cocoa">1</span> <span data-design="cocoa" data-palette="2">2</span> <span data-design="cocoa" data-palette="3">3</span> <span data-design="cocoa" data-palette="4">4</span> |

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

They are part of the page itself, so there are no image files to download.

## The type

Every typeface here is one that already comes with your device. That keeps the pages light, and it also means a heading can look a little different on a Mac, a Windows computer or a phone.
