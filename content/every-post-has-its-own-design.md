---
title: Every post has its own design
description: Eight designs to start from, and how a post makes one its own.
date: 2026-12-22
topics: [Design, Getting started]
design: harbor
---

A post on this blog brings its own look with it. The colours, the typeface of the headings and the drawing on the cover all change from one post to the next. [All posts](index.html) shows them side by side, each the way its page will look.

## The eight designs

| Name | Colours | Drawing |
| --- | --- | --- |
| `harbor` | Blue, pale pink, coral | Rows of waves |
| `citrus` | Yellow, maroon, orange | Quarter circles |
| `moss` | Dark green, lime, pink | Growth rings |
| `signal` | Red, near black, blush | Hanging bars |
| `lilac` | Violet, indigo, orange | Swelling dots |
| `ice` | Pale aqua, deep blue, gold | Ridges and a low sun |
| `rose` | Pink, dark teal, cream | Winding ropes |
| `cocoa` | Brown, peach, sky blue | Overlapping scales |

A post names the design it wants. If it doesn't name one, it is given one based on its file name.

## Colours of its own

A post can keep the drawing and the typeface of a design and bring its own three colours: the background, the text and an accent.

```yaml
design: rose
colours: ["#111111", "#f5f5f0", "#ff4b2b"]
```

They are used everywhere the post appears, on its page and on the lists. The build stops if the text would be hard to read on the background.

## A page of its own

For a post that should look like nothing else, put a stylesheet next to it with the same name. `my-post.css` changes the page of `my-post.md` and no other.

## The drawings

Nobody draws the covers by hand. Each one is worked out from the post's file name when the site is built, so two posts with the same design still get different drawings, and rebuilding never changes them.

They are part of the page itself, so there are no image files to download.

## The type

Every typeface here is one that already comes with your device. That keeps the pages light, and it also means a heading can look a little different on a Mac, a Windows computer or a phone.
