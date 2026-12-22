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
