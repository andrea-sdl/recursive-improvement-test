# Changelog

## Unreleased

### Blog

- Added a day and night comparison to [One coast, two skies](two-skies.html). Drag across the original coastline or use the arrow keys to see the light change. Without JavaScript, both skies remain visible side by side.
- Added three interactive examples to [Saving an empty list](empty-list.html). The examples use the same code as the to-do list to load sample data. They never read or write your tasks.
- Kept the chosen theme in sync across tabs that share browser storage.
- Added two illustrated posts about the project, [One coast, two skies](two-skies.html) and [Saving an empty list](empty-list.html). Each has its own page, links to the other post and a route back to the list.
- Placed the latest posts beside the to-do list on wide screens. On smaller screens the sections stack, with **Posts** and **To-do list** links in the header.
- Added original moonlit bay and notebook illustrations. Reused the sunrise logo as the site icon.
- Updated the theme switch to follow the device’s color scheme until the reader chooses a theme. Each page applies the saved choice before loading its styles.
- Kept both posts readable with JavaScript disabled. The theme and task controls are hidden when scripting is off.
- Redesigned the homepage as Andrea’s Blog with a shorter introduction, responsive layout, and an original coastal illustration that changes from day to night.
- Added a light and dark mode switch. The browser remembers the selection when local storage is available.
- Removed the welcome popup, duplicate headings, and unused Add button click counter. Existing counter data is untouched.
- Kept the site self-contained. Open `index.html` directly without a build step or external dependencies.

### To-do list

- Added **Backups** below the list. **Download list** saves every task in order, including completed, filtered and unsaved tasks, to a local JSON file. The file stays on your device.
- Added a restore preview for JSON files up to 8 MiB. **Replace list** shows a warning for empty backups. You can undo a replacement until you change the list, dismiss the notice or reload. If another tab changes the list during preview, choose the file again.
- Protected unreadable saved data from accidental overwrites. You can download the original data and keep working in the current tab. Explicitly replacing unreadable data is permanent.
- Added counts to **All**, **Active** and **Completed**. Large lists show 100 matches at a time. **Show more tasks** moves keyboard focus to the first newly displayed task. **Clear completed** still applies to the whole list.
- Fixed a bug where adding a task in a second tab could erase changes from the first. Open tabs now pick up saved changes while keeping the current filter and new task draft.
- Protected open edits when another tab updates the list. The editor keeps the draft available to copy and disables **Save** until you reopen the task. If a save fails, a warning explains that the changes are still in the current tab.
- Fixed startup so the two original tasks can be checked, edited, and deleted as soon as the page loads.
- Saved task titles and completion states in the current browser, including an intentionally empty list. Added warnings for unreadable data and unavailable storage.
- Added task editing, progress, filters, and a way to clear completed tasks. Undo restores the latest deletion or cleared group in its original order until dismissal, another deletion, a list update from another tab, or reload.
- Replaced clickable text with labeled controls and forms. Added keyboard focus indicators, blank-title validation, and wrapping for long titles.

### Browser checks

Verified in headless Chrome 158 using `index.html` in a temporary browser profile.

#### Backups and recovery

1. Select **Active**, open **Backups** with Enter and choose **Download list**. The file contains both starter tasks. Press Escape, add a third task, then choose the downloaded file under **Restore from a backup**. **Cancel** keeps all three. **Replace list** restores the two starter tasks and focuses **Undo**. Press Enter to bring the third task back.
2. Choose a file containing `[]`, then choose a file with a blank task title. **Replace list** becomes disabled. Choose `[]` again, confirm the warning and reload. The list stays empty.
3. Preview a file in one tab and add a task in another. The first tab disables **Replace list** and shows the new task after Escape.
4. In a disposable profile, set `blog.tasks.v1` in local storage to `{broken`, reload and add a task. **Download unreadable data** returns the original text. **Backups** → **Download list** includes the new task. Restoring that download and reloading clears the warning and keeps the new task.
5. Fill the test profile’s local storage and try to replace the list with a larger backup. The dialog reports the save failure and keeps the previous list. A new task added in that tab still appears in the download.
6. Restore 302 tasks, half completed. **Show more tasks** reveals another 100 and focuses task 101. Select **Completed**, clear all 151 completed tasks, then undo and download. The file contains all 302 tasks.
7. Check the dialog and list at widths from 320 to 1440 pixels in light and dark modes. Long titles wrap and neither the page nor the dialog scrolls horizontally.

