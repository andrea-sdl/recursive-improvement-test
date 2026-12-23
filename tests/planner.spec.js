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

test('shift matching deadlines across leap day without changing gaps or undated tasks', async ({ page }) => {
  await page.getByText('Paste list', { exact: true }).click();
  await page.getByLabel('One task per line').fill([
    'Trip tickets (due 2028-02-28)',
    'Trip dinner (due 2028-03-01)',
    'Trip hotel (due 2028-02-28)',
    'Trip ideas',
    '- [x] Trip map (due 2028-02-28)',
    'Other (due 2028-03-01)'
  ].join('\n'));
  await page.getByLabel('Read dates').check();
  await page.getByText('Add to list').click();
  const before = await page.evaluate(() => localStorage.getItem('blog.tasks.v1'));
  await page.getByLabel('New task').fill('Draft');
  await page.getByRole('button', { name: 'Search tasks' }).click();
  await page.getByRole('searchbox').fill('trip');
  await page.getByRole('button', { name: 'Plan tasks' }).press('Enter');

  const planner = page.getByRole('dialog');
  const all = planner.getByLabel('Select all');
  await all.press('Space');
  await all.press('Shift+Tab');
  await page.keyboard.press('ArrowRight');
  await expect(planner.getByRole('radio', { name: 'Shift dates' })).toBeChecked();
  await expect(planner.getByRole('status')).toHaveText('3 of 3 selected');
  await planner.getByRole('checkbox', { name: /Trip hotel/ }).uncheck();
  const dates = planner.locator('time:visible');
  await expect(dates).toHaveText([
    'Feb 28, 2028', '→ Feb 29, 2028', 'Mar 1, 2028', '→ Mar 2, 2028', 'Feb 28, 2028'
  ]);
  await all.press('Tab');
  await page.keyboard.press('Enter');
  const days = planner.getByRole('spinbutton', { name: 'Days' });
  await expect(days).toBeFocused();
  await days.fill('2');
  await planner.getByLabel('Direction').selectOption({ label: 'Earlier' });
  await expect(dates).toHaveText([
    'Feb 28, 2028', '→ Feb 26, 2028', 'Mar 1, 2028', '→ Feb 28, 2028', 'Feb 28, 2028'
  ]);
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBe(before);
  await days.press('Enter');
  await expect(page.getByText('2 tasks updated')).toBeVisible();
  await expect(page.getByLabel('New task')).toHaveValue('Draft');
  await expect(page.getByRole('searchbox')).toHaveValue('trip');
  const expected = JSON.parse(before);
  expected.find(task => task.title === 'Trip tickets').due = '2028-02-26';
  expected.find(task => task.title === 'Trip dinner').due = '2028-02-28';
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('blog.tasks.v1')))).toEqual(expected);
  await page.getByRole('button', { name: 'Undo' }).press('Enter');
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('blog.tasks.v1'))).toBe(before);
});

test('one out-of-range deadline beyond the first batch blocks the entire move', async ({ page }) => {
  const lines = Array(100).fill('New Year (due 2028-01-01)');
  lines.push('Last day (due 9999-12-31)');
  await page.getByText('Paste list', { exact: true }).click();
  await page.getByLabel('One task per line').fill(lines.join('\n'));
  await page.getByLabel('Read dates').check();
  await page.getByText('Add to list').click();
  await page.getByRole('button', { name: 'Plan tasks' }).click();
  const planner = page.getByRole('dialog');
  await planner.getByText('Shift dates', { exact: true }).click();
  await planner.getByLabel('Select all').check();
  await expect(planner.getByRole('listitem')).toHaveCount(100);
  await expect(planner.getByRole('alert')).toContainText('9999');
  const move = planner.getByRole('button', { name: 'Move dates' });
  await expect(move).toBeDisabled();
  await planner.getByLabel('Direction').selectOption({ label: 'Earlier' });
  const days = planner.getByRole('spinbutton');
  for (const invalid of ['', '0', '-1', '1.5', '999999999']) {
    await days.fill(invalid);
    await expect(move).toBeDisabled();
    await expect(planner.locator('time + time:visible')).toHaveCount(0);
  }
  await days.fill('1');
  await planner.getByText('Show more active tasks').click();
  await expect(planner.getByRole('listitem').last()).toContainText('→ Dec 30, 9999');
  await move.click();
  await expect(page.getByText('101 tasks updated')).toBeVisible();
  await page.reload();
  await expect(page.locator('#list time:visible').first()).toHaveAttribute('datetime', '2027-12-31');
  await page.getByText('Show more tasks').click();
  await expect(page.locator('#list time').last()).toHaveAttribute('datetime', '9999-12-30');
});
