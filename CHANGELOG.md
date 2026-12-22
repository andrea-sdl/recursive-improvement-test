# Changelog

## Unreleased

### Blog

- Added **Search posts** beside **Latest posts**. Search titles, topics and summaries together. For example, `cafe accent` finds [Finding café](finding-cafe.html). Escape clears the search and returns focus to the search button. Task searches and drafts stay in place.
- Added a bookmark ribbon to each preview and a **Bookmark** button on every article. Select **Bookmarks** on the homepage to search just the posts you kept. Bookmarks stay in browser storage, separate from tasks and backups. Tabs that share storage pick up changes automatically. If saving fails, the button keeps its previous state and a warning appears.
- Added [Where did the 31st go?](short-month.html) with an original illustration of a desk calendar and a bowl of oranges. Pick a January date and switch between 2027 and 2028 to see how February affects the trip to March. The example uses the to-do calendar’s date calculation without reading or changing your tasks.
- Added [The space after the dash](dash.html) with an original mountain lake illustration. Edit a packing list to see why the dash in `-5 °C` survives a paste. The example uses the same preview as the to-do list and leaves saved tasks alone.
- Added [Midnight comes twice](midnight.html) with an original clock tower illustration. Move the clocks through New Year’s Eve to see a January 1 task come due in Rome and Los Angeles. The example uses the list’s date rules and leaves your saved tasks alone.
- Added [Finding café](finding-cafe.html) with an original seaside café illustration. Try different spellings on three sample titles to compare exact text with the to-do list’s search. The example uses the same matching code as the list and leaves personal tasks alone.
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

