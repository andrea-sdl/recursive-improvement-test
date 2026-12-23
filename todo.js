const storageKey = 'blog.tasks.v1';
const conflictWarning = 'Another tab changed the list. Copy your unsaved changes before reloading.';
const storageWarning = document.querySelector('#storage-warning');
const list = document.querySelector('#list');
const moreButton = document.querySelector('#more');
const batchSize = 100;
const template = document.querySelector('#task');
const titleInput = document.querySelector('#title');
const pasteDialog = document.querySelector('#paste');
const setDateButton = document.querySelector('#set-date');
const newDate = document.querySelector('#new-date');
const newDue = setupDates(newDate);
const progress = document.querySelector('progress');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');
const filters = document.querySelectorAll('.filters button[value]');
const schedule = document.querySelector('.schedule');
const searchToggle = document.querySelector('#search-toggle');
const planButton = document.querySelector('#plan');
const planner = document.querySelector('#planner');
const exportButton = document.querySelector('#export');
const checklist = document.querySelector('#checklist');
const taskSearch = document.querySelector('#task-search');
const searchInput = taskSearch.querySelector('input');
const results = document.querySelector('#results');
const clearButton = document.querySelector('#clear');
const dialog = document.querySelector('#editor');
const editForm = document.querySelector('#edit-task');
const editInput = dialog.querySelector('input');
const editDue = setupDates(dialog.querySelector('.dates'));
const editWarning = dialog.querySelector('#edit-warning');
const saveButton = dialog.querySelector('[value="save"]');
const notice = document.querySelector('#notice');
const backup = document.querySelector('#backup');
const backupFile = document.querySelector('#backup-file');
const preview = document.querySelector('#preview');
const sample = document.querySelector('#sample');
const backupError = document.querySelector('#backup-error');
const restoreButton = document.querySelector('#restore');
const downloadOriginal = document.querySelector('#download-original');

let savedList;
let unsaved = false;
let unreadable = false;
let pendingRestore;
let previousTasks;
let tasks = loadTasks() ?? readTasks(null);
let filter = 'all';
let query = '';
let matchingTasks = [];
let visibleLimit = batchSize;
let removed = [];
let today = localDay();
let tomorrow = localDay(1);
let midnightTimer;

// Date fields hold calendar days, independent of the browser's UTC offset.
function localDay(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function setupDates(container) {
  container.append(document.querySelector('#date-controls').content.cloneNode(true));
  const input = container.querySelector('input');
  container.querySelector('.today').addEventListener('click', () => {
    input.value = localDay();
  });
  container.querySelector('.tomorrow').addEventListener('click', () => {
    input.value = localDay(1);
  });
  container.querySelector('.remove-date').addEventListener('click', () => {
    input.value = '';
    if (container !== newDate) {
      input.focus();
      return;
    }
    resetNewDate();
    setDateButton.focus();
  });
  return input;
}

function resetNewDate() {
  newDue.value = '';
  resetRepeat();
  newDate.hidden = true;
  setDateButton.hidden = false;
}

function showNewDate() {
  setDateButton.hidden = true;
  newDate.hidden = false;
  updateRepeat();
}

setDateButton.addEventListener('click', () => {
  showNewDate();
  newDue.focus();
});

function setDueDate(task, value) {
  if (value) task.due = value;
  else delete task.due;
}

const dateFormat = new Intl.DateTimeFormat('en', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
});
const weekdayFormat = new Intl.DateTimeFormat('en', {
  weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC'
});

function dueLabel(task) {
  let format = dateFormat;
  if (filter === 'calendar' && weekView.checked) format = weekdayFormat;
  const date = format.format(new Date(task.due));
  if (task.done) return `Due ${date}`;
  if (task.due < today) return `Overdue · ${date}`;
  if (task.due === today) return 'Due today';
  if (task.due === tomorrow) return 'Due tomorrow';
  return `Due ${date}`;
}

function loadTasks() {
  let saved;
  try {
    saved = localStorage.getItem(storageKey);
  } catch {
    showWarning('Browser storage is unavailable. Changes will last until you reload.');
    return;
  }
  if (saved === savedList) return;
  if (unsaved) {
    showWarning(conflictWarning);
    return;
  }

  savedList = saved;
  try {
    const items = readTasks(saved);
    unreadable = false;
    downloadOriginal.hidden = true;
    storageWarning.hidden = true;
    return items;
  } catch {
    unreadable = true;
    downloadOriginal.hidden = false;
    showWarning('Couldn’t read the saved list. Changes stay in this tab until reload. Use Backups to replace the saved data.');
  }
}

