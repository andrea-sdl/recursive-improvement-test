const { test, expect } = require('playwright/test');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(home);
});

test('plan all active search matches across batches, then undo in original order', async ({ page }) => {
  const lines = Array.from({ length: 102 }, (_, index) => `Café ${index}`);
  lines.push('- [x] Café closed (due 2099-01-08)', 'Other');
  await page.getByRole('button', { name: 'Paste list' }).click();
  await page.getByLabel('One task per line').fill(lines.join('\n'));
  await page.getByLabel('Read dates').check();
  await page.getByRole('button', { name: 'Add to list' }).click();
  const before = await page.evaluate(() => localStorage.getItem('blog.tasks.v1'));

  await page.getByLabel('New task').fill('Draft');
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('cafe');
  await page.getByRole('button', { name: 'Plan tasks' }).press('Enter');
  const planner = page.getByRole('dialog');
  const all = planner.getByLabel('Select all');
  await expect(all).toBeFocused();
  await all.press('Space');
  await expect(planner.getByRole('status')).toHaveText('102 of 102 selected');
  await expect(planner.getByRole('listitem')).toHaveCount(100);
  await planner.getByText('Show more active tasks').press('Enter');
  const later = planner.getByLabel('Café 100', { exact: true });
  await expect(later).toBeFocused();
  await expect(later).toBeChecked();
  await later.press('Space');
  await expect(all).toHaveJSProperty('indeterminate', true);
  await all.press('Tab');
  await page.keyboard.press('Enter');
  const due = planner.getByLabel('Due date', { exact: true });
  await expect(due).toBeFocused();
  await due.fill('2099-01-09');
  await planner.getByText('Apply date').press('Enter');

  await expect(page.getByRole('searchbox')).toHaveValue('cafe');
  await expect(page.getByLabel('New task')).toHaveValue('Draft');
  await expect(page.getByText('101 tasks updated')).toBeVisible();
  const expected = JSON.parse(before);
  for (const task of expected) {
    if (task.title.startsWith('Café') && !task.done && task.title !== 'Café 100') {
      task.due = '2099-01-09';
    }
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('blog.tasks.v1')))).toEqual(expected);
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBe(before);
});

test('removing dates requires an explicit choice and respects the selected calendar day', async ({ page }) => {
  await page.getByRole('button', { name: 'Paste list' }).click();
  await page.getByLabel('One task per line').fill('Trip (due 2099-01-08)\nTrip (due 2099-01-09)');
  await page.getByLabel('Read dates').check();
  await page.getByRole('button', { name: 'Add to list' }).click();
  await page.getByRole('button', { name: 'Calendar' }).click();
  const open = page.getByRole('button', { name: 'Plan tasks' });
  await open.click();
  const planner = page.getByRole('dialog');
  await planner.getByLabel('Select all').check();
  await expect(planner.getByRole('status')).toHaveText('1 of 1 selected');
  const due = planner.getByLabel('Due date', { exact: true });
  await due.fill('2099-01-08');
  await expect(planner.getByText('Apply date')).toBeDisabled();
  await planner.getByText('Tomorrow').click();
  await expect(planner.getByText('Apply date')).toBeEnabled();
  await due.clear();
  await expect(planner.getByText('Apply date')).toBeDisabled();
  await planner.getByText('No date', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.click();
  await expect(planner.getByLabel('Select all')).not.toBeChecked();
  await planner.getByLabel('Select all').check();
  await planner.getByText('No date', { exact: true }).click();
  await planner.getByText('Remove dates').click();
  await expect(open).toBeDisabled();
  await expect(page.getByText('No active tasks for this day.')).toBeVisible();
  await page.reload();
  await expect(page.locator('#list time:visible')).toHaveAttribute('datetime', '2099-01-09');
});

test('a change in another tab blocks a stale plan', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(home);
  await page.getByRole('button', { name: 'Plan tasks' }).click();
  const planner = page.getByRole('dialog');
  await planner.getByLabel('Select all').check();
  await planner.getByText('Today', { exact: true }).click();
  await expect(planner.getByText('Apply date')).toBeEnabled();
  await other.getByRole('checkbox', { name: 'Redo the design' }).check();
  await expect(planner.getByRole('alert')).toContainText('The list changed');
  await expect(planner.getByText('Apply date')).toBeDisabled();
  await expect(planner.getByText('Cancel')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Search tasks' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Plan tasks' })).toBeDisabled();
  await expect(page.locator('#count')).toHaveText('2 of 2 done');
});
