# Changelog

## Unreleased

### Blog

- Redesigned the homepage as Andrea’s Blog with a shorter introduction, responsive layout, and an original coastal illustration that changes from day to night.
- Added a light and dark mode switch. The browser remembers the selection when local storage is available.
- Removed the welcome popup, duplicate headings, and unused Add button click counter. Existing counter data is untouched.
- Kept the site self-contained. Open `index.html` directly without a build step or external dependencies.

### To-do list

- Fixed startup so the two original tasks can be checked, edited, and deleted as soon as the page loads.
- Saved task titles and completion states in the current browser, including an intentionally empty list. Added warnings for unreadable data and unavailable storage.
- Added task editing, progress, filters, and a way to clear completed tasks. Undo restores the latest deletion or cleared group in its original order until dismissal, another deletion, or reload.
- Replaced clickable text with labeled controls and forms. Added keyboard focus indicators, blank-title validation, and wrapping for long titles.

### Browser checks

Verified in headless Chrome 158 using `index.html` in a temporary browser profile.

1. Click **Redo the design**, then press Space. The count changes from 1 of 2 to 2 of 2 and back.
2. Enter spaces in the new task field and press Enter. The list stays unchanged. Type **New project** and press Enter. A third task appears.
3. Edit the new task and press Escape. Its name stays unchanged. Edit again, type **Revised**, and press Enter. Check the task, switch to dark mode, and reload. The title, theme, and 2 of 3 count persist.
4. Select **Active**, then **Completed**. The first view shows one task and the second shows two. Select **Clear completed**, then **Undo**. All three tasks return in their original order.
5. Delete the active task, clear completed tasks, and reload. The list stays empty.
6. Enter a title containing HTML. It displays as text. A 160-character unbroken title wraps without horizontal scrolling at 390 pixels.
7. Inspect the layout at phone, tablet, and desktop widths. The task controls and illustration fit the viewport, including the input prompt at 320 pixels.