- Added **On selected days** to **Repeat**. Monday through Friday start selected. Pick any combination of days, including weekends. The first task falls on the first selected day on or after **Start date**. The preview shows each weekday and date.
- Every repeat schedule can now end **After** a number of tasks or **By** a date. A matching end date counts. If fewer than 2 or more than 100 tasks match, the form keeps your draft and adds nothing. Switching between the two options keeps both entries until you add the tasks or clear the date.
- Added **Repeat** under **Set due date**. Choose daily, weekly, every two weeks, monthly or yearly and preview all dates before adding 2 to 100 tasks. **Total tasks** includes the first date. Each task can be edited or completed separately. **Undo** removes the whole group until the next list change, dismissal or reload.
- Monthly and yearly schedules use the last day of a shorter month when needed, then return to the original day when it fits. A series starting on February 29 returns to February 29 in the next leap year. If any date would fall after year 9999, the form keeps the draft and adds nothing.
- Added **Week** to **Calendar**. See unfinished tasks from Monday through Sunday in date order, including weeks that cross months or years. Search, **Plan tasks**, **Export checklist** and **Calendar file** cover the whole week, even beyond the first 100 matches.
- In **Week**, use the arrows beside the date range or press Page Up and Page Down on a date to move by a week. **Previous deadline** and **Next deadline** jump outside the displayed week. Pick a day for **Add for**, or switch back to **Day** to see just that day’s tasks.
- Added **Calendar file** to **Export checklist** when the current view has active tasks with due dates. Review events in date order and choose **Save .ics** to download `deadlines.ics`. The file includes all matching deadlines, even beyond the first 100. Tasks with the same date keep their list order.
- Each task becomes an all-day event marked as free. The file keeps the date you chose, including leap days. It’s a one-time copy. Later edits won’t sync and importing again can create duplicates.
- Added **Pick tasks** to **Backups**. Choose a JSON backup, search for missing tasks and use **Add selected** to append them in file order. Selections stay checked across searches. **Select matches** includes results beyond the first 100 rows. **Undo** removes the group in one step.
- Recovery compares the whole list by exact title and due date. It matches identical copies first, then keeps your current completion state for remaining matches. If your list has one copy and the backup has two, you can recover the extra copy. A different date or spelling counts as a separate task.
- Changing files or receiving a newer list from another tab clears the selection. If saving fails, the current list and selection stay intact. **Full restore** still replaces the entire list and is the only option when saved data is unreadable.
- Added **Shift dates** to **Plan tasks** when the current view includes active tasks with deadlines. Move selected tasks earlier or later by the same number of days. Each row previews the old and new dates. Completed and undated tasks stay unchanged.
- **Move dates** requires a positive whole number of days. If any selected deadline would fall outside years 1 through 9999, the entire move is blocked, even when the task is beyond the first 100 rows. **Undo** restores the group in one step.
- Added **Plan tasks** between **Search tasks** and **Export checklist**. Pick unfinished tasks from the current view and set one due date for the group. **Select all** includes matches beyond the first 100. Press Tab from **Select all** to skip straight to the date controls.
- Choose **No date** and **Remove dates** to clear deadlines. Leaving the field blank keeps existing dates safe. Changes preserve task order, search and the new task draft. **Undo** restores the previous list until the next list change, dismissal or reload. If another tab updates the list during selection, reopen the planner before applying changes.
- **Paste list** now opens UTF-8 `.txt` and `.md` checklists up to 1 MiB on your device. If you’ve already typed some lines, **Append file** adds the file below them. Review the preview before choosing **Add to list**. **Undo** removes the whole group.
- Turn on **Read dates** to import `Visit Café Luna (due 2028-02-29)` as **Visit Café Luna** with an editable deadline. The preview counts due dates across all lines and highlights them in the first five. Invalid dates and lines consisting only of a date stay as text. The option is off by default so ordinary pastes keep their titles.
- Added **Previous deadline** and **Next deadline** to **Calendar**. Each button shows the date it will take you to. They skip empty days and completed tasks, follow your search and move keyboard focus to the selected day.
- Fixed month navigation losing the 31st after a short month. From January 31, use **Next month** or Page Down twice to reach March 31. Picking a different day resets the day the calendar remembers. Browsing leaves due dates and drafts unchanged.
- Added **Calendar** beside **Due** and **Upcoming** for lists with dates. It opens on the next active deadline, or the most recent overdue day. Dots mark days with unfinished tasks. Search narrows the dots and the list, and **Export checklist** includes every match for the selected day.
- Use the arrow keys to move by day or week, Page Up and Page Down to change months, and **Today** to return to the local date. The selected day stays put at midnight. **Add for** fills in the date and focuses your draft. You can still change the date before submitting.
- Added **Export checklist** beside **Search tasks**. Copy the current results, save them as `checklist.txt`, or print a checklist with boxes to tick. The preview includes every match in view order, even beyond the first 100 tasks. If the list changes while you review it, a notice tells you how to refresh the preview.
- Copied and downloaded checklists use `- [ ]` and `- [x]` so **Paste list** can read them. Leave **Include due dates as text** on to transfer dates. Use **Backups** for an exact copy of the full list. If the browser blocks copying, the preview selects the text for manual copying.
- Added **Paste list** beside **Backups**. Type or paste one task per line, review the first five and the completion count, then choose **Add to list**. Pasting several lines into an empty **New task** field also opens the preview when the date controls are closed.
- The preview recognizes bullets and Markdown checkboxes such as `- [x]` and `- [ ]`. Turn off **Read bullets and checkboxes** to keep those characters. Blank lines are skipped and repeated titles stay in order.
- Adding a list returns to **All** and keeps any single-task draft and date. **Undo** removes the whole pasted group until the next list change, dismissal or reload.
- Added **Upcoming** next to **Due** for lists with dates. It shows unfinished tasks due after today, soonest first. Search narrows both counts. Tasks with the same deadline keep their original order, and switching views leaves backups unchanged.
- At local midnight, tasks due today move from **Upcoming** to **Due**. Keyboard focus stays on the same task and control if they remain visible.
- Added optional due dates. Select the calendar in **New task** to pick a day or use **Today** or **Tomorrow**. Open **Edit task** to change or clear a date. Undated tasks still take just a title and Enter.
- Added **Due** when the list has dates. It shows unfinished tasks due today or earlier, oldest first, and works with search. **All** and downloads keep the original order. Labels and counts update at local midnight.
- Kept existing lists and backups compatible. Dated tasks include a `due` field in `YYYY-MM-DD` format. Restore previews show the calendar date. Invalid dates such as `2027-02-29` block replacement.
- Fixed a lost edit when reloading immediately after **Save**. Edits now save when the form is submitted.
- Added **Search tasks** beside the filters. Search covers the entire list, including tasks beyond the first 100. Typing `cafe` finds `Café` without changing the saved spelling. Press Escape in the field to close search and return to the search button.
- Filter counts reflect the search. Progress and backups still cover the whole list. **Clear completed matches** removes only completed results, including matches beyond the current batch. It’s disabled while searching **Active** tasks. Adding a task, restoring a backup or choosing **Undo** closes search.
- Made **Show more tasks** reuse the current results and **Undo** restore deleted groups in one pass. Narrow cards stack each count under its filter so there’s room for the search button.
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