The [browser regression tests](tests/backups.spec.js) use Playwright and Chromium. With both available, run `playwright test tests/backups.spec.js`. The site still opens directly without installing anything.

#### Interactive posts

1. Open **One coast, two skies**. Drag the divider to the right with a mouse, then left with emulated touch. The daylight portion grows and shrinks. Focus the slider and press Home, Right Arrow and End. It shows 0%, 1% and 100% daylight.
2. Open **Saving an empty list**. Focus **First visit** and press Right Arrow twice. The example changes from the two starter tasks to **Write a post** and then **Your list is empty.** The browser still has no saved task list.
3. Check both posts at widths from 320 to 1440 pixels. Neither page scrolls horizontally. Disable JavaScript and follow the links between the posts. The static comparison stays visible, the sample controls disappear and both articles remain readable.

#### Two tabs

1. Open `index.html` twice in the same profile. Add **First task** in one tab and **Second task** in the other. Reload the first tab. Both tasks remain.
2. Select **Active** and type **First draft** without submitting. Add a task in the other tab. The new task appears in the filtered list and the draft stays in the input.
3. Edit **Redo the design** in both tabs. Save **Latest version** in the second tab. The first tab keeps its draft and disables **Save**. Press Escape. The list shows **Latest version**.
4. Delete a task, focus **Undo** and add a task in the other tab. The old undo notice closes and focus returns to the new task field. Switch the theme in the second tab. Both tabs change.
5. In a fresh profile, check **Redo the design** and select **Clear completed**. Reload the other tab. The list stays empty. Select **Undo** in the first tab. Both show 2 of 2 done.

#### Reading and navigation

1. With no saved theme, emulate a dark color scheme and reload. Switch the device to light. The page follows both changes. Select dark mode, then change the device setting again. The page stays dark.
2. At 390 pixels, select **To-do list**, press Tab, type **Write a post** and press Enter. The counter shows 1 of 3 done.
3. Select **Posts**, press Tab and then Enter. **One coast, two skies** opens in dark mode. Follow the footer link to **Saving an empty list**, select light mode and follow **To-do list**. The homepage opens in light mode with all three tasks.
4. Open the second post by clicking the notebook illustration. Choose **All posts**. The browser returns to `index.html#posts`.
5. Disable JavaScript and reopen `index.html`. Follow both post links and return via **All posts**. Both articles remain readable. The task section displays a message in place of its controls.
6. Check a 160-character task title at widths from 320 to 1920 pixels. The page fits without horizontal scrolling. At 360 and 375 pixels, both navigation links fit on one line.

#### To-do list

Start with a fresh browser profile.

1. Click **Redo the design**, then press Space. The count changes from 1 of 2 to 2 of 2 and back.
2. Enter spaces in the new task field and press Enter. The list stays unchanged. Type **New project** and press Enter. A third task appears.
3. Edit the new task and press Escape. Its name stays unchanged. Edit again, type **Revised**, and press Enter. Check the task, switch to dark mode, and reload. The title, theme, and 2 of 3 count persist.
4. Select **Active**, then **Completed**. The first view shows one task and the second shows two. Select **Clear completed**, then **Undo**. All three tasks return in their original order.
5. Delete the active task, clear completed tasks, and reload. The list stays empty.
6. Enter a title containing HTML. It displays as text. A 160-character unbroken title wraps without horizontal scrolling at 390 pixels.
7. Inspect the layout at phone, tablet, and desktop widths. The task controls and illustration fit the viewport, including the input prompt at 320 pixels.
