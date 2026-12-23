const { test, expect } = require('playwright/test');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.use({ timezoneId: 'America/Los_Angeles' });

test.beforeEach(async ({ page }) => {
  // It is already March 1 in UTC, but still February 29 in Los Angeles.
  await page.clock.install({ time: new Date('2028-03-01T07:58:00Z') });
  await page.goto(home);
});

async function addTask(page, title, date) {
  await page.getByLabel('New task').fill(title);
  await page.getByRole('button', { name: 'Set due date' }).press('Enter');
  const field = page.locator('#new-date').getByLabel('Due date', { exact: true });
  await expect(field).toBeFocused();
  if (date === 'Today' || date === 'Tomorrow') {
    await page.getByRole('button', { name: date }).press('Enter');
  } else {
    await field.fill(date);
  }
  await page.getByRole('button', { name: 'Add task' }).press('Enter');
}

test('dates are optional and clearing a date only takes effect on Save', async ({ page }) => {
  await addTask(page, 'Meet at the pier', 'Today');
  await page.getByLabel('New task').fill('Undated');
  await page.keyboard.press('Enter');
  await page.reload();
  const dates = page.locator('#list time:visible');
  await expect(dates).toHaveText(['Due today']);
  await expect(dates).toHaveAttribute('datetime', '2028-02-29');

  const edit = page.getByRole('button', { name: 'Edit Meet at the pier' });
  await edit.click();
  await page.getByRole('button', { name: 'Clear date' }).click();
  await page.keyboard.press('Escape');
  await expect(dates).toHaveText(['Due today']);
  await edit.click();
  await page.getByRole('button', { name: 'Clear date' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(edit).toBeFocused();
  await page.reload();
  await expect(dates).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Due / })).toBeHidden();
});

test('Due combines with search and rolls forward at local midnight', async ({ page }) => {
  await addTask(page, 'Café visit', 'Tomorrow');
  await addTask(page, 'Sketch', 'Today');
  await page.getByRole('button', { name: 'Due 1' }).click();
  const titles = page.locator('.task-text span');
  await expect(titles).toHaveText(['Sketch']);
  await page.getByRole('checkbox').focus();
  await page.clock.fastForward(125000);
  await expect(titles).toHaveText(['Sketch', 'Café visit']);
  await expect(page.locator('#list time')).toHaveText(['Overdue · Feb 29, 2028', 'Due today']);
  await expect(page.getByRole('checkbox', { name: /Sketch/ })).toBeFocused();
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('cafe');
  await expect(titles).toHaveText(['Café visit']);
  await page.getByRole('checkbox').press('Space');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Due 0' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(titles).toHaveText(['Sketch']);
  await page.getByRole('button', { name: 'All 4' }).click();
  await expect(titles).toHaveText(['Redo the design', 'Work on the blog', 'Café visit', 'Sketch']);
});

test('an edit spanning midnight keeps its draft and updates other tabs', async ({ page, context }) => {
  await addTask(page, 'Sketch', 'Tomorrow');
  const other = await context.newPage();
  await other.goto(home);
  await page.getByRole('button', { name: 'Edit Sketch' }).click();
  await page.getByLabel('Task title', { exact: true }).fill('Watercolor');
  await page.clock.fastForward(125000);
  await page.getByRole('button', { name: 'Tomorrow' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(other.getByRole('checkbox', { name: /Watercolor/ })).toBeVisible();
  await expect(other.locator('time:visible')).toHaveAttribute('datetime', '2028-03-02');
  await expect(page.locator('time:visible')).toHaveText('Due tomorrow');
});

test('backups round-trip dates and reject impossible calendar days', async ({ page }) => {
  await addTask(page, 'Sketch', 'Today');
  await page.getByRole('button', { name: 'Backups' }).click();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download list' }).click();
  const file = await (await pending).path();
  const saved = JSON.parse(await readFile(file, 'utf8'));
  expect(saved[0]).toEqual({ title: 'Redo the design', done: false });
  expect(saved[2]).toEqual({ title: 'Sketch', done: false, due: '2028-02-29' });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Delete Sketch' }).click();
  await page.getByRole('button', { name: 'Backups' }).click();
  const upload = page.getByLabel('Restore from a backup');
  await upload.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ title: 'Sketch', done: false, due: '2027-02-29' }]))
  });
  const replace = page.getByRole('button', { name: 'Replace list' });
  await expect(replace).toBeDisabled();
  await expect(page.getByRole('alert')).toBeVisible();
  await upload.setInputFiles(file);
  await expect(page.locator('#sample')).toContainText('Sketch · Due Feb 29, 2028');
  await replace.click();
  await page.reload();
  await expect(page.locator('time:visible')).toHaveAttribute('datetime', '2028-02-29');
});