### Calendar verification

The month calculation passed 292,194 forward and backward round trips from 1900 through 2299. The deadline lookup passed 192 selections covering dates in different orders, gaps and empty results. Local links and assets resolved on all seven pages. The [new illustration](oranges.svg) was rendered and inspected.

All 14 [calendar checks](tests/dates.spec.js) passed in headless Chromium 161, including the previously blocked month navigation, deadline jumps and interactive post checks. At 390 pixels, adding deadlines for January 31 and March 8, 2029, then pressing Page Down twice from January 31 showed February 28 and March 31. **Previous deadline** selected March 8.

Run `playwright test tests/dates.spec.js tests/checklist.spec.js tests/search.spec.js` with Chromium available.

### Browser checks

#### Selected days and end dates

Opened `index.html` directly in Chromium 160. All 48 checks in the [repeat](tests/repeat.spec.js), date, planner, paste and checklist files passed, each in a fresh browser with `--single-process` and `--no-zygote`. Inspected light and dark screenshots at 320, 390 and 1280 pixels. Both end options fit without horizontal scrolling.

1. Follow **To-do list**, type `Piano practice`, press Enter on **Set due date** and enter February 26, 2028. Choose **Repeat** → **On selected days**. Press Space on Tuesday and Thursday to leave Monday, Wednesday and Friday selected.
2. Choose **Ends** → **By** and enter March 15, 2028. The preview skipped the opening weekend and showed February 28 and March 1, 3, 6, 8, 10, 13 and 15.
3. Press Enter in **End date**. The count changed to **1 of 10 done** and focus moved to **Undo**. Choose **Export checklist** → **Calendar file** → **Save .ics**. The eight event dates in `deadlines.ics` matched the preview.
4. Press Escape, choose **Undo** and reload. Only **Redo the design** and **Work on the blog** remained.

#### Repeating tasks

Opened `index.html` directly in Chromium 160 and inspected screenshots at 320, 390 and 1280 pixels across light and dark modes. All 44 checks in the [repeat](tests/repeat.spec.js), date, paste, planner and checklist files passed. Each ran in a fresh browser with `--single-process` and `--no-zygote`.

1. At 390 pixels in dark mode, follow **To-do list**, enter `Review budget`, press Enter on **Set due date**, enter January 31, 2028 and choose **Monthly**. The preview shows January 31, February 29, March 31 and April 30.
2. From **Total tasks**, press Tab twice, then Enter on **Add 4 tasks**. The list shows four new tasks and focus moves to **Undo**.
3. Choose **Export checklist** → **Calendar file** → **Save .ics**. Close the dialog, then choose **Backups** → **Download list**. The calendar contains four all-day events. The JSON file contains both original tasks and four new tasks with the previewed dates.
4. Close **Backups**, choose **Undo** and reload. Only the two original tasks remain.

#### Planning a week

