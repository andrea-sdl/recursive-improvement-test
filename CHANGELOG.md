# Changelog

## 2026-12-22, twentieth round

This round is about films and recordings in posts, which didn't work, and about a way to lose items from the to-do list. Search, names for screen readers, headings and the size of buttons were checked too, with 3,000 made-up posts, and needed no changes. The pages were tried in Chromium, at the size of a phone and of a laptop, but not in Safari or Firefox.

### Added

- **Films and recordings in posts**, written like pictures: `![A boat leaving](../images/boat.mp4 "In March")`. They become the player of the browser, with a caption, and can stand side by side. Before, a film written this way was a broken picture, and the build said nothing. The build writes the size of the film into the page, so the text doesn't jump, also for films made with the phone held upright. There is no new script on the page.
- **Captions for films.** A file with the same name next to the film, such as `boat.vtt` for `boat.mp4`, can be turned on in the player.
- **More under "Worth a look"** when you build: films that some browsers can't play, such as the ones iPhones save by default, films that say where they were taken, files over the 100 MB that GitHub accepts, captions that browsers can't read, and films and recordings without a description.
- In the RSS feed, a film or recording has a link after it, for feed readers that leave players out.
- Tests for all of these. A film is played in a real browser.

### Changed

- The post about writing posts and the README explain films, recordings and captions.
- Films written as HTML are never taller than the screen, like the others.

### Fixed

- **The to-do list could lose items.** If you opened a post from the home page, went to the list again through the menu, added something and then used the back button, the browser could show the home page as you had left it, without the new item. The next change there saved the old list over the new one. The page now looks at what is saved whenever it comes back into view. This was tested by imitating what the browser does, because the one used for the tests always loads the page again.

## 2026-12-22, nineteenth round

This round is about reading longer posts, and about photos that say more than they should. The pages were tried in Chromium, at the size of a phone and of a laptop, but not in Safari or Firefox.

### Added

- **Notes open where they are mentioned.** Pressing the number of a note shows it right there, in the colours of the post. Escape or a press anywhere else closes it. Before, the page jumped to the list under the text and you had to find your way back. The list is still there, and without scripts the number still leads to it. It is a small new script, `notes.js`, which only posts with notes load.
- **Continue where you left off.** When someone leaves a longer post halfway, the home page has a link that opens it at that place, with an × to forget it. The post offers the same above its text. It is kept in the reader's browser, like the posts they have read, and goes once they reach the end. `read.js` remembers the place and the new `resume.js` puts the link on the home page.
- **The build names photos that say where they were taken**, under "Worth a look". The original of a photo is online with the rest of the folder, so anyone could find out where you live from a picture taken at home. It looks at the photos your posts use, and doesn't change them or stop the build.
- Tests for all of these.

### Changed

- `index.html` loads `resume.js`. Both new scripts are also kept for when there is no connection.
- The post about the to-do list says that the place in a post is remembered too. The one about writing posts and the README explain the rest.

### Fixed

- Pressing the number of a note could mark the post as read, because the list of notes is next to the end of the post.

## 2026-12-22, eighteenth round

This round is about having no connection, as on a train, and about All posts on a phone. A real browser could be started again, so the changes of the seventeenth round were tried in one too, and work.

### Added

- **The blog opens without a connection**, once it has an address and is served over `https`. The home page with the to-do list, All posts and the posts someone opened before are there. While there is a connection the newest version always comes first. The copy is only used when there is no answer, or none within four seconds. It is a small new script, `offline.js`, which keeps up to 300 posts and pictures and lets the oldest go.
- **A "no connection" page** for a post that was never opened. It lists the posts that can be read now, and opens the one asked for by itself when the connection is back.
- **Installing the blog like an app**, on phones and computers, with the to-do list and All posts one press away from its icon in browsers that offer this. In Safari an installed blog keeps its to-do list, which otherwise goes after seven days of use without a visit.
- `icon.png`, the icon for devices that can't use `icon.svg`.
- Tests for all of these. In a real browser, the server is turned off and the pages are opened again.

### Changed

