const restoreMethod = backup.querySelector('#restore-method');
const fullPreview = backup.querySelector('#full-preview');
const recovery = backup.querySelector('#recovery');
const recoverySearch = recovery.querySelector('input[type="search"]');
const recoverAll = recovery.querySelector('#recover-all');
const recoveryStatus = recovery.querySelector('[role="status"]');
const recoveryRows = recovery.querySelector('ul');
const recoverMore = recovery.querySelector('#recover-more');
const recoverySelection = new Set();

let missingTasks;
let recoveryMatches = [];

// Backups have no IDs. Match each existing task once, keeping its current state.
function missingFromList(items, current) {
  const copies = new Map();
  function key(task, done) {
    return JSON.stringify([task.title, task.due, done]);
  }
  for (const task of current) {
    const id = key(task, task.done);
    copies.set(id, (copies.get(id) || 0) + 1);
  }
  function unmatched(task, done) {
    const id = key(task, done);
    const count = copies.get(id);
    if (!count) return true;
    copies.set(id, count - 1);
    return false;
  }
  // Prefer exact copies before accounting for tasks checked off since the backup.
  return items.filter(task => unmatched(task, task.done))
    .filter(task => unmatched(task, !task.done));
}

function resetRecovery() {
  restoreMethod.hidden = true;
  fullPreview.hidden = false;
  recovery.hidden = true;
  restoreButton.textContent = 'Replace list';
  recoverySearch.value = '';
  recoverySelection.clear();
  missingTasks = undefined;
  recoveryMatches = [];
  recoveryRows.replaceChildren();
}

function updateRecovery() {
  const total = recoveryMatches.length;
  const any = recoveryMatches.some(task => recoverySelection.has(task));
  recoverAll.checked = any && recoveryMatches.every(task => recoverySelection.has(task));
  recoverAll.indeterminate = any && !recoverAll.checked;
  recoverAll.disabled = !total;
  let summary = `${total} found · ${recoverySelection.size} selected`;
  if (recoveryMatches !== missingTasks) summary += ' in total';
  if (!missingTasks.length) summary = 'All tasks are already in your list.';
  if (!pendingRestore.length) summary = 'This backup is empty.';
  recoveryStatus.textContent = summary;
  restoreButton.disabled = !recoverySelection.size;
}

function appendRecoveryRows() {
  const end = Math.min(recoveryRows.childElementCount + batchSize, recoveryMatches.length);
  for (let index = recoveryRows.childElementCount; index < end; index++) {
    const task = recoveryMatches[index];
    const row = document.createElement('li');
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = recoverySelection.has(task);
    input.addEventListener('change', () => {
      if (input.checked) recoverySelection.add(task);
      else recoverySelection.delete(task);
      updateRecovery();
    });
    label.append(input, backupTaskLabel(task));
    row.append(label);
    recoveryRows.append(row);
  }
  recoverMore.hidden = end === recoveryMatches.length;
}

function filterRecovery() {
  const term = searchText(recoverySearch.value);
  recoveryMatches = missingTasks;
  recoverAll.nextElementSibling.textContent = 'Select all';
  if (term) {
    recoveryMatches = missingTasks.filter(task => searchText(task.title).includes(term));
    recoverAll.nextElementSibling.textContent = 'Select matches';
  }
  recoveryRows.replaceChildren();
  appendRecoveryRows();
  recoveryRows.parentElement.scrollTop = 0;
  updateRecovery();
}

function showRestoreMethod() {
  backupError.hidden = true;
  const picking = !restoreMethod.hidden && restoreMethod.querySelector('[value="pick"]').checked;
  fullPreview.hidden = picking;
  recovery.hidden = !picking;
  if (!picking) {
    restoreButton.textContent = 'Replace list';
    restoreButton.disabled = false;
    return;
  }
  restoreButton.textContent = 'Add selected';
  missingTasks ??= missingFromList(pendingRestore, tasks);
  recoverySearch.hidden = !missingTasks.length;
  recoverAll.parentElement.hidden = !missingTasks.length;
  filterRecovery();
}

restoreMethod.addEventListener('change', showRestoreMethod);
recoverySearch.addEventListener('input', filterRecovery);
recoverAll.addEventListener('change', () => {
  for (const task of recoveryMatches) {
    if (recoverAll.checked) recoverySelection.add(task);
    else recoverySelection.delete(task);
  }
  for (const input of recoveryRows.querySelectorAll('input')) input.checked = recoverAll.checked;
  updateRecovery();
});

recoverMore.addEventListener('click', () => {
  const firstNewRow = recoveryRows.childElementCount;
  appendRecoveryRows();
  recoveryRows.children[firstNewRow].querySelector('input').focus();
});

recovery.querySelector('#skip-recovery').addEventListener('click', () => {
  if (restoreButton.disabled) backup.querySelector('form button').focus();
  else restoreButton.focus();
});
