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

test('calendar file includes every active dated match in deadline order', async ({ page }) => {
  const lines = Array.from({ length: 101 }, (_, index) => 'Café ' + index + ' (due 2028-03-01)');
  lines.push(
    'Café early (due 2028-02-29)',
    'Other (due 2028-02-28)',
    'Café later',
    '- [x] Café done (due 2028-02-28)'
  );
  await page.getByText('Paste list', { exact: true }).click();
  await page.getByLabel('One task per line').fill(lines.join('\n'));
  await page.getByLabel('Read dates').check();
  await page.getByText('Add to list').click();
  await page.getByLabel('New task').fill('Draft');
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('cafe');

  const open = page.getByRole('button', { name: 'Export checklist' });
  await open.press('Enter');
  await page.getByLabel('Include due dates as text').uncheck();
  const checklist = await page.getByLabel('Checklist preview').inputValue();
  const format = page.getByRole('radio', { name: 'Calendar file' });
  await page.getByRole('radio', { name: 'Checklist' }).press('ArrowRight');
  await expect(format).toBeChecked();
  await expect(page.locator('#checklist-summary')).toHaveText('All matches · 102 all-day events');
  const preview = page.getByRole('region', { name: 'Calendar preview' });
  await expect(preview.getByRole('listitem')).toHaveCount(100);
  await expect(preview.locator('time').first()).toHaveAttribute('datetime', '2028-02-29');
  const pending = page.waitForEvent('download');
  await page.getByText('Save .ics').press('Enter');
  const download = await pending;
  expect(download.suggestedFilename()).toBe('deadlines.ics');
  const file = await readFile(await download.path(), 'utf8');
  const titles = file.split('\r\n').filter(line => line.startsWith('SUMMARY:'));
  expect(titles).toEqual([
    'SUMMARY:Café early',
    ...Array.from({ length: 101 }, (_, index) => 'SUMMARY:Café ' + index)
  ]);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(page.locator('#print-sheet li')).toHaveCount(102);
  await expect(page.locator('#print-sheet time').first()).toHaveAttribute('datetime', '2028-02-29');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await preview.getByText('Show more events').press('Enter');
  await expect(preview.getByRole('listitem').nth(100)).toBeFocused();
  await expect(preview.getByRole('listitem').last()).toContainText('Café 100');
  await format.press('ArrowLeft');
  await expect(page.getByLabel('Checklist preview')).toHaveValue(checklist);
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await expect(page.getByLabel('New task')).toHaveValue('Draft');
  await expect(page.getByRole('searchbox')).toHaveValue('cafe');
  await page.getByText('Undo').click();
  await open.click();
  await expect(format).toBeHidden();
});

test('calendar export preserves duplicate tasks and folds escaped UTF-8 titles safely', async ({ page }) => {
  const longTitle = '🌊海é'.repeat(32);
  const title = 'Pack: a, b; c\\d ' + longTitle + '\r\nEND:VEVENT\r\nBEGIN:VALARM';
  const task = { title, done: false, due: '9999-12-31' };
  await page.getByText('Backups', { exact: true }).click();
  await page.getByLabel('Restore from a backup').setInputFiles({
    name: 'tasks.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([task, task]))
  });
  await page.getByText('Replace list').click();
  await page.getByRole('button', { name: 'Export checklist' }).click();
  await page.getByText('Calendar file', { exact: true }).click();
  const pending = page.waitForEvent('download');
  await page.getByText('Save .ics').click();
  const bytes = await readFile(await (await pending).path());
  const file = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  expect(file.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
  expect(file.endsWith('END:VCALENDAR\r\n')).toBe(true);
  for (const line of file.split('\r\n')) {
    expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    expect(line).not.toMatch(/[\r\n]/);
  }
  const lines = file.replaceAll('\r\n ', '').split('\r\n');
  const summary = 'SUMMARY:Pack: a\\, b\\; c\\\\d ' + longTitle + ' END:VEVENT BEGIN:VALARM';
  expect(lines.filter(line => line.startsWith('SUMMARY:'))).toEqual([summary, summary]);
  expect(lines.filter(line => line.startsWith('DTSTART'))).toEqual([
    'DTSTART;VALUE=DATE:99991231', 'DTSTART;VALUE=DATE:99991231'
  ]);
  expect(lines.filter(line => /^DTSTAMP:\d{8}T\d{6}Z$/.test(line))).toHaveLength(2);
  expect(new Set(lines.filter(line => line.startsWith('UID:'))).size).toBe(2);
  expect(lines.filter(line => line.startsWith('BEGIN:'))).toEqual([
    'BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'BEGIN:VEVENT'
  ]);
});

test('calendar download keeps the reviewed day when a task is completed elsewhere', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByText('Paste list', { exact: true }).click();
  const ferry = 'Ferry ' + 'A'.repeat(160);
  await page.getByLabel('One task per line').fill(`${ferry} (due 2099-01-01)\nTrain (due 2099-01-02)`);
  await page.getByLabel('Read dates').check();
  await page.getByText('Add to list').click();
  const other = await context.newPage();
  await other.goto(home);
  await page.getByRole('button', { name: 'Calendar' }).click();
  const open = page.getByRole('button', { name: 'Export checklist' });
  await open.click();
  await page.getByText('Calendar file', { exact: true }).click();
  await expect(page.locator('#checklist-summary')).toHaveText('Jan 1, 2099 · 1 all-day event');
  await other.getByRole('checkbox', { name: 'Ferry' }).check();
  await expect(page.locator('#checklist-change')).toBeVisible();
  await expect(page.getByText('Save .ics')).toBeInViewport({ ratio: 1 });
  const pending = page.waitForEvent('download');
  await page.getByText('Save .ics').click();
  const file = await readFile(await (await pending).path(), 'utf8');
  expect(file).toContain('SUMMARY:Ferry');
  expect(file).not.toContain('Train');
  await page.keyboard.press('Escape');
  await expect(open).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Search tasks' })).toBeFocused();
  await page.getByRole('button', { name: 'Completed 2' }).click();
  await open.click();
  await expect(page.getByRole('radio', { name: 'Calendar file' })).toBeHidden();
  await expect(page.getByLabel('Checklist preview')).toHaveValue(/Ferry/);
});
