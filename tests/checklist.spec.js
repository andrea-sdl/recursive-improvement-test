const { test, expect } = require('playwright/test');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(home);
});

test('export includes every match in date order and keeps drafts and undo', async ({ page }) => {
  const tasks = Array.from({ length: 101 }, (_, index) => ({
    title: `Café ${index}`, done: false, due: '2099-03-02'
  }));
  tasks.push(
    { title: 'Café <early>', done: false, due: '2099-03-01' },
    { title: 'Other', done: false, due: '2099-03-01' },
    { title: 'Café closed', done: true, due: '2099-03-01' }
  );
  await page.getByText('Backups', { exact: true }).click();
  await page.getByLabel('Restore from a backup').setInputFiles({
    name: 'tasks.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(tasks))
  });
  await page.getByText('Replace list').click();
  await page.getByLabel('New task').fill('Private draft');
  await page.getByRole('button', { name: 'Upcoming 103' }).click();
  await page.getByRole('button', { name: 'Search tasks' }).click();
  const search = page.getByRole('searchbox');
  const open = page.getByRole('button', { name: 'Export checklist' });
  await search.fill('missing');
  await expect(open).toBeDisabled();
  await search.fill('cafe');
  await open.press('Enter');
  await expect(page.getByRole('button', { name: 'Copy' })).toBeFocused();
  await expect(page.locator('#checklist-summary')).toHaveText('Upcoming matches · 0 of 102 done');
  const preview = page.getByLabel('Checklist preview');
  const lines = (await preview.inputValue()).split('\n');
  expect(lines).toHaveLength(102);
  expect(lines[0]).toBe('- [ ] Café <early> (due 2099-03-01)');
  expect(lines.at(-1)).toBe('- [ ] Café 100 (due 2099-03-02)');

  await page.getByLabel('Include due dates as text').press('Space');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save .txt' }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('checklist.txt');
  const text = await readFile(await download.path(), 'utf8');
  expect(text).toBe(await preview.inputValue());
  expect(text.split('\n')).toEqual([
    '- [ ] Café <early>',
    ...tasks.slice(0, 101).map(task => `- [ ] ${task.title}`)
  ]);
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await expect(page.getByLabel('New task')).toHaveValue('Private draft');
  await expect(search).toHaveValue('cafe');
  await expect(page.locator('#list li')).toHaveCount(100);
  await page.getByText('Undo').click();
  await expect(page.locator('#count')).toHaveText('1 of 2 done');
});

test('copied checkboxes can be pasted back with their original states', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write']);
  await page.getByRole('button', { name: 'Export checklist' }).click();
  await expect(page.getByLabel('Include due dates as text')).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Checklist copied.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByLabel('New task').press('ControlOrMeta+v');
  await expect(page.locator('#paste li')).toHaveText(['Redo the design', 'Work on the blog (completed)']);
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBeNull();
});

test('a blocked clipboard leaves the checklist selected for manual copying', async ({ page }) => {
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.getByRole('button', { name: 'Export checklist' }).click();
  await page.getByRole('button', { name: 'Copy' }).click();
  const preview = page.getByLabel('Checklist preview');
  await expect(preview).toBeFocused();
  await expect(page.locator('#copy-status')).toContainText('selected text');
  expect(await preview.evaluate(field => field.value.slice(field.selectionStart, field.selectionEnd)))
    .toBe('- [ ] Redo the design\n- [x] Work on the blog');
});

test('the printout keeps the reviewed selection when another tab adds a task', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(home);
  const open = page.getByRole('button', { name: 'Export checklist' });
  await open.click();
  await other.getByLabel('New task').fill('From another tab');
  await other.keyboard.press('Enter');
  await expect(page.locator('#checklist-change')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(page.locator('main')).toBeHidden();
  await expect(page.locator('#print-sheet')).toBeVisible();
  await expect(page.locator('#print-sheet li')).toHaveText(['Redo the design', 'Work on the blog']);
  await expect(page.locator('#print-sheet .done')).toHaveText('Work on the blog');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({ media: 'screen' });
  await expect(page.locator('#print-sheet li')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await open.click();
  await expect(page.getByLabel('Checklist preview')).toHaveValue(/From another tab/);
  await expect(page.locator('#checklist-change')).toBeHidden();
});
