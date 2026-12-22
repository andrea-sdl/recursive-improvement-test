const storageKey = 'blog.tasks.v1';
const conflictWarning = 'Another tab changed the list. Copy your unsaved changes before reloading.';
const storageWarning = document.querySelector('#storage-warning');
const list = document.querySelector('#list');
const template = document.querySelector('#task');
const titleInput = document.querySelector('#title');
const progress = document.querySelector('progress');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');
const filters = document.querySelectorAll('.filters button');
const clearButton = document.querySelector('#clear');
const dialog = document.querySelector('dialog');
const editInput = dialog.querySelector('input');
const editWarning = dialog.querySelector('#edit-warning');
const saveButton = dialog.querySelector('[value="save"]');
const notice = document.querySelector('#notice');

let savedList;
let unsaved = false;
let tasks = loadTasks() ?? readTasks(null);
let filter = 'all';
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
    storageWarning.hidden = true;
    return items;
  } catch {
    showWarning('Couldn’t read the saved list. Changing this list will replace it.');
  }
}

function refreshTasks() {
  const updated = loadTasks();
  if (!updated) return;
  tasks = updated;

  // Row positions and deleted task indexes belong to the previous list.
  const focused = document.activeElement;
  const lostFocus = list.contains(focused) || notice.contains(focused);
  removed = [];
  notice.hidden = true;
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

function saveTasks() {
  unsaved = true;
  try {
    // A storage event can still be queued when the user acts.
    if (localStorage.getItem(storageKey) !== savedList) {
      showWarning(conflictWarning);
    } else {
      const saved = JSON.stringify(tasks);
      localStorage.setItem(storageKey, saved);
      savedList = saved;
      unsaved = false;
      storageWarning.hidden = true;
    }
  } catch {
    showWarning('Couldn’t save your changes. They’ll last until you reload.');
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
  for (const button of filters) {
    button.setAttribute('aria-pressed', String(button.value === filter));
  }

  list.replaceChildren();
  for (const [position, task] of tasks.filter(isVisible).entries()) {
    list.append(createRow(task, position));
  }

  empty.hidden = list.childElementCount > 0;
  empty.textContent = 'Your list is empty. Add a task above.';
  if (filter === 'completed') empty.textContent = 'No completed tasks yet.';
  if (filter === 'active') empty.textContent = 'No active tasks.';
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
  removed = [];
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

function dismissNotice() {
  removed = [];
  notice.hidden = true;
  titleInput.focus();
}

document.querySelector('#cancel').addEventListener('click', () => dialog.close());
document.querySelector('#dismiss').addEventListener('click', dismissNotice);
document.querySelector('#undo').addEventListener('click', () => {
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

for (const button of filters) {
  button.addEventListener('click', () => {
    filter = button.value;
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

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) refreshTasks();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshTasks();
});

render();