test('Due sorts the full list and undo restores the saved order', async ({ page }) => {
  const tasks = Array.from({ length: 101 }, (_, index) => ({
    title: `Sketch ${index}`,
    done: false,
    due: '2028-02-29'
  }));
  tasks[100].due = '2028-02-01';
  await page.getByRole('button', { name: 'Backups' }).click();
  await page.getByLabel('Restore from a backup').setInputFiles({
    name: 'tasks.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(tasks))
  });
  await page.getByRole('button', { name: 'Replace list' }).click();
  await page.getByRole('button', { name: 'Due 101' }).click();
  const first = page.getByRole('checkbox').first();
  await expect(first).toHaveAccessibleName('Sketch 100');
  await expect(first).toHaveAccessibleDescription('Overdue · Feb 1, 2028');
  await page.getByRole('button', { name: 'Delete Sketch 100' }).click();
  await expect(first).toHaveAccessibleName('Sketch 0');
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Show more tasks' }).click();
  await expect(page.getByRole('checkbox').last()).toHaveAccessibleName('Sketch 100');
  await expect(page.getByRole('checkbox').last()).toHaveAccessibleDescription('Overdue · Feb 1, 2028');
});

test('Upcoming keeps future tasks in date order and follows edits and search', async ({ page }) => {
  await addTask(page, 'Café visit', '2028-03-05');
  await addTask(page, 'Send postcard', 'Today');
  await page.getByRole('button', { name: 'Upcoming 1' }).press('Enter');
  await addTask(page, 'Call café', 'Tomorrow');
  await addTask(page, 'Sketch', 'Tomorrow');

  const titles = page.locator('.task-text span');
  await expect(titles).toHaveText(['Call café', 'Sketch', 'Café visit']);
  await expect(page.getByRole('button', { name: 'Upcoming 3' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Clear completed')).toBeHidden();
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('cafe');
  await expect(titles).toHaveText(['Call café', 'Café visit']);
  await page.getByRole('checkbox', { name: 'Call café' }).press('Space');
  await expect(titles).toHaveText(['Café visit']);
  await page.getByRole('button', { name: 'Edit Café visit' }).click();
  await page.getByRole('button', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Upcoming 0' })).toBeVisible();
  await page.getByRole('button', { name: 'Due 1' }).click();
  await expect(titles).toHaveText(['Café visit']);
  await page.reload();
  await expect(titles).toHaveText(['Redo the design', 'Work on the blog', 'Café visit', 'Send postcard', 'Call café', 'Sketch']);
});

test('midnight transfers upcoming tasks to Due without moving focus to a different task', async ({ page }) => {
  await addTask(page, 'Call', 'Tomorrow');
  await addTask(page, 'First sketch', '2028-03-02');
  await addTask(page, 'Second sketch', '2028-03-02');
  await page.getByRole('button', { name: 'Upcoming 3' }).click();
  const edit = page.getByRole('button', { name: 'Edit First sketch' });
  await edit.focus();
  await page.clock.fastForward(125000);
  await expect(edit).toBeFocused();
  await expect(page.locator('.task-text span')).toHaveText(['First sketch', 'Second sketch']);
  await expect(page.locator('time:visible')).toHaveText(['Due tomorrow', 'Due tomorrow']);
  await page.getByRole('button', { name: 'Due 1' }).click();
  await expect(page.locator('.task-text span')).toHaveText(['Call']);
});

test('the sample clocks cross midnight nine hours apart without saving tasks', async ({ page }) => {
  await page.getByRole('link', { name: 'Midnight comes twice' }).click();
  const slider = page.getByRole('slider', { name: 'Move both clocks' });
  const statuses = page.locator('.cities span');
  await slider.press('ArrowLeft');
  await expect(statuses).toHaveText(['Upcoming', 'Upcoming']);
  await slider.press('ArrowRight');
  await expect(page.locator('.cities time')).toHaveText(['Jan 1 · 00:00', 'Dec 31 · 15:00']);
  await expect(statuses).toHaveText(['Due', 'Upcoming']);
  for (let hour = 1; hour <= 8; hour++) await slider.press('ArrowRight');
  await expect(statuses).toHaveText(['Due', 'Upcoming']);
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Jan 1, 08:00 UTC');
  await expect(statuses).toHaveText(['Due', 'Due']);
  await page.getByRole('navigation').getByRole('link', { name: 'To-do list' }).click();
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBeNull();
});

test('calendar follows local days, clamps months and plans a draft only on request', async ({ page }) => {
  await addTask(page, 'Older', '2028-01-31');
  await addTask(page, 'Next', 'Tomorrow');
  await addTask(page, 'Leap day', 'Today');
  const draft = page.getByLabel('New task');
  await draft.fill('Sketch by the pier');
  await page.getByRole('button', { name: 'Calendar' }).press('Enter');
  const selected = page.locator('#days [aria-pressed="true"]');
  await expect(selected).toBeFocused();
  await expect(selected).toHaveAccessibleName('Feb 29, 2028, 1 active task');
  await expect(selected).toHaveAttribute('aria-current', 'date');
  const titles = page.locator('.task-text span');
  await expect(titles).toHaveText(['Leap day']);
  await selected.press('ArrowRight');
  await expect(selected).toBeFocused();
  await expect(titles).toHaveText(['Next']);
  await selected.press('PageUp');
  await selected.press('PageUp');
  await page.getByRole('button', { name: 'Jan 31, 2028, 1 active task' }).click();
  await selected.press('PageDown');
  await expect(selected).toHaveAccessibleName('Feb 29, 2028, 1 active task');
  await selected.press('ArrowDown');
  await expect(page.locator('#results')).toHaveText('Mar 7, 2028 · 0 active tasks');
  await expect(page.getByRole('button', { name: 'Export checklist' })).toBeDisabled();
  await expect(page.locator('#new-date')).toBeHidden();
  await page.getByRole('button', { name: 'Add for Mar 7' }).press('Enter');
  await expect(draft).toBeFocused();
  await expect(draft).toHaveValue('Sketch by the pier');
  await expect(page.locator('#new-date input')).toHaveValue('2028-03-07');
  await draft.press('Enter');
  await expect(titles).toHaveText(['Sketch by the pier']);
  await page.getByRole('button', { name: 'Go to today' }).click();
  await selected.focus();
  await page.clock.fastForward(125000);
  await expect(selected).toBeFocused();
  await expect(titles).toHaveText(['Leap day']);
  await page.getByRole('button', { name: 'Go to today' }).click();
  await expect(titles).toHaveText(['Next']);
  await page.getByRole('checkbox', { name: 'Next' }).press('Space');
  await expect(selected).toBeFocused();
  await expect(selected).toHaveAccessibleName('Mar 1, 2028, 0 active tasks');
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Sketch by the pier' }))
    .toHaveAccessibleDescription('Due Mar 7, 2028');
});

test('calendar marks every matching deadline and exports only the selected day', async ({ page }) => {
  const tasks = Array.from({ length: 101 }, (_, index) => ({
    title: `Café ${index}`, done: false, due: '2028-03-01'
  }));
  tasks.push(
    { title: 'Café closed', done: true, due: '2028-02-29' },
    { title: 'Undated', done: false },
    { title: 'Walk', done: false, due: '2028-03-02' },
    { title: 'Café later', done: false, due: '2028-03-03' }
  );
  await page.getByRole('button', { name: 'Backups' }).click();
  await page.getByLabel('Restore from a backup').setInputFiles({
    name: 'tasks.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(tasks))
  });
  await page.getByRole('button', { name: 'Replace list' }).click();
  await page.getByRole('button', { name: 'Calendar' }).click();
  await expect(page.locator('#days .scheduled')).toHaveText(['1', '2', '3']);
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('cafe');
  await expect(page.locator('#days .scheduled')).toHaveText(['1', '3']);
  await expect(page.locator('#results')).toHaveText('Mar 1, 2028 · 101 matches');
  await expect(page.locator('#list li')).toHaveCount(100);
  await page.getByRole('button', { name: 'Export checklist' }).click();
  await expect(page.locator('#checklist-summary')).toHaveText('Mar 1, 2028 matches · 0 of 101 done');
  const preview = await page.getByLabel('Checklist preview').inputValue();
  expect(preview.split('\n')).toEqual(tasks.slice(0, 101).map(task => `- [ ] ${task.title} (due 2028-03-01)`));
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Mar 3, 2028, 1 active task' }).click();
  await page.getByRole('checkbox', { name: 'Café later' }).press('Space');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await expect(page.locator('#days .scheduled')).toHaveText(['1']);
  await expect(page.locator('#results')).toHaveText('Mar 3, 2028 · 0 matches');
});

test('week spans leap day, skips to outside deadlines and keeps the selected day for drafts', async ({ page }) => {
  await addTask(page, 'Sunday', '2028-03-05');
  await addTask(page, 'Last week', '2028-02-27');
  await addTask(page, 'Monday', '2028-02-28');
  await addTask(page, 'Leap day', 'Today');
  await addTask(page, 'Next week', '2028-03-06');
  const draft = page.getByLabel('New task');
  await draft.fill('Draft');
  await page.getByRole('button', { name: 'Calendar' }).click();
  await page.getByRole('radio', { name: 'Day' }).press('ArrowRight');
  const week = page.getByRole('radio', { name: 'Week' });
  await expect(week).toBeChecked();
  await expect(page.locator('#days button')).toHaveText(['28', '29', '1', '2', '3', '4', '5']);
  const titles = page.locator('.task-text span');
  await expect(titles).toHaveText(['Monday', 'Leap day', 'Sunday']);
  await expect(page.locator('#list time')).toHaveText(['Overdue · Mon, Feb 28', 'Due today', 'Due Sun, Mar 5']);
  await expect(page.locator('#previous-deadline')).toContainText('Feb 27, 2028');
  await page.getByRole('button', { name: /Next deadline/ }).press('Enter');
  const selected = page.locator('#days [aria-pressed="true"]');
  await expect(selected).toBeFocused();
  await expect(titles).toHaveText(['Next week']);
  await selected.press('PageDown');
  await expect(page.locator('#empty')).toHaveText('No active tasks for this week.');
  await selected.press('PageUp');
  await selected.press('ArrowLeft');
  await expect(selected).toHaveAttribute('value', '2028-03-05');
  await expect(titles).toHaveText(['Monday', 'Leap day', 'Sunday']);
  await page.getByRole('button', { name: 'Add for Mar 5' }).click();
  await expect(draft).toHaveValue('Draft');
  await expect(page.locator('#new-date input')).toHaveValue('2028-03-05');
  await week.press('ArrowLeft');
  await expect(titles).toHaveText(['Sunday']);
  await expect(selected).toHaveAttribute('value', '2028-03-05');
});

test('week search, planning and exports share all matches across years and batches', async ({ page }) => {
  const lines = Array.from({ length: 101 }, (_, index) => `Café ${index} (due 2030-01-06)`);
  lines.push('Café early (due 2029-12-31)', 'Café later (due 2030-01-07)',
    '- [x] Café closed (due 2030-01-01)', 'Other (due 2030-01-02)', 'Café undated');
  await page.getByText('Paste list', { exact: true }).click();
  await page.getByLabel('One task per line').fill(lines.join('\n'));
  await page.getByLabel('Read dates').check();
  await page.getByText('Add to list').click();
  await page.getByRole('button', { name: 'Calendar' }).click();
  await page.getByText('Week', { exact: true }).click();
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('cafe');
  await expect(page.locator('#days .scheduled')).toHaveText(['31', '6']);
  await expect(page.locator('#results')).toHaveText('102 matches');
  await expect(page.locator('#list li')).toHaveCount(100);
  await page.getByRole('button', { name: 'Export checklist' }).click();
  await expect(page.locator('#checklist-summary')).toHaveText('Dec 31, 2029 – Jan 6, 2030 matches · 0 of 102 done');
  const preview = await page.getByLabel('Checklist preview').inputValue();
  expect(preview.split('\n')).toEqual(['- [ ] Café early (due 2029-12-31)', ...lines.slice(0, 101).map(line => '- [ ] ' + line)]);
  await page.getByText('Calendar file', { exact: true }).click();
  await expect(page.locator('#checklist-summary')).toContainText('102 all-day events');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Plan tasks' }).click();
  const planner = page.getByRole('dialog');
  await planner.getByLabel('Select all').check();
  await expect(planner.getByRole('status')).toHaveText('102 of 102 selected');
  await planner.getByText('No date', { exact: true }).click();
  await planner.getByText('Remove dates').click();
  await expect(page.locator('#results')).toHaveText('0 matches');
  await expect(page.locator('#next-deadline')).toContainText('Jan 7, 2030');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Upcoming 104' })).toBeVisible();
});

test('week navigation stops at both ends of the supported calendar', async ({ page }) => {
  await addTask(page, 'First', '0001-01-01');
  await addTask(page, 'Last Sunday', '9999-12-26');
  await addTask(page, 'Last', '9999-12-31');
  await page.getByRole('button', { name: 'Calendar' }).click();
  await page.getByText('Week', { exact: true }).click();
  await page.getByRole('button', { name: 'Next week' }).press('Enter');
  const selected = page.locator('#days [aria-pressed="true"]');
  await expect(selected).toBeFocused();
  await expect(selected).toHaveAttribute('value', '9999-12-31');
  await expect(page.locator('#days button')).toHaveText(['27', '28', '29', '30', '31']);
  await expect(page.getByRole('button', { name: 'Next week' })).toBeDisabled();
  await page.getByRole('button', { name: /Previous deadline/ }).click();
  await page.getByRole('button', { name: /Previous deadline/ }).click();
  await expect(page.getByRole('button', { name: 'Previous week' })).toBeDisabled();
  await selected.press('PageUp');
  await expect(selected).toHaveAttribute('value', '0001-01-01');
  await expect(page.locator('.task-text span')).toHaveText(['First']);
});

test('an overdue calendar stays on the chosen date when another tab reschedules', async ({ page, context }) => {
  await addTask(page, 'Mail', '2028-02-10');
  await addTask(page, 'Sketch', '2028-01-31');
  const other = await context.newPage();
  await other.goto(home);
  await page.getByRole('button', { name: 'Calendar' }).click();
  const selected = page.locator('#days [aria-pressed="true"]');
  await expect(selected).toHaveAccessibleName('Feb 10, 2028, 1 active task');
  await other.getByRole('button', { name: 'Edit Mail' }).click();
  await other.getByRole('button', { name: 'Today' }).click();
  await other.getByRole('button', { name: 'Save' }).click();
  await expect(selected).toHaveAccessibleName('Feb 10, 2028, 0 active tasks');
  await expect(selected).toBeFocused();
  await expect(page.locator('#days .scheduled')).toHaveText(['29']);
  await expect(page.locator('#empty')).toHaveText('No active tasks for this day.');
});

test('month steps remember the requested day until a new day is picked', async ({ page }) => {
  await addTask(page, 'Marmalade', '2029-01-31');
  await page.getByRole('button', { name: 'Calendar' }).click();
  const selected = page.locator('#days [aria-pressed="true"]');
  await selected.press('PageDown');
  await expect(selected).toHaveAttribute('value', '2029-02-28');
  await selected.press('PageUp');
  await expect(selected).toHaveAttribute('value', '2029-01-31');
  const next = page.getByRole('button', { name: 'Next month' });
  await next.click();
  await next.click();
  await expect(selected).toHaveAttribute('value', '2029-03-31');
  await page.getByRole('button', { name: 'Previous month' }).click();
  await page.getByRole('button', { name: 'Feb 14, 2029, 0 active tasks' }).click();
  await selected.press('PageDown');
  await expect(selected).toHaveAttribute('value', '2029-03-14');
  await selected.press('ArrowRight');
  await selected.press('PageUp');
  await expect(selected).toHaveAttribute('value', '2029-02-15');
  await page.reload();
  await expect(page.locator('#list time:visible')).toHaveAttribute('datetime', '2029-01-31');
});

test('deadline jumps skip empty days, completed tasks and titles outside the search', async ({ page }) => {
  await addTask(page, 'Café winter', '2029-01-31');
  await addTask(page, 'Café closed', '2028-03-01');
  await page.getByRole('checkbox', { name: 'Café closed' }).press('Space');
  await addTask(page, 'Café today', 'Today');
  await addTask(page, 'Pier', '2028-03-10');
  await addTask(page, 'Café summer', '2028-07-14');
  await addTask(page, 'Café last year', '2027-12-01');
  await page.getByLabel('New task').fill('My draft');
  await page.getByRole('button', { name: 'Calendar' }).click();
  const selected = page.locator('#days [aria-pressed="true"]');
  const previous = page.getByRole('button', { name: /Previous deadline/ });
  const next = page.getByRole('button', { name: /Next deadline/ });
  await expect(next).toContainText('Mar 10, 2028');
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('cafe');
  await expect(next).toContainText('Jul 14, 2028');
  await expect(previous).toContainText('Dec 1, 2027');
  await next.press('Enter');
  await expect(selected).toBeFocused();
  await expect(page.locator('.task-text span')).toHaveText(['Café summer']);
  await next.click();
  await expect(next).toBeHidden();
  await expect(selected).toHaveAttribute('value', '2029-01-31');
  await selected.press('PageDown');
  await selected.press('PageDown');
  await expect(selected).toHaveAttribute('value', '2029-03-31');
  await previous.click();
  await page.getByRole('checkbox', { name: 'Café winter' }).press('Space');
  await previous.click();
  await expect(selected).toHaveAttribute('value', '2028-07-14');
  await expect(next).toBeHidden();
  await expect(page.getByLabel('New task')).toHaveValue('My draft');
  await page.getByRole('searchbox').fill('no match');
  await expect(previous).toBeHidden();
  await expect(next).toBeHidden();
});

test('the short month example compares both Februaries without changing tasks', async ({ page }) => {
  await page.getByRole('link', { name: 'The space after the dash' }).click();
  await page.getByRole('link', { name: /Where did the 31st go/ }).click();
  const dates = page.locator('.pages b');
  await expect(dates).toHaveText(['31', '28', '31']);
  await page.getByRole('radio', { name: '2027' }).press('ArrowRight');
  await expect(dates).toHaveText(['31', '29', '31']);
  const slider = page.getByRole('slider', { name: 'Pick a day in January' });
  await slider.press('ArrowLeft');
  await expect(dates).toHaveText(['30', '29', '30']);
  await slider.press('Home');
  await expect(page.getByRole('status')).toHaveText('Day 28 fits in all three months.');
  await page.getByRole('link', { name: 'All posts' }).click();
  await expect(page.getByRole('link', { name: 'Where did the 31st go?' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBeNull();
});