Opened `index.html` directly in Chromium 160. All 33 checks in the date, checklist, planner and search files passed. Each ran in a fresh browser with `--single-process` and `--no-zygote`. The [week checks](tests/dates.spec.js) include a 102-task search across New Year’s Day and both ends of the supported date range.

1. Choose **Paste list**, enable **Read dates**, add these lines and dismiss the undo notice.

   ```text
   Post photos (due 2028-03-05)
   Catch ferry (due 2028-02-29)
   Pack lunch (due 2028-02-28)
   Café Luna (due 2028-02-29)
   Book room (due 2028-03-06)
   Midnight swim (due 2029-12-31)
   New year walk (due 2030-01-01)
   - [x] Get tickets (due 2028-03-01)
   ```

2. Type `Draft` in **New task**. Open **Calendar** with Enter. On **Day**, press Right Arrow to select **Week**. February 28 through March 5 showed **Pack lunch**, **Catch ferry**, **Café Luna** and **Post photos** in that order.
3. Choose March 1 and **Add for Mar 1**. The draft kept its title and gained the date. Clear the draft date and open **Export checklist**. The four lines matched the list. **Calendar file** showed four all-day events for the same week.
4. Press Escape, then Enter on **Next week**. Only **Book room** appeared. Choose **Next deadline** to reach December 31, 2029. Both **Midnight swim** and **New year walk** appeared. **Previous week** showed an empty week.
5. Inspected light and dark screenshots at widths of 1366, 390 and 320 pixels. The year range wrapped at 320 pixels, and the calendar controls fit without horizontal scrolling.

#### Exporting deadlines

Opened `index.html` directly in Chromium 161 with the browser time zone set to Los Angeles. The [export checks](tests/checklist.spec.js) cover filtered lists, duplicate tasks, long Unicode titles and changes in another tab.

1. Choose **Paste list**, enable **Read dates** and add these lines.

   ```text
   Catch the ferry (due 2028-03-02)
   Book Café Luna (due 2028-02-29)
   Pack lunch
   - [x] Get tickets (due 2028-02-28)
   Check the tide (due 2028-03-02)
   ```

2. Type `Draft` in **New task**. Open **Export checklist** with Enter. From **Copy**, press Shift+Tab five times to reach **Checklist**, then Right Arrow to select **Calendar file**. The preview showed the café on February 29, then the ferry and tide on March 2.
3. Press Tab twice and Enter on **Save .ics**. The downloaded file contained those three dates and titles in preview order. Escape returned focus to **Export checklist** and kept the draft. No calendar account was used.
4. Inspected light and dark screenshots at 320, 390 and 1366 pixels. At 320 × 568 pixels with 105 events, changing the list in another tab left the warning and save button visible together. **Show more events** moved focus to event 101.

#### Recovering individual tasks

Opened `index.html` directly in Chromium 161. All 35 checks in the backup, planner, date, search and checklist files passed. Each ran in a fresh browser with `--single-process` and `--no-zygote`. The [backup checks](tests/backups.spec.js) cover repeated titles, filtered lists, selection across batches, unreadable data and changes in another tab.

1. Add **Visit Café Luna** due February 29, 2028 and check it off. Choose **Backups** → **Download list**. Press Escape, delete the café task, add **New plans** and type `Draft` without submitting it.
2. Open **Backups**, choose the downloaded file and press Right Arrow on **Full restore**. Tab to search and type `cafe`. Press Tab and Space to select the one match. Press Tab and Enter on **Skip to actions**, then Enter on **Add selected**. The completed café task returns with its date, after **New plans**. The draft stays in the field. Press Enter on **Undo** and reload. **New plans** remains and the café task is gone.
3. In a disposable profile with full local storage, select **Send invitations** and choose **Add selected**. A save warning appears. The saved list stays unchanged and the selection remains checked. Free space, retry and reload. The task appears once at the end.
4. Inspected light and dark screenshots at widths of 320, 390 and 1366 pixels. A 160-character title wrapped inside the picker. Both action buttons fit at 320 × 568 pixels with 105 tasks selected.

