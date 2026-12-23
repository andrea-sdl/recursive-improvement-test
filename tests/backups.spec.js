const { test, expect } = require('playwright/test');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(home);
});

async function chooseFile(page, contents) {
  await page.getByLabel('Restore from a backup').setInputFiles({
    name: 'tasks.json',
    mimeType: 'application/json',
    buffer: Buffer.from(contents)
  });
}

async function downloadFile(page, name) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name }).click();
  const download = await pending;
  return download.path();
}

test('a filtered download restores the entire list and can be undone', async ({ page }) => {
  await page.getByRole('button', { name: /^Active/ }).click();
  await page.getByRole('button', { name: 'Backups' }).click();
  const file = await downloadFile(page, 'Download list');
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual([
    { title: 'Redo the design', done: false },
    { title: 'Work on the blog', done: true }
  ]);
  await page.keyboard.press('Escape');
  await page.getByLabel('New task').fill('Write a post');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Backups' }).click();
  await page.getByLabel('Restore from a backup').setInputFiles(file);
  await page.getByText('Replace list').click();
  await expect(page.locator('#count')).toHaveText('1 of 2 done');
  await expect(page.getByText('Undo')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.reload();
  await expect(page.getByText('Write a post', { exact: true })).toBeVisible();
});

test('invalid input cancels a preview and an empty backup survives reload', async ({ page }) => {
  await page.getByText('Backups', { exact: true }).click();
  const replace = page.getByText('Replace list');
  await chooseFile(page, '[]');
  await expect(replace).toBeEnabled();
  await chooseFile(page, '[{"title":"  ","done":false}]');
  await expect(replace).toBeDisabled();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('#count')).toHaveText('1 of 2 done');
  await chooseFile(page, '[]');
  await expect(page.locator('#preview')).toContainText('remove all tasks');
  await replace.click();
  await page.reload();
  await expect(page.locator('#empty')).toBeVisible();
});

test('a change in another tab blocks a pending replacement', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(home);
  await page.getByText('Backups', { exact: true }).click();
  await chooseFile(page, '[]');
  const replace = page.getByText('Replace list');
  await expect(replace).toBeEnabled();
  await other.getByLabel('New task').fill('Keep this task');
  await other.keyboard.press('Enter');
  await expect(replace).toBeDisabled();
  await expect(page.getByRole('alert')).toContainText('another tab');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Keep this task', { exact: true })).toBeVisible();
});

test('editing the fallback list preserves unreadable data for recovery', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('blog.tasks.v1', '{broken'));
  await page.reload();
  await page.getByLabel('New task').fill('Temporary');
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBe('{broken');
  const file = await downloadFile(page, 'Download unreadable data');
  expect(await readFile(file, 'utf8')).toBe('{broken');
  await page.getByRole('button', { name: 'Backups' }).click();
  await chooseFile(page, '[{"title":"Recovered","done":false}]');
  await expect(page.locator('#preview')).toContainText('permanently replaces');
  await expect(page.getByText('Pick tasks')).toBeHidden();
});

test('large backups keep tasks beyond the first batch available', async ({ page }) => {
  const tasks = Array.from({ length: 101 }, (_, index) => ({
    title: `Task ${index + 1}`,
    done: index === 100
  }));
  await page.getByText('Backups', { exact: true }).click();
  await chooseFile(page, JSON.stringify(tasks));
  await page.getByText('Replace list').click();
  await expect(page.locator('#list li')).toHaveCount(100);
  await expect(page.locator('#count')).toHaveText('1 of 101 done');
  await page.getByText('Show more tasks').click();
  await expect(page.getByRole('checkbox', { name: 'Task 101' })).toBeFocused();
  await page.getByRole('button', { name: /^Completed/ }).click();
  await expect(page.locator('#list li')).toHaveCount(1);
  await page.getByText('Backups', { exact: true }).click();
  const file = await downloadFile(page, 'Download list');
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual(tasks);
});