- On a phone, the posts on All posts start about 120 pixels higher. The topic and the switch between covers and list share a row, and the years are one row that slides sideways. On wide screens the designs have a row of their own.
- The post about the to-do list says what is kept on the reader's device, and how to keep the list in Safari.
- The README explains all this.

Until `url` is set in `site.json`, only All posts and the post about the to-do list are different.

## 2026-12-22, seventeenth round

This round is about the words of a post, and about keeping older posts in good order. Trial posts showed that quotes looked typewritten, and that a few kinds of mistakes went online without a word. No browser could be started this time, so the browser tests were skipped and the pages were only checked through the build and its tests.

### Added

- **Quotes, dashes and dots as in a printed book.** `"It's late"` becomes “It’s late”, `--` becomes – and `...` becomes …, in the text, titles, descriptions and captions. It knows apostrophes from quotes, as in rock ’n’ roll and the ’90s, and leaves 5'10" and code alone. Fifteen languages have their own marks, such as „so“ in German and « ainsi » in French. Posts in other languages keep what you typed. The build does this, so your files stay the same and there is no new script on the page.
- **`bun run links`** tries every link to another site and lists the ones that are gone or have moved for good, with the posts they are in. For one that is gone it gives the address where the Internet Archive may have a copy from around the day of the post. When a site refuses programs or doesn't answer, it says so and doesn't call the link broken.
- **"Worth a look"**, a list the build prints of what may be a mistake: a post with a date still to come, a picture without a description, and a file in `content` that isn't read as a post, such as `post.markdown` or one in a folder. It doesn't stop the build.
- Tests for all of these.

### Changed

- The build stops at a comment that has no end. The browser would have hidden the rest of the page.
- The RSS feed has its own address in it, as feed readers advise.
- The post about writing posts and the README explain the new parts.

### Fixed

- **Comments in a post were published.** `<!-- ask Marco first -->` could be read in the source of the page and in the feed. They are left out now.
- Links and pictures written as HTML with single quotes, or none, were not checked, and a link to another post's `.md` file written that way led nowhere.
- A renamed post showed up as a new one in feed readers. It keeps its first name there now.

## 2026-12-22, sixteenth round

This round is about posts in other languages. The blog said that a post can be in any language, but trial posts in Arabic and Japanese showed that this was only true for alphabets like the English one.

### Added

- **Posts written from right to left.** With `language: ar`, `he`, `fa` and others like them, the whole post is laid out from the right: cover, text, lists, tables and the list of sections. Code still reads from the left. On the lists of posts, titles have their full stops and brackets on the proper side.
- **Search in Japanese, Chinese, Thai and other languages without spaces.** Before, a whole sentence counted as one word, so a search only found it by its first letters.
- **`--name` for new posts.** `bun run new "古い地図" --name old-map` starts a post whose title has no letters from a to z. Before, the command refused such a title and there was no way around it.
- Long Japanese titles break between phrases, in browsers that can do this, and Korean ones between words.
- To-do items and searches in Arabic or Hebrew read from the right while you write them.
- Tests for all of these. Arabic posts are tried in every design in a real browser, on a phone and a laptop.

### Changed

- In the RSS feed, posts in another language say which one it is.
- Titles in scripts with taller letters, such as Arabic, Hindi and Chinese, have more room between the lines.
- The search tells apart letters that a mark turns into another one, such as か and が in Japanese. Accents still make no difference: "caffe" finds "Caffè".
- The post about writing posts and the README explain all this.

### Fixed

- The list of sections didn't work for headings in other alphabets, because they had no address on the page.
- Headings lost their accented letters in their address: "Città" was `#citt`, and now is `#città`. If a post links to a heading like that, the build stops and names the link to change. Links from other sites to the old address open the post at the top.

## 2026-12-22, fifteenth round

This round is about two things people try that didn't work: taking the to-do list somewhere else, and looking at a photo up close.

### Added

- **Copy list**, under the to-do list. It copies the items as text, one on each line, with a mark on the ones that are done. Before, the list could not leave the browser it was made in.
- **Pasting a whole list** into the New item field. Each line becomes an item, with or without a dash, a number or a box in front. Items that are on the list already are left out, and Undo takes the new ones away again. Before, the browser ran all the lines together into one item.
- **Pictures up close.** Pressing a picture that is at least 800 pixels wide shows it as large as the screen allows, on the colours of the post, with its caption. The buttons or the arrow keys go to the other pictures of the post, and Escape or a press on the picture closes it. It is a small new script, `enlarge.js`, which only posts with such pictures load. Without scripts, the picture is a link to its largest copy.
- Tests for all of these, in a real browser too.

