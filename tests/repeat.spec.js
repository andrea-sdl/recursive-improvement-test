const { test, expect } = require('playwright/test');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const home = pathToFileURL(resolve(__dirname, '../index.html')).href;

test.use({ timezoneId: 'America/Los_Angeles' });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2028-03-01T07:30:00Z') });
  await page.goto(home);
  await page.getByLabel('New task').fill('Review budget');
  await page.getByRole('button', { name: 'Set due date' }).press('Enter');
});

function dates(locator) {
  return locator.evaluateAll(times => times.map(time => time.dateTime));
}

test('monthly dates return to the 31st and the whole series can be undone', async ({ page }) => {
  await page.locator('#new-date input').fill('2028-01-31');
  await page.getByLabel('Repeat').selectOption('monthly');
  const expected = ['2028-01-31', '2028-02-29', '2028-03-31', '2028-04-30'];
  expect(await dates(page.locator('#repeat-dates time'))).toEqual(expected);
  await page.getByLabel('Total tasks').press('Enter');
  expect(await dates(page.locator('#list time:visible'))).toEqual(expected);
  await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('New task')).toBeFocused();
  await page.reload();
  await expect(page.locator('.task-text span')).toHaveText(['Redo the design', 'Work on the blog']);
});

test('yearly tasks keep leap day and can be completed independently', async ({ page }) => {
  await page.getByLabel('Repeat').selectOption('yearly');
  await expect(page.getByRole('button', { name: 'Add tasks' })).toBeDisabled();
  await page.getByRole('button', { name: 'Today' }).click();
  await page.getByLabel('Total tasks').fill('5');
  await page.getByRole('button', { name: 'Add 5 tasks' }).click();
  const copies = page.getByRole('checkbox', { name: 'Review budget' });
  await copies.first().check();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeHidden();
  await page.reload();
  expect(await dates(page.locator('#list time:visible'))).toEqual([
    '2028-02-29', '2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29'
  ]);
  await expect(copies.first()).toBeChecked();
  await expect(copies.nth(1)).not.toBeChecked();
});

test('invalid totals and out-of-range dates never add a partial series', async ({ page }) => {
  await page.locator('#new-date input').fill('9999-10-31');
  const frequency = page.getByLabel('Repeat');
  await frequency.selectOption('monthly');
  const add = page.locator('#add-task .primary');
  await expect(add).toBeDisabled();
  await expect(page.getByRole('status').filter({ hasText: 'after year 9999' })).toBeVisible();
  const total = page.getByLabel('Total tasks');
  await total.fill('3');
  await expect(add).toBeEnabled();
  await frequency.selectOption('daily');
  for (const value of ['', '1', '2.5', '101', '100']) {
    await total.fill(value);
    await expect(add).toBeDisabled();
    await expect(page.locator('#repeat-dates time')).toHaveCount(0);
    await total.press('Enter');
  }
  await expect(page.locator('#count')).toHaveText('1 of 2 done');
  await total.fill('62');
  await expect(page.locator('#repeat-dates time').last()).toHaveAttribute('datetime', '9999-12-31');
  await page.getByRole('button', { name: 'Clear date' }).click();
  await expect(page.getByLabel('Repeat')).toBeHidden();
  await page.getByLabel('New task').press('Enter');
  await expect(page.locator('#list li')).toHaveCount(3);
  await expect(page.locator('#list time:visible')).toHaveCount(0);
});

test('calendar drafts refresh the preview and keep the first day selected', async ({ page }) => {
  await page.getByRole('button', { name: 'Tomorrow' }).click();
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await page.getByRole('button', { name: 'Add for Mar 1' }).click();
  await page.getByLabel('New task').fill('Call');
  await page.getByLabel('Repeat').selectOption('weekly');
  await page.getByLabel('Total tasks').fill('3');
  expect(await dates(page.locator('#repeat-dates time'))).toEqual(['2028-03-01', '2028-03-08', '2028-03-15']);
  await page.getByRole('button', { name: 'Mar 5, 2028, 0 active tasks' }).click();
  await page.getByRole('button', { name: 'Add for Mar 5' }).click();
  await page.getByLabel('Repeat').selectOption('fortnightly');
  expect(await dates(page.locator('#repeat-dates time'))).toEqual(['2028-03-05', '2028-03-19', '2028-04-02']);
  await page.getByRole('button', { name: 'Add 3 tasks' }).click();
  await expect(page.locator('#days [aria-pressed="true"]')).toHaveAttribute('value', '2028-03-05');
  await expect(page.locator('#list time:visible')).toHaveAttribute('datetime', '2028-03-05');
  await page.getByRole('button', { name: /Next deadline/ }).click();
  await expect(page.locator('#list time:visible')).toHaveAttribute('datetime', '2028-03-19');
});

test('a long daily series crosses daylight saving time and undo keeps other tab changes', async ({ page, context }) => {
  await page.locator('#new-date input').fill('2028-03-10');
  await page.getByLabel('Repeat').selectOption('daily');
  await page.getByLabel('Total tasks').fill('100');
  const other = await context.newPage();
  await other.goto(home);
  await other.getByLabel('New task').fill('From another tab');
  await other.keyboard.press('Enter');
  await expect(page.locator('#count')).toHaveText('1 of 3 done');
  await page.getByRole('button', { name: 'Add 100 tasks' }).click();
  await expect(other.locator('#count')).toHaveText('1 of 103 done');
  await other.getByRole('button', { name: 'Show more tasks' }).click();
  const saved = await dates(other.locator('#list time:visible'));
  expect(saved).toHaveLength(100);
  expect(saved.slice(0, 4)).toEqual(['2028-03-10', '2028-03-11', '2028-03-12', '2028-03-13']);
  expect(saved.at(-1)).toBe('2028-06-17');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(other.locator('.task-text span')).toHaveText(['Redo the design', 'Work on the blog', 'From another tab']);
});