#### Moving several deadlines

Opened `index.html` directly in headless Chromium 161. Ran the [planner](tests/planner.spec.js) and [calendar](tests/dates.spec.js) checks in separate browser processes with `--single-process` and `--no-zygote` because the sandbox blocked Chromium’s usual startup.

1. Choose **Paste list**, enable **Read dates** and add the following four lines.

   ```text
   Book a table (due 2028-02-28)
   Meet friends (due 2028-03-01)
   Order the cake
   - [x] Send invitations (due 2028-02-25)
   ```

2. Type `Draft` in **New task**. Open **Plan tasks** with Enter. Press Shift+Tab, Right Arrow, Tab and Space to switch to **Shift dates** and select both dated tasks. The preview shows February 29 and March 2.
3. Press Tab and Enter on **Skip to days**. Enter `2`, choose **Earlier** and press Enter on **Move dates**. The deadlines move to February 26 and 28. The draft, cake and invitations stay unchanged. Choose **Undo** and reload. The original deadlines return.
4. In dark mode, include a task due `9999-12-31`, choose **Shift dates** and **Select all**. With **1** day **Later**, the warning and disabled **Move dates** button fit at 320 × 568 pixels. Checked light and dark screenshots and a 160-character title at widths from 320 to 1440 pixels.

#### Planning several tasks

Opened `index.html` directly in headless Chromium 161. The [planner checks](tests/planner.spec.js) cover selection across batches, calendar scope, cancellation, undo and changes from another tab.

1. Use **Paste list** with **Read dates** on. Include `Visit Café Luna (due 2028-02-29)`, `Sketch café`, `- [x] Café review` and `Send invitations to the opening at the café (due 2028-03-01)` on separate lines. Search tasks for `cafe` and type `Draft` in **New task**. Open **Plan tasks** with Enter, press Space on **Select all**, then choose **Tomorrow** and **Apply date**. Three tasks show **Due tomorrow**. The completed review and draft stay unchanged. Press Enter on **Undo** and reload. The two original dates return and the sketch stays undated.
2. Select all in a list with two dated and two undated tasks. Press Tab and Enter on **Skip to due date**. Focus moves to the date field. Choose **No date**, then **Remove dates**. The notice reports two updates and all four tasks are undated after reload.
3. Inspected light and dark screenshots and checked widths from 320 to 1440 pixels. A 160-character title wrapped without horizontal scrolling. The planner and its actions fit at 320 × 568 pixels.

#### Opening saved checklists

Opened `index.html` directly in headless Chromium 161.

1. Add **Visit Café Luna** for February 29, 2028. Choose **Export checklist** and **Save .txt**. Press Escape, choose **Paste list**, then press Enter on **Open file** and select the download. Press Space on **Read dates**. The preview shows three tasks, one completed and one with a due date.
2. Choose **Add to list**. The new café task has a February 29 deadline. Choose **Undo** and reload. The original three tasks remain.
3. In dark mode, type `Draft` and `Check the tide (due 2027-02-29)` on separate lines, then choose **Append file** and select the same download. With **Read dates** on, the invalid date stays in the title. The five preview rows and both action buttons fit at 320 × 568 pixels.

#### Finding and bookmarking posts

Opened `index.html` directly in headless Chromium 161. The [post checks](tests/posts.spec.js), task search, calendar and backup checks passed. Each check ran in a fresh browser with `--single-process --no-zygote` to fit the macOS sandbox.

1. Type **My draft** in **New task**. Open **Search posts** with Enter and type `CAFE accent`. Only **Finding café** appears. Press Space on its bookmark, select **Bookmarks** and press Escape in the search field. The post stays visible, focus returns to **Search posts** and the draft is unchanged.
2. Open **Finding café**, remove its bookmark and follow **All posts**. The count returns to zero. Open each of the six articles, press Space on **Bookmark** and follow **All posts**. The count increases once per article. With **Bookmarks** on, searching for `development` shows five of the six posts.
3. Checked the homepage in light and dark mode. The post controls fit on one line from 320 to 1440 pixels at the widths tested. All six articles fit without horizontal scrolling at 320, 390, 768 and 1280 pixels.

