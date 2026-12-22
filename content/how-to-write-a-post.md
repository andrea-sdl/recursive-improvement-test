---
title: How to write a post
description: One Markdown file in, one page out.
date: 2026-12-22
topics: [Writing, Getting started]
design: citrus
palette: 1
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
palette: 1
---
```

Only the title and the date are required. Add `draft: true` to keep a post off the site until it is ready. The [design and the palette](every-post-has-its-own-design.md#the-eight-designs) can be left out too.

Topics say what a post is about. Each one leads to all the posts that share it, and a new topic exists as soon as a post uses it. Write it the same way every time: the build stops if one post says `Food` and another `food`.

A post in several parts is a series. Give every part the same line, and the blog puts them in order by date, lists them above the text and links each part to the next:

```yaml
series: Learning to sail
```

## Then write

Everything below is [Markdown](https://commonmark.org/help/). Leave an empty line between paragraphs, and use two hash signs for a heading.

> A line that starts with an angle bracket becomes a quote like this one.

Three dashes on a line of their own, with an empty line before and after, make a break between two parts. Each design draws it in its own way, and this is the one of `citrus`:

---

With three headings or more, the post also shows a list of its sections: beside the text on wide screens, and behind a bar at the top on phones.

Lists, tables and task lists work too. So do notes[^note], for things that would get in the way of the sentence.

[^note]: This one is written as `notes[^note]` in the text, and as `[^note]: This one is…` on a line of its own. The name can be any word. Readers see numbers, and pressing one opens the note right there.

Something that should stand apart starts with a word in square brackets. The words can be `NOTE`, `TIP`, `IMPORTANT`, `WARNING` and `CAUTION`, and the last two are filled with colour:

```markdown
> [!TIP]
> Read it aloud before you publish it.

> [!WARNING] Before you rename a file
> Its links break unless you add the old name to the post.
```

> [!TIP]
> Read it aloud before you publish it.

> [!WARNING] Before you rename a file
> Its links break unless you add the old name to the post.

Code goes between two lines of three backticks. Put the name of the language after the first ones, such as `js`, `css` or `sh`, and its comments and keywords are set in italics and bold. Readers get a button to copy it.

Type quote marks, dashes and dots the plain way. The build sets them as a printed book does:

| Typed | Shown |
| --- | --- |
| `"It's late," she said` | "It's late," she said |
| `one thing -- or two` | one thing -- or two |
| `and then...` | and then... |

Each language gets its own quote marks, so `"ja"` is „ja“ in a German post. Code stays as you typed it.

A comment such as `<!-- check this date -->` is only for you. It isn't on the page, or anywhere in its source.

To link to another post, use its file name: `[the designs](every-post-has-its-own-design.md)`. The build stops and tells you if a link or a picture leads nowhere. The other post then says that yours mentions it, so readers can go both ways.

## Add pictures

Put them in a folder called `images`. The words in square brackets are for people who can't see the picture. The ones in quotes are the caption, and can be left out:

```markdown
![A boat at low tide](../images/boat.jpg "The harbour in March")
```

Pictures on lines that follow each other, with no empty line between them, are shown side by side.

Readers can press a wide picture to see it as large as their screen, and go from there to the others in the post. A picture that is a link leads where you say instead.

Photos can go in straight from a camera or a phone. The build makes smaller copies of the large ones, and readers get the copy that suits their screen. The copies don't say where and when the photo was taken. The original still does if the camera noted it, and it is online with the rest of the folder, so take that out first if it should stay private. The build names the photos that say where they were taken.

The first picture is also the one that messaging apps and social networks can show next to a link to the post. A post without pictures is shown with its cover.

## Add films and recordings

They are written like pictures, and become players:

```markdown
![A boat leaving the harbour](../images/boat.mp4 "In March")

![The bell of the church](../images/bell.mp3)
```

MP4 with H.264 plays everywhere. iPhones often save films in a newer format that some browsers can't play, and the build tells you when a post has one. It also names films that say where they were taken.

For captions, put a file with the same name next to the film, such as `boat.vtt` for `boat.mp4`. Readers can then turn them on in the player.

## Write in another language

The pages are in English, but a post can be in any language. Say which one with its short code:

```yaml
language: it
```

Screen readers then pronounce it properly, and long words in the title are split where that language splits them. Posts in Arabic, Hebrew and other languages written from right to left are laid out that way, from the cover to the list of sections.

The search finds words in any alphabet, also in Japanese, Chinese and Thai, which have no spaces between them.

The address of a post is always made of letters from a to z. If the title has none, give the file a name yourself: `bun run new "古い地図" --name old-map`.

## Change it later

When you add something worth coming back for, put the day at the top of the file. The post shows it next to its own date:

```yaml
updated: 2027-01-15
```

The file name is the address, so renaming the file breaks links to the post. Add the old name to the top of the file, and the old address leads to the new one:

```yaml
formerly: [my-old-name]
```

## See it, then publish it

1. Run `bun run dev` and open the address it prints. The page reloads each time you save, and tells you if something in a post needs fixing.
2. Run `bun run build` when you are happy with it.
3. Commit the changes and push them.

The build also names things that may be a mistake, such as a picture without a description or a date that is still to come. Those don't stop it.

Pages on other sites disappear over the years. Run `bun run links` now and then: it tries every link out of the blog, and lists the ones that are gone or have moved, with the posts they are in.