test('selected days start on the first match and include a matching end date', async ({ page }) => {
  await page.locator('#new-date input').fill('2028-02-26');
  await page.getByLabel('Repeat').selectOption('custom');
  const preview = page.locator('#repeat-dates time');
  expect(await dates(preview)).toEqual(['2028-02-28', '2028-02-29', '2028-03-01', '2028-03-02']);
  await page.getByRole('checkbox', { name: 'Tuesday' }).press('Space');
  await page.getByRole('checkbox', { name: 'Thursday' }).press('Space');
  await page.getByRole('combobox', { name: 'Ends' }).selectOption('date');
  const end = page.getByLabel('End date');
  await expect(page.getByRole('button', { name: 'Add tasks' })).toBeDisabled();
  await end.fill('2028-03-15');
  const expected = [
    '2028-02-28', '2028-03-01', '2028-03-03', '2028-03-06',
    '2028-03-08', '2028-03-10', '2028-03-13', '2028-03-15'
  ];
  expect(await dates(preview)).toEqual(expected);
  await end.press('Enter');
  expect(await dates(page.locator('#list time:visible'))).toEqual(expected);
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await expect(page.locator('#days [aria-pressed="true"]')).toHaveAttribute('value', '2028-03-01');
  await page.getByText('Week', { exact: true }).click();
  expect(await dates(page.locator('#list time:visible'))).toEqual(expected.slice(0, 3));
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.reload();
  await expect(page.locator('#list li')).toHaveCount(2);
});

test('empty weekday choices and short ranges keep the draft until corrected', async ({ page }) => {
  await page.locator('#new-date input').fill('2028-03-10');
  await page.getByLabel('Repeat').selectOption('custom');
  const days = page.getByRole('group', { name: 'Days of the week' });
  for (const day of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']) {
    await days.getByLabel(day).press('Space');
  }
  await expect(page.locator('#repeat-summary')).toContainText('at least one day');
  await expect(page.locator('#repeat-dates time')).toHaveCount(0);
  await page.getByLabel('New task').press('Enter');
  await expect(page.locator('#list li')).toHaveCount(2);
  await days.getByLabel('Sunday').check();
  await page.getByRole('combobox', { name: 'Ends' }).selectOption('date');
  const end = page.getByLabel('End date');
  for (const date of ['2028-03-09', '2028-03-11', '2028-03-18']) {
    await end.fill(date);
    await expect(page.getByRole('button', { name: 'Add tasks' })).toBeDisabled();
    await expect(page.locator('#repeat-dates time')).toHaveCount(0);
  }
  await end.fill('2028-03-20');
  await page.getByRole('button', { name: 'Add 2 tasks' }).click();
  await page.reload();
  expect(await dates(page.locator('#list time:visible'))).toEqual(['2028-03-12', '2028-03-19']);
  await expect(page.getByRole('checkbox', { name: 'Review budget' })).toHaveCount(2);
});

test('end dates cap long series without truncating them or changing count mode', async ({ page }) => {
  await page.locator('#new-date input').fill('2028-01-01');
  await page.getByLabel('Repeat').selectOption('daily');
  const mode = page.getByRole('combobox', { name: 'Ends' });
  await mode.selectOption('date');
  const end = page.getByLabel('End date');
  await end.fill('2028-04-09');
  await expect(page.locator('#repeat-dates time')).toHaveCount(100);
  await end.fill('2028-04-10');
  await expect(page.locator('#repeat-summary')).toContainText('More than 100');
  await end.press('Enter');
  await expect(page.locator('#list li')).toHaveCount(2);
  await mode.selectOption('count');
  await expect(page.getByLabel('Total tasks')).toHaveValue('4');
  await expect(page.getByRole('button', { name: 'Add 4 tasks' })).toBeEnabled();
  await mode.selectOption('date');
  await expect(end).toHaveValue('2028-04-10');
  await page.getByRole('button', { name: 'Clear date' }).click();
  await page.getByRole('button', { name: 'Set due date' }).click();
  await page.getByLabel('Repeat').selectOption('daily');
  await expect(mode).toHaveValue('count');
  await mode.selectOption('date');
  await expect(end).toHaveValue('');
});

test('monthly ranges stop at the last matching day even at the end of year 9999', async ({ page }) => {
  await page.locator('#new-date input').fill('9999-08-31');
  await page.getByLabel('Repeat').selectOption('monthly');
  await page.getByRole('combobox', { name: 'Ends' }).selectOption('date');
  const end = page.getByLabel('End date');
  await end.fill('9999-12-30');
  const preview = page.locator('#repeat-dates time');
  expect(await dates(preview)).toEqual(['9999-08-31', '9999-09-30', '9999-10-31', '9999-11-30']);
  await end.fill('9999-12-31');
  await expect(preview.last()).toHaveAttribute('datetime', '9999-12-31');
  await page.getByRole('button', { name: 'Add 5 tasks' }).click();
  await expect(page.locator('#list time:visible')).toHaveCount(5);
});