### Changed

- The build makes a third copy of large photos, up to 2560 pixels wide. It is only downloaded when someone opens the picture. If you have posts with photos, run `bun run build` and commit the new files in `posts/pictures`.
- A picture that is a link already keeps leading where it did.
- The post about the to-do list explains how to keep a copy. It also says that Safari empties the list after seven days of use without a visit to the blog, which was missing under "What makes it forget".
- The post about writing posts and the README mention the pictures.

## 2026-12-22, fourteenth round

This round is about how posts connect. The blog could guess which posts are alike, but there was no way to write one in several parts, and a post didn't say which others link to it. It was tried with 3,000 made-up posts, whose pages are put together in about a third of a second.

### Added

- **Series.** `series: Learning to sail` makes a post one of the parts of that series. Above the text it says "Learning to sail, part 2 of 5", which folds out into the list of all parts. The links at the end lead to the previous and the next part. At the first and last part they go on by date, as in other posts.
- **"Mentioned in"**, under a post: the posts that link to it, newest first. When there are more than five, the rest are folded away. Links to an earlier name of the post count too.
- **The word a search opens a post at is in the colours of the post**, in browsers that allow it. Before, it had the browser's own highlight.
- The name of a series can be searched for on All posts.
- Tests for all of these.

### Changed

- The build stops at a series spelt in two ways, as it does for topics.
- "More like this" leaves out the other parts of a series, because they are listed above the text.
- The post about writing posts explains series and mentions.

### Fixed

- Numbers from 10 up lost their first digit in a numbered list inside a part that unfolds (`<details>`).

## 2026-12-22, thirteenth round

This round is about first impressions: the top of the home page, and what people see when someone shares a post. Both were plain, on a blog where every post has its own design.

### Added

- **The home page is dressed like the newest post.** Its top has the colours and typeface of that post, and the drawing runs from edge to edge below the welcome. It changes each time you publish. All eight designs were looked at on a phone, a tablet, a laptop and a large screen.
- **Pictures of covers for shared links.** Once the site has an address, a post without a picture of its own is shared with its cover, with the title in large letters. Before, it was only text. The build takes them with Chrome, Chromium or Edge, in less than a tenth of a second each, and only when something on the cover has changed. Without a browser it says so and carries on. The home page is shared with the picture of the newest post.
- **The bar of the browser on phones** takes the colour of the post, in browsers that allow it.
- Tests for all of these.

### Changed

- The build now also writes the look of the newest post on the `<body>` of `index.html`. It stops if `<body class="home">` is missing.
- The newest post on the home page says "Newest post" before its date. Its drawing moves when it scrolls away, like the one on a post.
- The welcome on the home page is in the typeface of the newest post instead of the one of the menus. The words are the same.
- The posts about the designs and about writing mention the new parts.

### Fixed

- Posts linked from a `signal` post had titles almost a third too large, and those linked from a `cocoa` post had lines too far apart. They took the sizes of the page they were on.

## 2026-12-22, twelfth round

This round is about the drawings, which had never moved, and about places where a reader had no way to search or subscribe.

### Added

- **Drawings that move as the page scrolls**, each design in its own way: the waves of `harbor` flow, the coloured quarters of `citrus` turn, the rings of `moss` grow, the bars of `signal` change height, the dots of `lilac` swell, the sun of `ice` sets, the long rope of `rose` is pulled out and the scales of `cocoa` fan out. On the home page and under a post, a drawing comes to rest by the time its whole band is on screen. On a post, it sets off when the cover scrolls away. It is done in CSS with no script. Nothing moves while someone reads, or at all on a device set to reduce motion. Browsers without scroll-driven animations show the drawings still.
- **Search on the home page**, next to the designs and topics, once there are more than six posts. It opens All posts with the matches.
- **Search on the "page not found" page**, for someone who followed an old link.
- **A link to the RSS feed** at the top of every page, once the site has an address. Before, only feed readers could find it.
- Tests for all of these. The movement of every design is tested in a real browser.

