function activeCount(total) {
  if (total === 1) return '1 active task';
  return `${total} active tasks`;
}

const calendar = document.querySelector('#calendar');
const days = document.querySelector('#days');
const previousMonth = document.querySelector('#previous-month');
const nextMonth = document.querySelector('#next-month');
const previousDeadline = document.querySelector('#previous-deadline');
const nextDeadline = document.querySelector('#next-deadline');
const planTask = document.querySelector('#plan-task');
const monthFormat = new Intl.DateTimeFormat('en', {
  month: 'long', year: 'numeric', timeZone: 'UTC'
});
const dayFormat = new Intl.DateTimeFormat('en', {
  month: 'short', day: 'numeric', timeZone: 'UTC'
});
let selectedDay;
let preferredDay;

function setCalendarDay(day, preferred = new Date(day).getUTCDate()) {
  selectedDay = day;
  preferredDay = preferred;
}

function showDeadline(button, day) {
  button.hidden = !day;
  if (!day) return;
  button.value = day;
  const time = button.querySelector('time');
  time.dateTime = day;
  time.textContent = dateFormat.format(new Date(day));
}

function renderCalendar(active) {
  const byDay = Map.groupBy(active, task => task.due);
  if (!selectedDay && byDay.has(today)) setCalendarDay(today);
  if (!selectedDay) {
    const { earlier, later } = nearbyDeadlines(byDay.keys(), today);
    setCalendarDay(later || earlier || today);
  }
  const { earlier, later } = nearbyDeadlines(byDay.keys(), selectedDay);
  const focused = document.activeElement;
  showDeadline(previousDeadline, earlier);
  showDeadline(nextDeadline, later);

  const month = selectedDay.slice(0, 7);
  const date = new Date(month + '-01');
  calendar.querySelector('#month').textContent = monthFormat.format(date);
  previousMonth.disabled = month === '0001-01';
  nextMonth.disabled = month === '9999-12';
  planTask.textContent = '+ Add for ' + dayFormat.format(new Date(selectedDay));

  const focusDay = days.contains(focused) ||
    (focused === previousDeadline && !earlier) || (focused === nextDeadline && !later);
  days.replaceChildren();
  // Work in UTC so daylight saving changes never skip a calendar day.
  const monthIndex = date.getUTCMonth();
  while (date.getUTCMonth() === monthIndex) {
    const day = date.toISOString().slice(0, 10);
    const total = byDay.get(day)?.length || 0;
    const button = document.createElement('button');
    button.value = day;
    button.textContent = date.getUTCDate();
    button.setAttribute('aria-pressed', String(day === selectedDay));
    button.setAttribute('aria-label', `${dateFormat.format(date)}, ${activeCount(total)}`);
    if (day !== selectedDay) button.tabIndex = -1;
    if (day === today) button.setAttribute('aria-current', 'date');
    if (total) button.classList.add('scheduled');
    if (date.getUTCDate() === 1) button.style.gridColumnStart = date.getUTCDay() || 7;
    days.append(button);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  if (focusDay) days.querySelector('[aria-pressed="true"]').focus();
  return byDay.get(selectedDay) || [];
}

function selectDay(day, preferred) {
  if (!validDueDate(day)) return;
  setCalendarDay(day, preferred);
  visibleLimit = batchSize;
  render();
}

function changeMonth(offset) {
  const day = adjacentMonth(selectedDay, offset, preferredDay);
  selectDay(day, preferredDay);
}

for (const button of [previousDeadline, nextDeadline]) {
  button.addEventListener('click', () => {
    selectDay(button.value);
    days.querySelector('[aria-pressed="true"]').focus();
  });
}

previousMonth.addEventListener('click', () => changeMonth(-1));
nextMonth.addEventListener('click', () => changeMonth(1));
calendar.querySelector('#go-today').addEventListener('click', () => selectDay(today));
days.addEventListener('click', event => selectDay(event.target.value));
days.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault();
    if (event.key === 'PageUp') changeMonth(-1);
    else changeMonth(1);
    return;
  }
  const offset = offsets[event.key];
  if (!offset) return;
  event.preventDefault();
  const date = new Date(selectedDay);
  date.setUTCDate(date.getUTCDate() + offset);
  selectDay(date.toISOString().slice(0, 10));
});

planTask.addEventListener('click', () => {
  newDue.value = selectedDay;
  showNewDate();
  titleInput.focus();
});