The following checks originally ran in headless Chrome 158 using `index.html` in a temporary browser profile.

#### Exporting a checklist

1. Add **Sketch Café Luna** for **Tomorrow**. Type **Personal draft** without submitting. Press Enter on **Export checklist** and then **Copy**. The clipboard contains both starter tasks and the café task with its date. The draft stays in the input. Escape returns focus to **Export checklist**.
2. Restore the 104 tasks from the [checklist test](tests/checklist.spec.js). Choose **Upcoming 103**, search for `cafe` and open **Export checklist**. The preview shows 102 matches, with the March 1 task first. Turn off **Include due dates as text** and choose **Save .txt**. The file matches the undated preview. Escape and **Undo** bring back the starter list.
3. With the same filter and dates included, print to an A4 PDF. All 102 matches appear across five pages. The unrelated task, completed task, unsent draft and blog posts stay out of the PDF.
4. Open the dialog at 320, 390, 1024 and 1366 pixels. It fits without horizontal scrolling. With JavaScript disabled at 320 pixels, the export controls stay hidden and all five post links remain visible.

#### Pasting a list

1. Choose **Paste list**. Enter `- [x] Buy tickets`, `- [ ] Check the tide` and `• Pack lunch` on separate lines. Copy all three lines, press Escape and paste into the empty **New task** field. The preview reopens with **1 of 3 done**.
2. Press Enter on **Add to list**. The starter list now shows **2 of 5 done**. **Undo** has focus. Press Enter again and reload. Only **Redo the design** and **Work on the blog** remain.
3. Follow **Midnight comes twice** to **The space after the dash**. Insert a space before the 5. The preview changes to `5 °C sleeping bag`. Turn off **Read bullets and checkboxes** with Space and the dash returns. **All posts** takes you back to the unchanged list.
4. Check the dialog at 320, 390, 1024 and 1366 pixels. It fits without horizontal scrolling. With JavaScript off at 320 pixels, the example and paste button stay hidden and the article and return link still work.

The [paste tests](tests/paste.spec.js) also cover a single line, literal text, a 102-task paste, a dated draft and a change from another tab during preview.

#### Upcoming and the midnight post

1. Add **Post the sketch** for January 3, 2030, **Call Anna** for **Today** and **Sketch by the pier** for **Tomorrow**. Press Enter on **Upcoming 2**. The pier sketch appears first, followed by the January 3 task. **Due** shows a count of one.
2. With the browser clock set to February 29, 2028 at 23:58, restore 100 tasks for March 2 followed by one for March 1. Select **Upcoming 101**. The March 1 task appears first. Focus **Show more tasks** and advance the clock 125 seconds. The button disappears, focus moves to the first remaining checkbox and **Due 1** shows the March 1 task.
3. Open **Finding café** and follow **Midnight comes twice**. Press Left Arrow on the slider. Both cities show **Upcoming**. Press Right Arrow once and only Rome shows **Due**. Nine more steps bring Los Angeles to midnight and both show **Due**.
4. Inspect the date filters and clocks at 320, 390 and 1366 pixels. Both fit in light or dark mode. With JavaScript disabled, the article remains readable, the clocks stay hidden and **All posts** returns to the homepage.

#### Due dates

