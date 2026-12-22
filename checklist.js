const checklistSummary = checklist.querySelector('#checklist-summary');
const checklistText = checklist.querySelector('textarea');
const includeDates = checklist.querySelector('input[type="checkbox"]');
const exportFormat = checklist.querySelector('#export-format');
const calendarFormat = exportFormat.querySelector('[value="calendar"]');
const eventPreview = checklist.querySelector('#calendar-file');
const eventRows = eventPreview.querySelector('ul');
const eventMore = eventPreview.querySelector('#event-more');
const copyStatus = checklist.querySelector('#copy-status');
const printSheet = document.querySelector('#print-sheet');
const printRows = printSheet.querySelector('ul');

let checklistItems = [];
let calendarEvents = [];
let checklistDescription;
let eventDescription;

function appendEvents() {
  const end = Math.min(eventRows.childElementCount + batchSize, calendarEvents.length);
  for (let index = eventRows.childElementCount; index < end; index++) {
    const event = calendarEvents[index];
    const row = document.createElement('li');
    const time = document.createElement('time');
    time.dateTime = event.due;
    time.textContent = dateFormat.format(new Date(event.due));
    row.append(time, event.title);
    eventRows.append(row);
  }
  eventMore.hidden = end === calendarEvents.length;
}

eventMore.addEventListener('click', () => {
  const next = eventRows.childElementCount;
  appendEvents();
  const firstNewRow = eventRows.children[next];
  firstNewRow.tabIndex = -1;
  firstNewRow.focus();
  firstNewRow.scrollIntoView({ block: 'start' });
});

function showExportFormat() {
  eventPreview.hidden = !calendarFormat.checked;
  checklist.querySelector('#text-file').hidden = calendarFormat.checked;
  if (calendarFormat.checked) {
    if (!eventRows.childElementCount) {
      calendarEvents.sort((a, b) => a.due.localeCompare(b.due));
      appendEvents();
    }
    checklistSummary.textContent = eventDescription;
  } else {
    checklistSummary.textContent = checklistDescription;
  }
}

exportFormat.addEventListener('change', showExportFormat);
checklist.querySelector('#save-calendar').addEventListener('click', () => {
  downloadFile(calendarFile(calendarEvents), 'deadlines.ics', 'text/calendar;charset=utf-8');
});

function previewChecklist() {
  copyStatus.textContent = '';
  checklistText.value = checklistItems.map(item => {
    let line = '- [ ] ';
    if (item.done) line = '- [x] ';
    line += item.title;
    if (includeDates.checked && item.due) line += ` (due ${item.due})`;
    return line;
  }).join('\n');
}

exportButton.addEventListener('click', () => {
  // Keep the reviewed selection stable across midnight and updates from other tabs.
  checklistItems = matchingTasks.map(({ title, done, due }) => ({
    // Older backups may contain line breaks. Keep one checkbox per task.
    title: title.replace(/[\r\n]+/g, ' '),
    done,
    due
  }));
  const completed = checklistItems.filter(item => item.done).length;
  let scope = filter[0].toUpperCase() + filter.slice(1);
  if (filter === 'calendar') scope = dateFormat.format(new Date(selectedDay));
  if (query) scope += ' matches';
  checklistDescription = `${scope} · ${completed} of ${checklistItems.length} done`;
  calendarEvents = checklistItems.filter(item => item.due && !item.done);
  eventDescription = `${scope} · ${calendarEvents.length} all-day events`;
  if (calendarEvents.length === 1) eventDescription = `${scope} · 1 all-day event`;
  exportFormat.hidden = !calendarEvents.length;
  exportFormat.querySelector('[value="text"]').checked = true;
  showExportFormat();
  includeDates.checked = checklistItems.some(item => item.due);
  includeDates.parentElement.hidden = !includeDates.checked;
  checklist.querySelector('#checklist-change').hidden = true;
  previewChecklist();
  checklist.showModal();
});

includeDates.addEventListener('change', previewChecklist);

checklist.querySelector('#copy').addEventListener('click', async () => {
  const text = checklistText.value;
  try {
    await navigator.clipboard.writeText(text);
    if (checklistText.value === text) copyStatus.textContent = 'Checklist copied.';
  } catch {
    if (!checklist.open || checklistText.value !== text) return;
    checklistText.focus();
    checklistText.select();
    copyStatus.textContent = 'Use your device’s Copy command on the selected text.';
  }
});

checklist.querySelector('#save-text').addEventListener('click', () => {
  downloadFile(checklistText.value, 'checklist.txt', 'text/plain;charset=utf-8');
});

checklist.addEventListener('close', () => {
  checklistItems = [];
  calendarEvents = [];
  eventRows.replaceChildren();
  checklistText.value = '';
  if (exportButton.disabled) searchToggle.focus();
});

checklist.querySelector('#print').addEventListener('click', () => window.print());

// Build the full set of rows only when printing. The screen list stays paginated.
window.addEventListener('beforeprint', () => {
  if (!checklist.open) return;
  printSheet.querySelector('p').textContent = checklistSummary.textContent;
  printRows.replaceChildren();
  let items = checklistItems;
  if (calendarFormat.checked) items = calendarEvents;
  for (const item of items) {
    const row = document.createElement('li');
    row.classList.toggle('done', item.done);
    row.textContent = item.title;
    if ((calendarFormat.checked || includeDates.checked) && item.due) {
      const date = document.createElement('time');
      date.dateTime = item.due;
      date.textContent = dateFormat.format(new Date(item.due));
      row.append(date);
    }
    printRows.append(row);
  }
});

window.addEventListener('afterprint', () => printRows.replaceChildren());
