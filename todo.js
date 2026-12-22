const storageKey = 'blog.tasks.v1';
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
const notice = document.querySelector('#notice');

let tasks = loadTasks();
let filter = 'all';
let removed = [];

function loadTasks() {
  const starterTasks = [
    { title: 'Redo the design', done: false },
    { title: 'Work on the blog', done: true }
  ];

  let saved;
  try {
    saved = localStorage.getItem(storageKey);
  } catch {
    showWarning('Browser storage is unavailable. Changes will last until you reload.');
    return starterTasks;
  }
  if (saved === null) return starterTasks;

  try {
    const items = JSON.parse(saved);
    const valid = Array.isArray(items) && items.every(item =>
      typeof item?.title === 'string' && item.title.trim() && typeof item.done === 'boolean'
    );
    if (valid) return items;
  } catch {
    // Treat unreadable JSON and invalid task records the same way.
  }
  showWarning('Couldn’t read the saved list. Changing the starter tasks will replace it.');
  return starterTasks;
}

function showWarning(message) {
  storageWarning.textContent = message;
  storageWarning.hidden = false;
}

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    storageWarning.hidden = true;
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
    dialog.returnValue = '';
    dialog.showModal();
    editInput.select();
    dialog.onclose = () => {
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

render();
