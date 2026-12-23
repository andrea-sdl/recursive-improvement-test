const planFields = planner.querySelector('fieldset');
const planHint = planner.querySelector('#plan-hint');
const planMethods = planner.querySelector('.cases');
const shiftDates = planMethods.querySelector('[value="shift"]');
const shiftControls = planner.querySelector('#shift');
const shiftDays = planner.querySelector('#shift-days');
const direction = shiftControls.querySelector('select');
const shiftError = planner.querySelector('#shift-error');
const skipToDate = planner.querySelector('#skip-to-date');
const planAll = planner.querySelector('#plan-all');
const planStatus = planner.querySelector('[role="status"]');
const planRows = planner.querySelector('ul');
const planMore = planner.querySelector('#plan-more');
const planDue = setupDates(planner.querySelector('.dates'));
const noDate = planner.querySelector('.remove-date');
const applyPlan = planner.querySelector('.primary');
noDate.textContent = 'No date';

let candidates = [];
const selectedTasks = new Set();
const shiftedDates = new Map();

function invalidatePlan() {
  planFields.disabled = true;
  applyPlan.disabled = true;
  planner.querySelector('#plan-warning').hidden = false;
  planner.querySelector('#cancel-plan').focus();
}

function calculateShift() {
  shiftedDates.clear();
  const days = shiftDays.valueAsNumber;
  if (!Number.isInteger(days) || days < 1) return 'Enter a whole number of days, starting at 1.';
  const offset = days * Number(direction.value);
  // Include selected tasks beyond the displayed batch. Calculate each date once.
  for (const { due } of selectedTasks) {
    if (shiftedDates.has(due)) continue;
    const next = shiftDay(due, offset);
    if (!next) {
      shiftedDates.clear();
      return 'Keep all selected dates between years 1 and 9999.';
    }
    shiftedDates.set(due, next);
  }
  return '';
}

function previewShift() {
  const error = calculateShift();
  shiftError.textContent = error;
  shiftError.hidden = !error;
  for (const [index, time] of planRows.querySelectorAll('time + time').entries()) {
    const task = candidates[index];
    const next = shiftedDates.get(task.due);
    time.hidden = !next || !selectedTasks.has(task);
    if (time.hidden || time.dateTime === next) {
      continue;
    }
    time.dateTime = next;
    time.textContent = '→ ' + dateFormat.format(new Date(next));
  }
  applyPlan.disabled = planFields.disabled || !shiftedDates.size;
}

function updatePlan() {
  const count = selectedTasks.size;
  planStatus.textContent = `${count} of ${candidates.length} selected`;
  planAll.checked = count === candidates.length;
  planAll.indeterminate = count > 0 && !planAll.checked;

  if (shiftDates.checked) {
    applyPlan.textContent = 'Move dates';
    previewShift();
    return;
  }

  const removing = noDate.getAttribute('aria-pressed') === 'true';
  applyPlan.textContent = 'Apply date';
  if (removing) applyPlan.textContent = 'Remove dates';
  applyPlan.disabled = true;
  if (planFields.disabled || (!removing && !planDue.value)) return;
  for (const task of selectedTasks) {
    if ((task.due || '') !== planDue.value) {
      applyPlan.disabled = false;
      break;
    }
  }
}

function appendPlanRows() {
  const end = Math.min(planRows.childElementCount + batchSize, candidates.length);
  for (let index = planRows.childElementCount; index < end; index++) {
    const task = candidates[index];
    const row = document.createElement('li');
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = selectedTasks.has(task);
    input.addEventListener('change', () => {
      if (input.checked) selectedTasks.add(task);
      else selectedTasks.delete(task);
      updatePlan();
    });
    label.append(input, task.title);
    if (task.due) {
      const dates = document.createElement('span');
      dates.className = 'plan-dates';
      const time = document.createElement('time');
      time.dateTime = task.due;
      time.textContent = dateFormat.format(new Date(task.due));
      dates.append(time);
      if (shiftDates.checked) dates.append(document.createElement('time'));
      label.append(dates);
    }
    row.append(label);
    planRows.append(row);
  }
  planMore.hidden = end === candidates.length;
}

function showPlanMethod() {
  const shifting = shiftDates.checked;
  candidates = matchingTasks.filter(task => !task.done && (!shifting || task.due));
  planHint.textContent = 'Choose active tasks from this view.';
  skipToDate.textContent = 'Skip to due date';
  if (shifting) {
    planHint.textContent = 'Active tasks with due dates only.';
    skipToDate.textContent = 'Skip to days';
    for (const task of selectedTasks) {
      if (!task.due) selectedTasks.delete(task);
    }
  }
  planDue.closest('.dates').hidden = shifting;
  planDue.disabled = shifting;
  shiftControls.hidden = !shifting;
  shiftDays.disabled = !shifting;
  shiftError.hidden = true;
  planRows.replaceChildren();
  appendPlanRows();
  updatePlan();
  planner.querySelector('.plan-options').scrollTop = 0;
}

planMethods.addEventListener('change', showPlanMethod);
shiftControls.addEventListener('input', updatePlan);

planButton.addEventListener('click', () => {
  planMethods.hidden = !matchingTasks.some(task => !task.done && task.due);
  planMethods.querySelector('[value="set"]').checked = true;
  shiftDays.value = '1';
  direction.value = '1';
  planFields.disabled = false;
  planner.querySelector('#plan-warning').hidden = true;
  planDue.value = '';
  noDate.setAttribute('aria-pressed', 'false');
  showPlanMethod();
  planner.showModal();
});

skipToDate.addEventListener('click', () => {
  if (shiftDates.checked) shiftDays.focus();
  else planDue.focus();
});

planMore.addEventListener('click', () => {
  const firstNewRow = planRows.childElementCount;
  appendPlanRows();
  if (shiftDates.checked) previewShift();
  planRows.children[firstNewRow].querySelector('input').focus();
});

planAll.addEventListener('change', () => {
  selectedTasks.clear();
  if (planAll.checked) {
    for (const task of candidates) selectedTasks.add(task);
  }
  for (const input of planRows.querySelectorAll('input')) input.checked = planAll.checked;
  updatePlan();
});

// An empty or partially typed date must never erase existing deadlines.
planDue.addEventListener('input', () => {
  noDate.setAttribute('aria-pressed', 'false');
  updatePlan();
});
planner.querySelector('.dates').addEventListener('click', event => {
  if (!event.target.matches('button')) return;
  noDate.setAttribute('aria-pressed', String(event.target === noDate));
  if (event.target === noDate) noDate.focus();
  updatePlan();
});

planner.querySelector('#cancel-plan').addEventListener('click', () => planner.close());
planner.addEventListener('close', () => {
  candidates = [];
  selectedTasks.clear();
  shiftedDates.clear();
  planRows.replaceChildren();
  if (planFields.disabled && planButton.disabled) searchToggle.focus();
});

planner.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  // Check for a queued storage event before applying the selection.
  refreshTasks();
  if (applyPlan.disabled) return;
  const before = tasks;
  let changed = 0;
  tasks = tasks.map(task => {
    if (!selectedTasks.has(task)) return task;
    let due = planDue.value;
    if (shiftDates.checked) due = shiftedDates.get(task.due);
    if ((task.due || '') === due) return task;
    const updated = { ...task };
    setDueDate(updated, due);
    changed++;
    return updated;
  });
  planner.close();
  clearNotice();
  saveTasks();
  let message = `${changed} tasks updated`;
  if (changed === 1) message = '1 task updated';
  offerUndo(before, message);
});
