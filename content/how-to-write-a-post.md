---
title: How to write a post
description: One Markdown file in, one page out.
date: 2026-12-22
topics: [Writing, Getting started]
design: citrus
---

A post is a single text file in the `content` folder. The file name becomes the address: `how-to-write-a-post.md` turns into `posts/how-to-write-a-post.html`.

## Start with the details

`bun run new "How to write a post"` makes the file for you, as a draft with today's date.

The top of the file, between two lines of dashes, says what the post is:

```yaml
---
title: How to write a post
description: One Markdown file in, one page out.
date: 2026-12-22
topics: [Writing, Getting started]
design: citrus
---
```

Only the title and the date are required. Add `draft: true` to keep a post off the site until it is ready. The [design](every-post-has-its-own-design.md#the-eight-designs) can be left out too.

Topics say what a post is about. Each one leads to all the posts that share it, and a new topic exists as soon as a post uses it. Write it the same way every time: the build stops if one post says `Food` and another `food`.

## Then write

Everything below is [Markdown](https://commonmark.org/help/). Leave an empty line between paragraphs, and use two hash signs for a heading.

> A line that starts with an angle bracket becomes a quote like this one.

With three headings or more, the post also shows a list of its sections: beside the text on wide screens, and behind a bar at the top on phones.

Lists, tables, images, code and task lists work too.

To link to another post, use its file name: `[the designs](every-post-has-its-own-design.md)`. Put pictures in a folder called `images` and write `![What it shows](../images/picture.jpg)`. The build stops and tells you if a link or a picture leads nowhere.

## Change its name later

The file name is the address, so renaming the file breaks links to the post. Add the old name to the top of the file, and the old address leads to the new one:

```yaml
formerly: [my-old-name]
```

## See it, then publish it

1. Run `bun run dev` and open the address it prints. The page reloads each time you save, and tells you if something in a post needs fixing.
2. Run `bun run build` when you are happy with it.
3. Commit the changes and push them.
