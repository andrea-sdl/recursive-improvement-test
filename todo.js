const storageKey = 'blog.tasks.v1';
const conflictWarning = 'Another tab changed the list. Copy your unsaved changes before reloading.';
const storageWarning = document.querySelector('#storage-warning');
const list = document.querySelector('#list');
const moreButton = document.querySelector('#more');
const batchSize = 100;
const template = document.querySelector('#task');
const titleInput = document.querySelector('#title');
const progress = document.querySelector('progress');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');
const filters = document.querySelectorAll('.filters button');
const clearButton = document.querySelector('#clear');
const dialog = document.querySelector('#editor');
const editInput = dialog.querySelector('input');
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
let visibleLimit = batchSize;
let removed = [];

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
    titleInput.focus({ preventScroll: true });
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
  // Undoing a replacement after an edit would discard the new work.
  if (previousTasks) clearNotice();
  unsaved = true;
  if (!unreadable) {
    const error = writeTasks(tasks);
    if (error) showWarning(error + ' Changes stay in this tab until reload.');
  }
  render();
}

function isVisible(task) {
  if (filter === 'active') return !task.done;
  if (filter === 'completed') return task.done;
  return true;
}

function render() {
  const completed = tasks.filter(task => task.done).length;
  count.textContent = `${completed} of ${tasks.length} done`;
  progress.max = tasks.length || 1;
  progress.value = completed;
  clearButton.disabled = completed === 0;
  const totals = { all: tasks.length, active: tasks.length - completed, completed };
  for (const button of filters) {
    button.setAttribute('aria-pressed', String(button.value === filter));
    button.querySelector('span').textContent = totals[button.value];
  }

  list.replaceChildren();
  appendVisibleTasks();

  empty.hidden = list.childElementCount > 0;
  empty.textContent = 'Your list is empty. Add a task above.';
  if (filter === 'completed') empty.textContent = 'No completed tasks yet.';
  if (filter === 'active') empty.textContent = 'No active tasks.';
}

// A small JSON file can still contain many thousands of tasks.
function appendVisibleTasks() {
  const matching = tasks.filter(isVisible);
  const end = Math.min(visibleLimit, matching.length);
  for (let position = list.childElementCount; position < end; position++) {
    list.append(createRow(matching[position], position));
  }
  moreButton.hidden = end === matching.length;
}

function createRow(task, position) {
  const row = template.content.firstElementChild.cloneNode(true);
  const checkbox = row.querySelector('input');
  const edit = row.querySelector('.edit');
  const deleteButton = row.querySelector('.delete');
  row.querySelector('span').textContent = task.title;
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
    editWarning.hidden = true;
    saveButton.disabled = false;
    dialog.returnValue = '';
    dialog.showModal();
    editInput.select();
    dialog.onclose = () => {
      if (!edit.isConnected) {
        titleInput.focus();
        return;
      }
      if (dialog.returnValue !== 'save') return;
      task.title = editInput.value.trim();
      saveTasks();
      focusRow(position, '.edit');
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
  const target = row?.querySelector(control) || titleInput;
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
document.querySelector('#dismiss').addEventListener('click', dismissNotice);
document.querySelector('#undo').addEventListener('click', () => {
  if (previousTasks) tasks = previousTasks;
  for (const { task, index } of removed) {
    tasks.splice(index, 0, task);
  }
  filter = 'all';
  saveTasks();
  dismissNotice();
});

clearButton.addEventListener('click', () => {
  removeTasks(task => task.done);
  document.querySelector('#undo').focus();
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
  });
}

document.querySelector('#add-task').addEventListener('submit', event => {
  event.preventDefault();
  tasks.push({ title: titleInput.value.trim(), done: false });
  if (filter === 'completed') filter = 'all';
  saveTasks();
  titleInput.value = '';
  titleInput.focus();
});

function downloadFile(contents, filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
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
    items = readTasks(contents).map(({ title, done }) => ({ title, done }));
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
    row.textContent = task.title;
    if (task.done) row.textContent += ' (completed)';
    sample.append(row);
  }
  if (items.length > 3) preview.textContent += ' First three tasks shown below.';
  restoreButton.disabled = false;
});

restoreButton.addEventListener('click', () => {
  if (!pendingRestore) return;
  const canUndo = !unreadable;
  const error = writeTasks(pendingRestore);
  if (error) {
    showBackupError(error + ' Your list hasn’t been replaced.');
    return;
  }
  clearNotice();
  if (canUndo) previousTasks = tasks;
  tasks = pendingRestore;
  filter = 'all';
  visibleLimit = batchSize;
  render();
  backup.close();
  if (canUndo) {
    notice.hidden = false;
    notice.querySelector('span').textContent = 'List restored';
    document.querySelector('#undo').focus();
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

render();