### Changed

- `index.html` has two new comments in its menu, `nav:start` and `nav:end`, where the build puts the link to the feed. The build stops if they are missing.
- The looks of the buttons moved from `todo.css` to `styles.css`, because other pages have one now.
- The drawings are the same as before when they are at rest. They were compared with the old ones, 25 of each design.
- The post about the designs explains the movement.

## 2026-12-22, eleventh round

This round is about what goes inside a post. One trial post used everything Markdown can do, in several designs, on a phone and a laptop, in light and dark. What looked wrong or unfinished is fixed.

### Added

- **Callouts**, written as on GitHub: `> [!NOTE]`, `TIP`, `IMPORTANT`, `WARNING` and `CAUTION`. The last two are filled with colour. `> [!TIP] Some words` puts those words in place of "Tip". Before, `[!NOTE]` was shown as it is, inside a large quote.
- **Code set in type.** Comments are in italics and keywords in bold, for the languages in `tools/code.js`: JavaScript, CSS, HTML, PHP, Python, shell and others. There are no extra colours, so it is as readable as the rest on all 32 looks, and it works in feed readers too. It is done by the build, with no script on the page.
- **A Copy button on code.** It is a small new script, `copy.js`, which only posts with code load.
- **Posts in other languages.** `language: it` marks the words of a post as Italian wherever they appear, so screen readers pronounce them properly and long words in titles are split in the right place. Before, every post was marked as English.
- A look for keys (`<kbd>`), highlighted words (`<mark>`) and parts that unfold (`<details>`), which had the browser's own.
- Tests for all of these. The contrast of filled callouts is measured in a real browser, on every look, in light and dark.

### Changed

- The build stops at a heading with a single `#` in the text, and says to use `##`. The title is the only heading of the first level. If you have a post with one, change it.
- The lines of code are slightly closer together.
- The post about writing posts shows callouts and explains the rest.

### Fixed

- Columns of a table ignored the side asked for with `---:` or `:---:`, so numbers were always on the left.
- Headings of the fourth level and below had neither the typeface nor the spacing of the design.
- Small raised or lowered text, as in H<sub>2</sub>O, pushed the lines of a paragraph apart.
- Films from YouTube and Vimeo were wider than a phone.

## 2026-12-22, tenth round

This round is about the page of a post. The designs had their own colours, typeface and drawing, but every page was put together the same way. Now each design has a layout too. All eight were looked at on a phone, a laptop and a large screen, with very long titles and very short ones.

### Added

- **A cover layout for each design.** `harbor` has open water below the title, `moss` puts its rings first, `signal` is a poster with the largest title, `lilac` is centred like a title page, `ice` has the title in the sky above the ridges, `rose` has it on a label and `cocoa` on a band around the cover. `citrus` keeps the two halves that all of them had. The lists still show every post the same way, so they stay easy to look through.
- **A break between two parts of a text**, drawn in the style of the design: waves, mountains, rings and so on. Three dashes on a line of their own make one. Before, this was a thin grey line.
- **A large first letter** in `moss` and `lilac`, when the first paragraph is long enough and starts with a letter. Browsers that can't do this show a normal one.
- Tests for all of these. The covers are tested in a real browser, at two widths.

### Changed

- `lilac` has centred headings and quotes.
- In `harbor` drawings the coloured wave is always near the middle, because a wide cover doesn't show the top and bottom of the drawing. In some posts it is a different wave than before.
- The two starter posts about designs and about writing show and explain the new parts.

### Fixed

- The sun in `ice` drawings could be cut off at the top, and so could the short bars in `signal`. Both are always whole now.

## 2026-12-22, ninth round

This round is about the promise that every post has its own design. There were eight looks, so with 33 made-up posts the newest six already had the same blue waves twice and the same green rings twice. It was tried again with 3,000 posts, which still build in about a second.

### Added

