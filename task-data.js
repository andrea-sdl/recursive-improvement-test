// Compare Latin letters without accents while preserving marks in other scripts.
function searchText(text) {
  return text.trim().toLowerCase().normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC');
}

// Match the calendar days accepted by the date fields. Date.parse alone
// silently moves dates such as February 30 into the following month.
function validDueDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) {
    return false;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function scheduleFilter(task, today) {
  if (task.done || !task.due) return;
  if (task.due <= today) return 'due';
  return 'upcoming';
}

// Calendar days have no local time, even across daylight saving changes.
function shiftDay(day, offset) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + offset);
  const year = date.getUTCFullYear();
  if (year >= 1 && year <= 9999) return date.toISOString().slice(0, 10);
}

// Keep the requested day separate from the date shown in a shorter month.
function adjacentMonth(day, offset, preferredDay) {
  const date = new Date(day);
  date.setUTCMonth(date.getUTCMonth() + offset + 1, 0);
  date.setUTCDate(Math.min(preferredDay, date.getUTCDate()));
  const year = date.getUTCFullYear();
  if (year >= 1 && year <= 9999) return date.toISOString().slice(0, 10);
}

function weekBounds(day) {
  const weekday = new Date(day).getUTCDay() || 7;
  return {
    start: shiftDay(day, 1 - weekday),
    // The last supported year ends on a Friday.
    end: shiftDay(day, 7 - weekday) || '9999-12-31'
  };
}

function nearbyDeadlines(dates, start, end = start) {
  let earlier;
  let later;
  for (const day of dates) {
    if (day < start && (!earlier || day > earlier)) earlier = day;
    if (day > end && (!later || day < later)) later = day;
  }
  return { earlier, later };
}

function readTasks(saved) {
  if (saved === null) {
    return [
      { title: 'Redo the design', done: false },
      { title: 'Work on the blog', done: true }
    ];
  }

  const items = JSON.parse(saved);
  const valid = Array.isArray(items) && items.every(item =>
    typeof item?.title === 'string' && item.title.trim() && typeof item.done === 'boolean' &&
    (item.due === undefined || validDueDate(item.due))
  );
  if (!valid) throw new TypeError('Invalid task list');
  return items;
}
