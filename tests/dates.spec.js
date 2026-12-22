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
