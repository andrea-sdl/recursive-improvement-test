const { test, expect } = require('playwright/test');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(home);
});

test('preview handles bullets and checkboxes and can keep literal text', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Paste list' });
  await button.press('Enter');
  const input = page.getByLabel('One task per line');
  await expect(input).toBeFocused();
  const add = page.getByRole('button', { name: 'Add to list' });
  await input.fill('  \n- [ ]\n*\n[x]');
  await expect(add).toBeDisabled();
  await input.fill(' - [X] Tent\r\n\r\n* [ ] Lamp\r\n• -5 °C bag\n[x]ray\n<img src=x>');
  const preview = page.locator('#paste li');
  await expect(preview).toHaveText(['Tent (completed)', 'Lamp', '-5 °C bag', '[x]ray', '<img src=x>']);
  await expect(page.locator('#paste img')).toHaveCount(0);
  await expect(page.locator('#paste [role="status"]')).toHaveText('1 of 5 done');
  await page.getByLabel('Read bullets and checkboxes').press('Space');
  await expect(preview.first()).toHaveText('- [X] Tent');
  await expect(page.locator('#paste [role="status"]')).toHaveText('0 of 5 done');
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(page.locator('#list li')).toHaveCount(2);
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBeNull();
});

test('pasting several lines into an empty title opens a review before saving', async ({ page }) => {
  await page.getByRole('button', { name: 'Paste list' }).click();
  const input = page.getByLabel('One task per line');
  await input.fill('- [x] Tent\n- [ ] Lamp\nLamp');
  await input.selectText();
  await page.keyboard.press('ControlOrMeta+c');
  await page.getByRole('button', { name: 'Cancel' }).click();
  const title = page.getByLabel('New task');
  await title.press('ControlOrMeta+v');
  await expect(input).toBeFocused();
  await expect(page.locator('#count')).toHaveText('1 of 2 done');
  await page.getByRole('button', { name: 'Add to list' }).press('Enter');
  await expect(title).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused();
  await page.reload();
  await expect(page.locator('.task-text span')).toHaveText([
    'Redo the design', 'Work on the blog', 'Tent', 'Lamp', 'Lamp'
  ]);
  await expect(page.getByRole('checkbox', { name: 'Tent' })).toBeChecked();
  await expect(page.locator('#count')).toHaveText('2 of 5 done');
});

test('undo removes just the pasted group and keeps drafts and other tab changes', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(home);
  await page.getByLabel('New task').fill('Draft');
  await page.getByRole('button', { name: 'Set due date' }).click();
  await page.getByRole('button', { name: 'Tomorrow' }).click();
  const date = page.locator('#new-date input');
  const tomorrow = await date.inputValue();
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('missing');
  await page.getByRole('button', { name: 'Paste list' }).click();
  await page.getByLabel('One task per line').fill('First\nSecond');
  await other.getByLabel('New task').fill('From another tab');
  await other.keyboard.press('Enter');
  await expect(page.locator('#count')).toHaveText('1 of 3 done');
  await page.getByRole('button', { name: 'Add to list' }).click();
  await expect(other.locator('#count')).toHaveText('1 of 5 done');
  await expect(page.getByRole('searchbox')).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('New task')).toHaveValue('Draft');
  await expect(date).toHaveValue(tomorrow);
  await other.reload();
  await expect(other.locator('.task-text span')).toHaveText([
    'Redo the design', 'Work on the blog', 'From another tab'
  ]);
});

test('only the preview is capped and a subsequent edit retires undo', async ({ page }) => {
  const lines = Array.from({ length: 102 }, (_, index) => `- [x] Task ${index}`);
  await page.getByRole('button', { name: 'Paste list' }).click();
  await page.getByLabel('One task per line').fill(lines.join('\n'));
  await page.getByLabel('Read bullets and checkboxes').uncheck();
  await expect(page.locator('#paste li')).toHaveCount(5);
  await expect(page.locator('#paste [role="status"]')).toContainText('0 of 102');
  await page.getByRole('button', { name: 'Add to list' }).click();
  await expect(page.locator('#count')).toHaveText('1 of 104 done');
  await page.getByRole('button', { name: 'Show more tasks' }).click();
  await page.getByRole('checkbox', { name: '- [x] Task 101' }).check();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeHidden();
  await page.reload();
  await expect(page.locator('#count')).toHaveText('2 of 104 done');
});

test('the packing example previews edits without touching saved tasks', async ({ page }) => {
  await page.getByRole('link', { name: 'The space after the dash' }).click();
  const sample = page.locator('.paste-preview li');
  await expect(sample).toHaveText(['Tent (completed)', '-5 °C sleeping bag', 'Headlamp']);
  await page.getByRole('textbox').fill('- 5 °C sleeping bag');
  await expect(sample).toHaveText(['5 °C sleeping bag']);
  await page.getByLabel('Read bullets and checkboxes').uncheck();
  await expect(sample).toHaveText(['- 5 °C sleeping bag']);
  await page.getByRole('link', { name: 'All posts' }).click();
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBeNull();
});

test('pasting one line keeps the normal single-task workflow', async ({ page }) => {
  await page.getByRole('button', { name: 'Paste list' }).click();
  const input = page.getByLabel('One task per line');
  await input.fill('Visit Café Luna\n');
  await input.selectText();
  await page.keyboard.press('ControlOrMeta+c');
  await page.keyboard.press('Escape');
  const title = page.getByLabel('New task');
  await title.press('ControlOrMeta+v');
  await expect(title).toHaveValue('Visit Café Luna');
  await expect(title).toBeFocused();
  await title.press('Enter');
  await expect(page.getByRole('checkbox', { name: 'Visit Café Luna' })).toBeVisible();
});