function refreshTasks() {
  const before = savedList;
  const updated = loadTasks();
  if (backup.open && before !== savedList) {
    resetPreview();
    backupFile.value = '';
    backupFile.focus();
    showBackupError('The saved list changed in another tab. Check the list before choosing a file again.');
  }
  if (!updated) return;
  tasks = updated;
  visibleLimit = batchSize;

  // Row positions and deleted task indexes belong to the previous list.
  const focused = document.activeElement;
  const lostFocus = list.contains(focused) || notice.contains(focused) || focused === moreButton;
  clearNotice();
  if (dialog.open) {
    editWarning.hidden = false;
    saveButton.disabled = true;
  }
  render();
  if (lostFocus || (focused === clearButton && clearButton.disabled)) {
    if (query) searchInput.focus({ preventScroll: true });
    else titleInput.focus({ preventScroll: true });
  }
}

function showWarning(message) {
  storageWarning.textContent = message;
  storageWarning.hidden = false;
}

function writeTasks(items) {
  try {
    // A storage event can still be queued when the user acts.
    if (localStorage.getItem(storageKey) !== savedList) {
      return conflictWarning;
    }
    const saved = JSON.stringify(items);
    localStorage.setItem(storageKey, saved);
    savedList = saved;
    unsaved = false;
    unreadable = false;
    downloadOriginal.hidden = true;
    storageWarning.hidden = true;
  } catch {
    return 'Couldn’t save the list in this browser.';
  }
}

function saveTasks() {
  // Restoring an old list after an edit would discard the new work.
  if (previousTasks) clearNotice();
  unsaved = true;
  if (!unreadable) {
    const error = writeTasks(tasks);
    if (error) showWarning(error + ' Changes stay in this tab until reload.');
  }
  render();
}

function matchesSearch(task) {
  return !query || searchText(task.title).includes(query);
}

function render() {
  const completed = tasks.filter(task => task.done).length;
  const summary = `${completed} of ${tasks.length} done`;
  // Avoid repeating the whole-list announcement on every search keystroke.
  if (summary !== count.textContent) {
    count.textContent = summary;
    progress.max = tasks.length || 1;
    progress.value = completed;
  }

  let found = tasks;
  let done = completed;
  if (query) {
    found = tasks.filter(matchesSearch);
    done = found.filter(task => task.done).length;
  }
  const byDate = { due: [], upcoming: [] };
  for (const task of found) {
    const group = scheduleFilter(task, today);
    if (group) byDate[group].push(task);
  }
  const dateView = filter === 'due' || filter === 'upcoming' || filter === 'calendar';
  calendar.hidden = filter !== 'calendar';
  if (calendar.hidden) selectedDay = undefined;
  schedule.hidden = !dateView && !tasks.some(task => task.due);
  const totals = {
    all: found.length,
    active: found.length - done,
    completed: done,
    due: byDate.due.length,
    upcoming: byDate.upcoming.length
  };
  for (const button of filters) {
    button.setAttribute('aria-pressed', String(button.value === filter));
    const total = button.querySelector('span');
    if (total) total.textContent = totals[button.value];
  }

  matchingTasks = found;
  if (filter === 'active') matchingTasks = found.filter(task => !task.done);
  if (filter === 'completed') matchingTasks = found.filter(task => task.done);
  if (filter === 'calendar') matchingTasks = renderCalendar(byDate.due.concat(byDate.upcoming));
  else if (dateView) matchingTasks = byDate[filter].sort((a, b) => a.due.localeCompare(b.due));
  planButton.disabled = !matchingTasks.some(task => !task.done);
  if (planner.open) invalidatePlan();
  exportButton.disabled = matchingTasks.length === 0;
  if (matchingTasks.some(task => task.due && !task.done)) {
    exportButton.title = 'Export checklist or calendar file';
  } else {
    exportButton.title = 'Export checklist';
  }
  if (checklist.open) document.querySelector('#checklist-change').hidden = false;
  clearButton.hidden = dateView;
  clearButton.disabled = done === 0;
  clearButton.textContent = 'Clear completed';
  let description = '';
  if (query) {
    if (filter === 'active') clearButton.disabled = true;
    clearButton.textContent = 'Clear completed matches';
    const total = matchingTasks.length;
    description = `${total} matches`;
    if (total === 1) description = '1 match';
  }
  if (filter === 'calendar') {
    if (!query) description = activeCount(matchingTasks.length);
    if (!weekView.checked) description = `${calendarScope} · ${description}`;
  } else if (dateView) {
    if (description) description += ' · ';
    if (filter === 'due') description += 'Active tasks due today or earlier, oldest first.';
    else description += 'Active tasks due after today, soonest first.';
  }
  results.textContent = description;

  list.replaceChildren();
  appendVisibleTasks();

  empty.hidden = list.childElementCount > 0;
  empty.textContent = 'Your list is empty. Add a task above.';
  if (filter === 'completed') empty.textContent = 'No completed tasks yet.';
  if (filter === 'active') empty.textContent = 'No active tasks.';
  if (filter === 'due') empty.textContent = 'You’re caught up for today.';
  if (filter === 'upcoming') empty.textContent = 'No tasks due after today.';
  if (filter === 'calendar') empty.textContent = 'No active tasks for this day.';
  if (filter === 'calendar' && weekView.checked) empty.textContent = 'No active tasks for this week.';
  if (query) empty.textContent = 'Try another search or change the filter.';
}

