const planFields = planner.querySelector('fieldset');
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

function invalidatePlan() {
  planFields.disabled = true;
  applyPlan.disabled = true;
  planner.querySelector('#plan-warning').hidden = false;
  planner.querySelector('#cancel-plan').focus();
}

function updatePlan() {
  const count = selectedTasks.size;
  planStatus.textContent = `${count} of ${candidates.length} selected`;
  planAll.checked = count === candidates.length;
  planAll.indeterminate = count > 0 && !planAll.checked;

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
      const time = document.createElement('time');
      time.dateTime = task.due;
      time.textContent = dateFormat.format(new Date(task.due));
      label.append(time);
    }
    row.append(label);
    planRows.append(row);
  }
  planMore.hidden = end === candidates.length;
}

planButton.addEventListener('click', () => {
  candidates = matchingTasks.filter(task => !task.done);
  planFields.disabled = false;
  planner.querySelector('#plan-warning').hidden = true;
  planDue.value = '';
  noDate.setAttribute('aria-pressed', 'false');
  appendPlanRows();
  updatePlan();
  planner.showModal();
  planner.querySelector('.plan-options').scrollTop = 0;
});

planner.querySelector('#skip-to-date').addEventListener('click', () => planDue.focus());

planMore.addEventListener('click', () => {
  const firstNewRow = planRows.childElementCount;
  appendPlanRows();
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
    if (!selectedTasks.has(task) || (task.due || '') === planDue.value) return task;
    const updated = { ...task };
    setDueDate(updated, planDue.value);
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