- **Four palettes for each design**, which makes 32 looks instead of eight. `palette: 3` chooses one, and a post that doesn't say gets one based on its file name. Text is readable on all of them (WCAG AA), and a test keeps it that way.
- **Drawings at three scales.** Some covers are now large and bold and others small and fine, also based on the file name.
- **"Try other looks"**, a button on every post while `bun run dev` is running. It opens a panel with all 32, shows each one on the post itself, and gives the lines to copy. On a draft the button says so. It is not on the published pages.
- Tests for all of these. The panel is tested in a real browser.

### Changed

- **The drawings of the three starter posts are different**, because of the new scales. Their colours are the same: each now has `palette: 1`, the colours its design had before. Any other post you have can be kept in its old colours the same way.
- `bun run new` writes the palette into the post, next to the design.
- The post about the designs shows every palette in its table. It uses a stylesheet of its own for that, `content/every-post-has-its-own-design.css`, which is also an example of how to make one.
- Two posts in a row with the same design are only kept apart by a gap when their colours are the same too.

### Fixed

- On phones, short names in tables were broken in the middle, such as "harbo" and "r".
- Some drawings had none of the accent colour in them. The `citrus` and `cocoa` ones always have some now.

## 2026-12-22, eighth round

This round is about photos, and about finding a way into the older posts from the home page. It was tried with test photos, and again with 3,000 made-up posts, which build in about a second.

### Added

- **Smaller copies of large pictures.** Photos can go into a post straight from a phone. The build makes WebP copies in two sizes, and the browser picks the one that suits the screen. A 12-megapixel test photo went from 876 KB to 93 KB, or 39 KB on a small screen. The copies are the right way up and keep the photo's colours. Moving pictures, vector ones and those under 100 KB are used as they are.
- **The copies don't say where a photo was taken.** The originals in `images` may still do, and they are online with the rest of the folder. The README and the post about writing posts say so.
- **Browse by design, on the home page.** Under the newest posts there is a door into each design in use, with its own drawing, colours and typeface, and below them the most used topics. It appears once there are more than six posts, together with "See all posts".
- The build stops at HEIC pictures, which most browsers can't show, and says to save them as JPEG.
- Tests for all of these.

### Changed

- The picture offered when someone shares a post, and the ones in the RSS feed, are the smaller copies too.
- `bun run check` goes by the name of a copy, which has a fingerprint of the original in it. Two computers don't always make exactly the same copy.

## 2026-12-22, seventh round

This round is about coming back to the blog: knowing what you have read already, and what has changed since.

### Added

- **All posts marks what you have read.** A post counts as read once the end of its text was on screen. After the first one, "Only ones I haven't read" appears above the posts, and "Open a random one" picks a post that is new to you while there are any. This is kept in the reader's browser, like the to-do list, and sent nowhere. It is a small new script, `read.js`, and the starter post about the to-do list says so.
- **The day a post was updated.** `updated: 2027-01-15` is shown next to the date of the post and is in the sitemap. The build stops if it isn't a real date or is earlier than the post.
- **A picture next to shared links.** Once the site has an address, the first picture in a post is offered to the apps and sites where someone shares it. Posts without a picture are shared as before.
- Tests for all of these.

### Fixed

- A link to a part of a renamed post, such as `my-old-name.html#a-heading`, went to the top of the post. It goes to that part now.

## 2026-12-22, sixth round

This round is about writing posts with notes and pictures, and about the places where a reader could get stuck.

### Added

- **Notes under a post.** `[^name]` in the text and `[^name]: The note` on its own line. They are numbered in the order they appear, and each has a link back to the text. The build stops if one is there without the other. Before, a note written this way became a broken link.
- **Captions.** The title of a picture, `![…](boat.jpg "The harbour in March")`, is shown under it. Before, it only appeared when the pointer rested on the picture.
- **Pictures side by side**, when they are on lines that follow each other.
- **"Did you mean…?"** when a search finds nothing because of a typing mistake. It only offers words that are on the blog and that find something with the topic and design you chose.
- **Putting the to-do list in order.** Drag an item by the two short lines next to Edit, or use the arrow keys on them. It works with a finger too, and screen readers say the new position.
- Tests for all of these.

### Changed

- The post about writing posts has a section on pictures and an example of a note.
- Printed posts have a black title and black code with a border, instead of the pale colours that go with the backgrounds printers leave out. Pictures, quotes and code are kept on one page where they fit.