// A small JSON file can still contain many thousands of tasks.
function appendVisibleTasks() {
  const end = Math.min(visibleLimit, matchingTasks.length);
  for (let position = list.childElementCount; position < end; position++) {
    list.append(createRow(matchingTasks[position], position));
  }
  moreButton.hidden = end === matchingTasks.length;
}

function createRow(task, position) {
  const row = template.content.firstElementChild.cloneNode(true);
  const checkbox = row.querySelector('input');
  const edit = row.querySelector('.edit');
  const deleteButton = row.querySelector('.delete');
  row.querySelector('.task-text span').textContent = task.title;
  if (task.due) {
    const time = row.querySelector('time');
    time.id = `due-${position}`;
    time.dateTime = task.due;
    time.textContent = dueLabel(task);
    time.classList.toggle('overdue', !task.done && task.due < today);
    time.hidden = false;
    checkbox.setAttribute('aria-label', task.title);
    checkbox.setAttribute('aria-describedby', time.id);
  }
  checkbox.checked = task.done;
  edit.setAttribute('aria-label', `Edit ${task.title}`);
  deleteButton.setAttribute('aria-label', `Delete ${task.title}`);

  checkbox.addEventListener('change', () => {
    task.done = checkbox.checked;
    saveTasks();
    focusRow(position);
  });
  edit.addEventListener('click', () => {
    editInput.value = task.title;
    editDue.value = task.due || '';
    editWarning.hidden = true;
    saveButton.disabled = false;
    dialog.showModal();
    editInput.select();
    // Persist during submit. A reload can happen before the close event fires.
    editForm.onsubmit = event => {
      event.preventDefault();
      if (!edit.isConnected) return;
      task.title = editInput.value.trim();
      setDueDate(task, editDue.value);
      dialog.close();
      saveTasks();
      const moved = matchingTasks.indexOf(task);
      if (moved >= 0 && moved < visibleLimit) focusRow(moved, '.edit');
      else focusRow(position, '.edit');
    };
  });
  deleteButton.addEventListener('click', () => {
    removeTasks(item => item === task);
    focusRow(position);
  });
  return row;
}

function focusRow(position, control = 'input') {
  const row = list.children[position] || list.lastElementChild;
  let target = row?.querySelector(control);
  if (!target && query) target = searchInput;
  if (!target && filter === 'calendar') target = days.querySelector('[aria-pressed="true"]');
  if (!target) target = titleInput;
  target.focus();
}

function removeTasks(matches) {
  clearNotice();
  tasks = tasks.filter((task, index) => {
    if (!matches(task)) return true;
    removed.push({ task, index });
    return false;
  });
  saveTasks();
  notice.hidden = false;
  notice.querySelector('span').textContent = 'Task deleted';
  if (removed.length > 1) {
    notice.querySelector('span').textContent = `${removed.length} tasks deleted`;
  }
}

function clearNotice() {
  removed = [];
  previousTasks = undefined;
  notice.hidden = true;
}

function dismissNotice() {
  clearNotice();
  titleInput.focus();
}