test('recover missing copies without reopening completed tasks or losing newer work', async ({ page }) => {
  const title = page.getByLabel('New task');
  await title.fill('New plans');
  await title.press('Enter');
  await title.fill('Draft');
  const before = JSON.parse(await page.evaluate(() => localStorage.getItem('blog.tasks.v1')));
  const extra = { title: 'Redo the design', done: true };
  const dated = { title: 'Work on the blog', done: false, due: '2028-02-29' };
  const backup = JSON.stringify([
    extra, before[0], { title: 'Work on the blog', done: false }, dated
  ]);
  await page.getByRole('button', { name: 'Active 2' }).click();
  await page.getByRole('button', { name: 'Backups' }).click();
  await chooseFile(page, backup);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio', { name: 'Full restore' }).press('ArrowRight');
  const add = dialog.getByText('Add selected');
  await expect(add).toBeDisabled();
  await expect(dialog.getByRole('listitem')).toHaveText([
    'Redo the design (completed)', 'Work on the blog · Due Feb 29, 2028'
  ]);
  const all = dialog.getByLabel('Select all');
  await all.press('Space');
  await all.press('Tab');
  await page.keyboard.press('Enter');
  await expect(add).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(title).toHaveValue('Draft');
  await expect(page.getByText('2 tasks recovered')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('blog.tasks.v1'))))
    .toEqual([...before, extra, dated]);

  await page.getByRole('button', { name: 'Backups' }).click();
  await chooseFile(page, backup);
  await dialog.getByText('Pick tasks').click();
  await expect(dialog.getByText('All tasks are already in your list.')).toBeVisible();
  await expect(add).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.getByText('Undo').click();
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('blog.tasks.v1')))).toEqual(before);
});

test('pick across searches and batches, then append in backup order', async ({ page }) => {
  const cafes = Array.from({ length: 102 }, (_, index) => ({ title: `Café ${index}`, done: false }));
  const first = { title: 'Book train', done: true };
  const skip = { title: 'Skip', done: false };
  await page.getByRole('button', { name: 'Backups' }).click();
  await chooseFile(page, JSON.stringify([first, skip, ...cafes]));
  const dialog = page.getByRole('dialog');
  await dialog.getByText('Pick tasks').click();
  const search = dialog.getByRole('searchbox');
  await search.fill('cafe');
  await expect(dialog.getByRole('listitem')).toHaveCount(100);
  const all = dialog.getByLabel('Select matches');
  await all.check();
  await dialog.getByText('Show more missing tasks').press('Enter');
  const later = dialog.getByLabel('Café 100', { exact: true });
  await expect(later).toBeFocused();
  await expect(later).toBeChecked();
  await later.press('Space');
  await expect(all).toHaveJSProperty('indeterminate', true);
  await search.fill('train');
  await dialog.getByLabel('Book train (completed)').check();
  await expect(dialog.getByRole('status')).toHaveText('1 found · 102 selected in total');
  await search.clear();
  await expect(dialog.getByRole('status')).toHaveText('104 found · 102 selected');
  await dialog.getByText('Add selected').click();
  await page.reload();
  await page.getByRole('button', { name: 'Backups' }).click();
  const file = await downloadFile(page, 'Download list');
  const saved = JSON.parse(await readFile(file, 'utf8'));
  expect(saved.slice(2)).toEqual([first, ...cafes.filter(task => task.title !== 'Café 100')]);
});

test('changing files or receiving a newer list invalidates a recovery selection', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(home);
  await page.getByRole('button', { name: 'Backups' }).click();
  await chooseFile(page, '[{"title":"First","done":false}]');
  const dialog = page.getByRole('dialog');
  await dialog.getByText('Pick tasks').click();
  await dialog.getByLabel('Select all').check();
  await chooseFile(page, '[]');
  await expect(dialog.getByRole('status')).toHaveText('This backup is empty.');
  await expect(dialog.getByText('Add selected')).toBeDisabled();
  await chooseFile(page, '[{"title":"Second","done":false}]');
  await expect(dialog.getByText('Add selected')).toBeDisabled();
  await dialog.getByLabel('Second').check();
  await other.getByLabel('New task').fill('From another tab');
  await other.keyboard.press('Enter');
  await expect(dialog.getByRole('alert')).toContainText('another tab');
  await expect(dialog.getByText('Replace list')).toBeDisabled();
  await expect(dialog.getByLabel('Restore from a backup')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#list li')).toHaveText(['Redo the design', 'Work on the blog', 'From another tab']);
});
