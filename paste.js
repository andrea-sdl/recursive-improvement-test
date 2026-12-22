function tasksFromLines(text, readMarkers) {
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
    if (title) items.push({ title, done });
  }
  return items;
}

const pastePreview = document.querySelector('.paste-preview');
const pasteInput = pastePreview.querySelector('textarea');
const markerCheckbox = pastePreview.querySelector('input');
const pasteStatus = pastePreview.querySelector('[role="status"]');
const pasteSample = pastePreview.querySelector('ol');
const addList = pastePreview.closest('form')?.querySelector('.primary');

function resetPastePreview(text) {
  pasteInput.value = text;
  markerCheckbox.checked = true;
  previewLines();
}

function readPastedTasks() {
  return tasksFromLines(pasteInput.value, markerCheckbox.checked);
}

function previewLines() {
  const items = readPastedTasks();
  if (addList) addList.disabled = !items.length;
  pasteSample.replaceChildren();
  if (!items.length) {
    pasteStatus.textContent = 'Enter a task to see a preview.';
    return;
  }
  const done = items.filter(item => item.done).length;
  let summary = `${done} of ${items.length} done`;
  if (items.length > 5) summary += ' · First five shown';
  pasteStatus.textContent = summary;
  for (const item of items.slice(0, 5)) {
    const row = document.createElement('li');
    row.textContent = item.title;
    if (item.done) row.textContent += ' (completed)';
    pasteSample.append(row);
  }
}

pastePreview.addEventListener('input', previewLines);
window.addEventListener('pageshow', previewLines);
previewLines();
pastePreview.hidden = false;