1. Enter **Post a new sketch**, press Enter on **Set due date**, choose **Tomorrow** and click **Add task**. The row shows **Due tomorrow** and the date field closes. Open the calendar again, choose **Tomorrow** and press Enter on **Clear date**. Focus returns to the calendar.
2. Edit **Redo the design**, choose a past date and save. Add **Book Café Luna** with **Today** and select **Due**. The overdue task appears first, followed by the café task. The future and completed tasks stay out of view.
3. In two tabs, edit **Redo the design**. Choose **Tomorrow** in the first tab and save **Today** in the second. The first tab retains the draft and disables **Save**. Press Escape to see **Due today**. Select **Due** and press Space on the task. The list shows **You’re caught up for today.** Select **All**, **Clear completed** and **Undo**, then reload. Both tasks return with the saved date intact.
4. Inspect the list at 320, 390, 1024 and 1366 pixels. The page fits without horizontal scrolling. At 320 pixels in dark mode, the three date shortcuts fit on one line in the editor.

The [date tests](tests/dates.spec.js) also check leap day and midnight in Los Angeles, immediate reload after saving, backup validation and sorting across batches. All 17 date, search and backup tests passed, each in a fresh single-process Chrome instance.

#### Search and the café post

1. Add **Book Café Luna**, type an unsent draft and open **Search tasks** with Enter. Search for `CAFE`, select **Active** and press Space on the task. The result count drops to zero and focus returns to search. Select **Completed** to see the original spelling. Press Escape in the field. Both completed tasks appear and the draft remains.
2. Search for `cafe` in a fresh tab. Add **Café Luna** in a second tab. The first tab changes from zero matches to one. Edit the title to **Luna** in the first tab. Focus returns to the search field and the second tab shows **Luna**.
3. Restore the 205 tasks from the [search test](tests/search.spec.js). Search for `café 204` to find the last task, then `cafe` to find 103. **Download list** includes all 205. Search for `caf` and choose **Clear completed matches**. The list retains one active match and 102 unrelated completed tasks. Add **Keep me**, choose **Undo** and reload. All 205 original tasks return in order with **Keep me** last.
4. Open **Saving an empty list** and follow **Finding café**. Type `CAFÉ` in the sample field. Exact text finds zero titles and task search finds two. With JavaScript off, the example stays hidden and **All posts** still returns to the homepage.
5. Inspect the search controls and post at 320, 390 and 1366 pixels in light or dark mode. At 320 pixels, the search button fits beside the filters even with 250 tasks.

#### Backups and recovery

1. Select **Active**, open **Backups** with Enter and choose **Download list**. The file contains both starter tasks. Press Escape, add a third task, then choose the downloaded file under **Restore from a backup**. **Cancel** keeps all three. **Replace list** restores the two starter tasks and focuses **Undo**. Press Enter to bring the third task back.
2. Choose a file containing `[]`, then choose a file with a blank task title. **Replace list** becomes disabled. Choose `[]` again, confirm the warning and reload. The list stays empty.
3. Preview a file in one tab and add a task in another. The first tab disables **Replace list** and shows the new task after Escape.
4. In a disposable profile, set `blog.tasks.v1` in local storage to `{broken`, reload and add a task. **Download unreadable data** returns the original text. **Backups** → **Download list** includes the new task. Restoring that download and reloading clears the warning and keeps the new task.
5. Fill the test profile’s local storage and try to replace the list with a larger backup. The dialog reports the save failure and keeps the previous list. A new task added in that tab still appears in the download.
6. Restore 302 tasks, half completed. **Show more tasks** reveals another 100 and focuses task 101. Select **Completed**, clear all 151 completed tasks, then undo and download. The file contains all 302 tasks.
7. Check the dialog and list at widths from 320 to 1440 pixels in light and dark modes. Long titles wrap and neither the page nor the dialog scrolls horizontally.

The [backup tests](tests/backups.spec.js) and [search tests](tests/search.spec.js) use Playwright and Chromium. With both available, run `playwright test tests/backups.spec.js tests/search.spec.js`. The site still opens directly without installing anything.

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
3. Select **Posts**, press Tab three times to move past **Bookmarks** and **Search posts**, then press Enter. **One coast, two skies** opens in dark mode. Follow the footer link to **Saving an empty list**, select light mode and follow **To-do list**. The homepage opens in light mode with all three tasks.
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
