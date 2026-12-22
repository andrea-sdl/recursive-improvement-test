# Changelog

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