### Fixed

- With a high contrast theme, such as the ones in Windows, nothing on All posts showed which design and view were chosen.

## 2026-12-22, fifth round

This round is about getting from one post to the next one worth reading, and about testing the pages in a real browser. It was tried with 3,000 made-up posts, which build in about a second and a half.

### Added

- **"More like this"** under a post: up to three posts that share its topics or its more unusual words. It leaves out the older and newer post, which are linked below it, so it appears once there are enough posts. In the trial, adding one post changed 78 of the 3,000 pages.
- **The closest matches come first in a search.** All matches are still listed by year, but when there are more than six, the best six are shown above them. Words in the title count most, and whole words count more than parts.
- **The list of sections on phones.** It opens from a bar that stays at the top while you read. Before, only wide screens had it.
- **Editing to-do items.** Enter or leaving the field saves, Escape cancels.
- **Renaming a post without breaking its links.** `formerly: [my-old-name]` leaves a page at the old address that leads to the new one.
- **Tests in a real browser** for the to-do list, the All posts page and the bar of sections, which had none. They use the browser control built into Bun, so there is still nothing to install apart from Chrome, Chromium or Edge. Without one they are skipped, except on GitHub.

### Changed

- On phones, the design buttons on All posts are one row that slides sideways, so the posts start higher up.

### Fixed

- "Show all posts" did not clear the design in Chrome. The new tests found this.
- A search that matched inside a post could open it at a longer word, such as "catalogue" for "cat", when the word itself was there too.
- A post with a heading called "Content" had a link in its list of sections that went to the top of the page.

## 2026-12-22, fourth round

This round is about finding posts by what they are about, and finding your place inside a long one. It was tried with 3,000 made-up posts, which still build in under a second.

### Added

- **Topics.** `topics: [Food, Travel]` says what a post is about. All posts can be narrowed down to one topic, together with the search and the design, and the address can be shared like the others. Searching for a topic's name finds its posts too.
- **Links to similar posts.** Each post ends with a link to all posts on each of its topics, next to the one for its design.
- **A list of sections beside longer posts**, on wide screens, for posts with three headings or more. In browsers that support it, the section you are reading is marked. This is done in CSS, with no script.
- **"Show all posts"**, a button that clears the search and the filters.
- Topics are in the RSS feed as categories, once the site has an address.

### Changed

- The build stops if a topic is spelt in two ways, such as `Food` and `food`, and names both posts.
- `bun run new` adds an empty `topics` line to the post.
- The three starter posts have topics, and the one about writing a post explains them.
- The menu of topics follows the look of the site in browsers that allow it. The others show their own menu.

### Fixed

- The names on the design buttons sat at different heights, because each typeface leaves different room around its letters. They are centred now.

## 2026-12-22, third round

This round is about making each post look like itself, and about catching mistakes before they are published.

### Added

- **Colours for a single post.** `colours: ["#111111", "#f5f5f0", "#ff4b2b"]` sets the background, text and accent. They follow the post to every list it appears on. The build stops if the text would be hard to read.
- **A stylesheet for a single post.** `content/my-post.css` applies to the page of `my-post.md` and no other.
- **Two more designs**, for eight in total: `rose`, with winding ropes, and `cocoa`, with overlapping scales.
- **`bun run new "Title"`** starts a post as a draft, with the file name, date and design filled in.
- **Mistakes show in the browser** while `bun run dev` is running. Before, they were only in the terminal and the page stayed as it was.
- **A "page not found" page and a sitemap**, once the site's address is set in `site.json`.
- **Whole posts in the RSS feed**, not only their descriptions.
- `.nojekyll`, so GitHub Pages publishes the folder as it is. Otherwise it runs the posts through its own site builder, which can fail on posts that contain `{{` or `{%`.

### Changed

- The build stops at a setting it doesn't know, such as `desgin`.
- The build also checks links to a part of a page, such as `other-post.md#a-heading`.
- Pictures have their size written into the page, so the text doesn't jump when they load. Bun reads the sizes.
- Quotes are larger and in the colour of the post. They looked the same as headings.
- A post that names no design may get a different one than before. From now on, adding a design changes only the posts that move to it.
- `bun run dev` restarts itself when the build or the drawings change.

