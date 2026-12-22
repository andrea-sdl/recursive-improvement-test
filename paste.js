function tasksFromLines(text, readMarkers, readDates) {
  const items = [];
  for (const line of text.split(/\r\n?|\n/)) {
    let title = line.trim();
    let done = false;
    if (readMarkers) {
      // Require a space after a marker so "-5" and "[x]ray" stay intact.
      title = title.replace(/^[-*+•](?:\s+|$)/, '');
      const box = title.match(/^\[([ xX])\](?:\s+|$)/);
      if (box) {
        done = box[1] !== ' ';
        title = title.slice(box[0].length);
      }
    }
    if (!title) continue;
    const item = { title, done };
    if (readDates) {
      // Only the last suffix belongs to the export. Never consume a whole title.
      const suffix = title.match(/\s\(due (\d{4}-\d{2}-\d{2})\)$/);
      if (suffix && validDueDate(suffix[1])) {
        item.title = title.slice(0, suffix.index).trimEnd();
        item.due = suffix[1];
      }
    }
    items.push(item);
  }
  return items;
}

const pastePreview = document.querySelector('.paste-preview');
const pasteInput = pastePreview.querySelector('textarea');
const markerCheckbox = pastePreview.querySelector('input[type="checkbox"]');
const dateCheckbox = pastePreview.querySelector('#read-dates');
const listFile = pastePreview.querySelector('#list-file');
const openList = pastePreview.querySelector('#open-list');
const fileError = pastePreview.querySelector('#file-error');
const pasteStatus = pastePreview.querySelector('[role="status"]');
const pasteSample = pastePreview.querySelector('ol');
const addList = pastePreview.closest('form')?.querySelector('.primary');

function resetPastePreview(text) {
  listFile.value = '';
  fileError.textContent = '';
  pasteInput.value = text;
  markerCheckbox.checked = true;
  dateCheckbox.checked = false;
  previewLines();
}

function readPastedTasks() {
  return tasksFromLines(pasteInput.value, markerCheckbox.checked, dateCheckbox?.checked);
}

function previewLines() {
  const items = readPastedTasks();
  if (addList) {
    const loading = listFile.files.length > 0;
    addList.disabled = loading || !items.length;
    const label = openList.querySelector('span');
    label.textContent = 'Open file';
    if (pasteInput.value.trim()) label.textContent = 'Append file';
    if (loading) label.textContent = 'Reading…';
  }
  pasteSample.replaceChildren();
  if (!items.length) {
    pasteStatus.textContent = 'Enter a task to see a preview.';
    return;
  }
  const done = items.filter(item => item.done).length;
  let summary = `${done} of ${items.length} done`;
  if (dateCheckbox?.checked) {
    const dated = items.filter(item => item.due).length;
    if (dated === 1) summary += ' · 1 due date';
    else summary += ` · ${dated} due dates`;
  }
  if (items.length > 5) summary += ' · First five shown';
  pasteStatus.textContent = summary;
  for (const item of items.slice(0, 5)) {
    const row = document.createElement('li');
    row.textContent = item.title;
    if (item.done) row.append(' (completed)');
    if (item.due) {
      const date = document.createElement('time');
      date.dateTime = item.due;
      date.textContent = dateFormat.format(new Date(item.due));
      row.append(' ', date);
    }
    pasteSample.append(row);
  }
}

openList?.addEventListener('click', () => listFile.click());
listFile?.addEventListener('change', async () => {
  const file = listFile.files[0];
  if (!file) return;
  fileError.textContent = '';
  try {
    if (!/\.(txt|md)$/i.test(file.name) || file.size > 1024 * 1024) {
      fileError.textContent = 'Choose a .txt or .md file up to 1 MiB.';
      return;
    }
    const bytes = await file.arrayBuffer();
    // Closing and reopening the dialog, or picking another file, cancels this read.
    if (listFile.files[0] !== file) return;
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (text.includes('\0')) {
      fileError.textContent = 'Choose a plain text file saved as UTF-8.';
      return;
    }
    if (!text.trim()) {
      fileError.textContent = 'This file is empty. Choose another checklist.';
      return;
    }
    let draft = pasteInput.value;
    if (draft && !draft.endsWith('\n')) draft += '\n';
    pasteInput.value = draft + text;
  } catch {
    if (listFile.files[0] === file) {
      fileError.textContent = 'Couldn’t read this file. Choose a text file saved as UTF-8.';
    }
  } finally {
    if (listFile.files[0] === file) {
      listFile.value = '';
      previewLines();
    }
  }
});

pastePreview.addEventListener('input', event => {
  if (event.target === pasteInput && fileError) fileError.textContent = '';
  previewLines();
});
window.addEventListener('pageshow', previewLines);
previewLines();
pastePreview.hidden = false;