document.querySelector('#cancel').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (!editWarning.hidden) titleInput.focus();
});
document.querySelector('#dismiss').addEventListener('click', dismissNotice);
document.querySelector('#undo').addEventListener('click', () => {
  if (previousTasks) tasks = previousTasks;
  if (removed.length) {
    // Merge in one pass so clearing thousands of matches is cheap to undo.
    const restored = [];
    let kept = 0;
    for (const { task, index } of removed) {
      while (restored.length < index) {
        restored.push(tasks[kept]);
        kept++;
      }
      restored.push(task);
    }
    tasks = restored.concat(tasks.slice(kept));
  }
  resetSearch();
  filter = 'all';
  saveTasks();
  dismissNotice();
});

clearButton.addEventListener('click', () => {
  removeTasks(task => task.done && matchesSearch(task));
  document.querySelector('#undo').focus();
});

function resetSearch() {
  query = '';
  searchInput.value = '';
  taskSearch.hidden = true;
  searchToggle.setAttribute('aria-expanded', 'false');
}

function closeSearch() {
  resetSearch();
  visibleLimit = batchSize;
  render();
  searchToggle.focus();
}

searchToggle.addEventListener('click', () => {
  if (!taskSearch.hidden) {
    closeSearch();
    return;
  }
  taskSearch.hidden = false;
  searchToggle.setAttribute('aria-expanded', 'true');
  searchInput.focus();
});

document.querySelector('#close-search').addEventListener('click', closeSearch);
taskSearch.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.isComposing) return;
  event.preventDefault();
  closeSearch();
});

searchInput.addEventListener('input', () => {
  query = searchText(searchInput.value);
  visibleLimit = batchSize;
  render();
});

moreButton.addEventListener('click', () => {
  const firstNewRow = list.childElementCount;
  visibleLimit += batchSize;
  appendVisibleTasks();
  focusRow(firstNewRow);
});

for (const button of filters) {
  button.addEventListener('click', () => {
    filter = button.value;
    visibleLimit = batchSize;
    render();
    if (filter === 'calendar') days.querySelector('[aria-pressed="true"]').focus();
  });
}

document.querySelector('#add-task').addEventListener('submit', event => {
  event.preventDefault();
  const task = { title: titleInput.value.trim(), done: false };
  if (frequency.value) {
    const dates = updateRepeat();
    if (!dates.length) return;
    const items = dates.map(due => ({ ...task, due }));
    titleInput.value = '';
    resetNewDate();
    addGroup(items, filter === 'calendar');
    return;
  }
  setDueDate(task, newDue.value);
  tasks.push(task);
  resetSearch();
  if (filter === 'calendar' && task.due) setCalendarDay(task.due);
  else if (filter !== 'active' && filter !== scheduleFilter(task, today)) filter = 'all';
  saveTasks();
  titleInput.value = '';
  resetNewDate();
  titleInput.focus();
});

function openPaste(text = '') {
  resetPastePreview(text);
  pasteDialog.showModal();
}

document.querySelector('#paste-list').addEventListener('click', () => openPaste());
document.querySelector('#cancel-paste').addEventListener('click', () => pasteDialog.close());
titleInput.addEventListener('paste', event => {
  // Leave ordinary pastes and edits to an existing draft to the browser.
  if (titleInput.value || !newDate.hidden) return;
  const text = event.clipboardData?.getData('text/plain');
  if (!text || !/[\r\n]/.test(text.trim())) return;
  event.preventDefault();
  openPaste(text);
});

function offerUndo(before, message) {
  previousTasks = before;
  notice.hidden = false;
  notice.querySelector('span').textContent = message;
  document.querySelector('#undo').focus();
}

pasteDialog.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  const items = readPastedTasks();
  if (!items.length) return;
  pasteDialog.close();
  addGroup(items);
});

function addGroup(items, keepCalendar = false) {
  refreshTasks();
  const before = tasks;
  clearNotice();
  tasks = tasks.concat(items);
  resetSearch();
  if (keepCalendar) setCalendarDay(items[0].due);
  else filter = 'all';
  visibleLimit = batchSize;
  saveTasks();
  let message = `${items.length} tasks added`;
  if (items.length === 1) message = '1 task added';
  offerUndo(before, message);
}