### Fixed

- `draft: yes` and `Draft: true` published the draft without a warning. The build now stops at both.
- Searches with a single letter in them, such as "a private window" or "it isn't", found nothing inside posts.
- The search said "No posts match" while it was still loading. It now says that it is searching, and says so if the search file doesn't load.
- Headings in the `citrus` design looked smeared, because the browser was thickening a typeface that is already bold.

## 2026-12-22, second round

This round is about finding your way around once there are thousands of posts. It was tried with 3,000 made-up ones.

### Added

- **All posts is now a wall of covers.** Every post shows its own drawing, colours and typeface. A switch goes back to the plain list, and the choice is remembered.
- **Search looks inside posts**, not only at titles. If the match is in the text, the post opens at that word in browsers that support it. The search file is downloaded only when someone starts searching. With 3,000 posts of about 500 words it is 0.9 MB compressed.
- **Links to each year**, and a button that opens a random post from the ones showing.
- **A link at the end of each post** to all posts in the same design.
- **"See all posts"** under the six on the home page, once there are more than six.
- **Links between posts by file name**, such as `[text](other-post.md)`.
- **The build checks links and pictures in posts.** It stops and names the post if one leads nowhere or to a draft.

### Changed

- Searches and design filters are part of the address, so a filtered page can be bookmarked or shared, and is still there when you go back.
- A cover on All posts grows into the post when you open it, and shrinks back when you return. Before, only the home page did this.
- Browsers that support it prepare a page while the pointer rests on its link, so it opens almost at once. This uses speculation rules and works once the site is online, not from a folder.
- Pictures in posts load as you scroll to them, and code blocks can be scrolled with the keyboard.
- `tools/designs.js` is now `shared.js`, because the All posts page draws the covers with the same code as the build.
- The `feed:start` and `feed:end` comments in `index.html` are now `head:start` and `head:end`.

### Fixed

- `bun run dev` no longer writes drafts into `posts/`. If it was stopped abruptly they stayed there and could be committed.
- The waves and rings had small kinks, easy to see on large covers. They are smooth now.
- Two posts in a row with the same design ran together into one block. There is a gap between them now.

## 2026-12-22

### Fixed

- Clicking a to-do item now checks it off. The script ran before the list existed and stopped with an error, so this never worked.
- The two starting items now have a remove button. They were missing it for the same reason.
- Pressing Add with an empty field no longer puts a message box in the way. The message appears under the field.
- Removed a stray `</ul>`, a repeated "My To Do List" heading and a typo in the intro ("effortlessy").

### Added

- **Blog posts.** Each Markdown file in `content/` becomes a page. A trial with 3,000 posts built in about half a second.
- **A design for every post.** There are six, each with its own colours, typeface and style of drawing. The drawing is generated from the post's file name, so no two posts share one.
- **A list of all posts**, grouped by year, with search by title and a filter by design.
- **Links to the older and newer post** at the end of each post.
- **Three starter posts** that explain how the blog works. Delete them from `content/` when you have your own.
- **Dark mode**, following the device's setting.
- **An RSS feed**, once the site's address is set in `site.json`.
- **A local server** (`bun run dev`) that shows drafts and reloads when you save.
- Tests, and a GitHub workflow that runs them on every push.
- A README and a site icon.

### Changed

- The home page has a new layout. The welcome message is on the page instead of in a pop-up.
- The to-do list is remembered between visits and stays in step across tabs. Enter adds an item, removing can be undone, and done items can be cleared together.
- The to-do list works with a keyboard and a screen reader. It uses real checkboxes and buttons.
- Moving from the list to a post animates the band into the post's cover, in browsers that support it. This is off for people who ask for less motion.
- `scripts.js` is gone. Its counter of Add presses moved into `todo.js` and keeps the same saved number.

### Technology

- The site uses what browsers now have built in: view transitions between pages, `light-dark()` and relative colours, CSS nesting and layers, `@starting-style` and `content-visibility`. No framework, and no web fonts to download.
- Bun does the rest with its built-in Markdown, YAML, server and test runner, so the project has no dependencies.