function downloadFile(contents, filename, type = 'application/json') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([contents], { type }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

document.querySelector('#download').addEventListener('click', () => {
  downloadFile(JSON.stringify(tasks), 'tasks.json');
});
downloadOriginal.addEventListener('click', () => {
  downloadFile(savedList, 'unreadable-tasks.json');
});

function resetPreview() {
  pendingRestore = undefined;
  resetRecovery();
  restoreButton.disabled = true;
  backupError.hidden = true;
  preview.textContent = '';
  sample.replaceChildren();
}

function showBackupError(message) {
  backupError.textContent = message;
  backupError.hidden = false;
}

document.querySelector('#backups').addEventListener('click', () => {
  backup.showModal();
});

backup.addEventListener('close', () => {
  backupFile.value = '';
  restoreMethod.querySelector('[value="replace"]').checked = true;
  resetPreview();
});

backupFile.addEventListener('change', async () => {
  resetPreview();
  const file = backupFile.files[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    showBackupError('Choose a JSON file no larger than 8 MB.');
    return;
  }

  let items;
  try {
    const contents = await file.text();
    items = readTasks(contents).map(({ title, done, due }) => ({ title, done, due }));
  } catch {
    if (backupFile.files[0] === file) {
      showBackupError('Couldn’t read this backup. Choose a JSON file saved with Download list.');
    }
    return;
  }
  if (!backup.open || backupFile.files[0] !== file) return;

  pendingRestore = items;
  const completed = items.filter(task => task.done).length;
  preview.textContent = `Replace your list with this backup? ${completed} of ${items.length} done.`;
  if (!items.length) preview.textContent = 'This backup is empty. Replacing your list will remove all tasks.';
  if (unreadable) preview.textContent += ' This permanently replaces the unreadable data.';
  for (const task of items.slice(0, 3)) {
    const row = document.createElement('li');
    row.textContent = backupTaskLabel(task);
    sample.append(row);
  }
  if (items.length > 3) preview.textContent += ' First three tasks shown below.';
  restoreMethod.hidden = unreadable;
  showRestoreMethod();
});

function backupTaskLabel(task) {
  let label = task.title;
  if (task.due) label += ` · Due ${dateFormat.format(new Date(task.due))}`;
  if (task.done) label += ' (completed)';
  return label;
}

restoreButton.addEventListener('click', () => {
  if (!pendingRestore) return;
  const canUndo = !unreadable;
  let next = pendingRestore;
  let message = 'List restored';
  if (!recovery.hidden) {
    const additions = pendingRestore.filter(task => recoverySelection.has(task));
    if (!additions.length || unreadable) return;
    next = tasks.concat(additions);
    message = `${additions.length} tasks recovered`;
    if (additions.length === 1) message = '1 task recovered';
  }
  const error = writeTasks(next);
  if (error) {
    showBackupError(error + ' Your list hasn’t changed.');
    return;
  }
  clearNotice();
  const before = tasks;
  tasks = next;
  resetSearch();
  filter = 'all';
  visibleLimit = batchSize;
  render();
  backup.close();
  if (canUndo) {
    offerUndo(before, message);
  } else {
    titleInput.focus();
  }
});

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) refreshTasks();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshTasks();
});

function refreshDay() {
  clearTimeout(midnightTimer);
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  midnightTimer = setTimeout(refreshDay, Math.max(100, midnight - Date.now()));
  const current = localDay();
  if (today === current) return;
  // The editor uses its original row to detect changes from another tab.
  if (dialog.open) {
    dialog.addEventListener('close', refreshDay, { once: true });
    return;
  }
  today = current;
  tomorrow = localDay(1);
  if (calendar.hidden && !tasks.some(task => task.due)) return;
  const focused = document.activeElement;
  const row = focused.closest('#list li');
  const position = Array.from(list.children).indexOf(row);
  const focusedTask = matchingTasks[position];
  render();
  if (focused === moreButton && moreButton.hidden) focusRow(0);
  if (row) {
    let control = 'input';
    if (focused.matches('.edit')) control = '.edit';
    if (focused.matches('.delete')) control = '.delete';
    // At midnight the first few upcoming tasks can leave the view together.
    const updatedPosition = matchingTasks.indexOf(focusedTask);
    if (updatedPosition >= 0 && updatedPosition < visibleLimit) focusRow(updatedPosition, control);
    else focusRow(0);
  }
}

window.addEventListener('focus', refreshDay);
window.addEventListener('pageshow', refreshDay);
refreshDay();
render();
