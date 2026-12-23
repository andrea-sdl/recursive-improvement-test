function activeCount(total) {
  if (total === 1) return '1 active task';
  return `${total} active tasks`;
}

const calendar = document.querySelector('#calendar');
const days = document.querySelector('#days');
const weekView = calendar.querySelector('[value="week"]');
const calendarHeading = document.querySelector('#calendar-heading');
const previousPeriod = document.querySelector('#previous-period');
const nextPeriod = document.querySelector('#next-period');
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
let calendarScope;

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

// Day shows a whole month for navigation but lists just the selected date.
function showCalendarPeriod() {
  let start = selectedDay;
  let end = selectedDay;
  let first;
  let last;
  let heading;
  if (weekView.checked) {
    const week = weekBounds(selectedDay);
    start = week.start;
    end = week.end;
    first = new Date(start);
    last = new Date(end);
    calendarScope = dateFormat.formatRange(first, last);
    heading = calendarScope;
    previousPeriod.ariaLabel = 'Previous week';
    nextPeriod.ariaLabel = 'Next week';
    previousPeriod.disabled = start === '0001-01-01';
    nextPeriod.disabled = end === '9999-12-31';
  } else {
    first = new Date(selectedDay);
    last = new Date(selectedDay);
    calendarScope = dateFormat.format(first);
    first.setUTCDate(1);
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    heading = monthFormat.format(first);
    previousPeriod.ariaLabel = 'Previous month';
    nextPeriod.ariaLabel = 'Next month';
    previousPeriod.disabled = selectedDay.startsWith('0001-01');
    nextPeriod.disabled = selectedDay.startsWith('9999-12');
  }
  if (calendarHeading.textContent !== heading) calendarHeading.textContent = heading;
  return { start, end, first, last };
}

function renderCalendar(active) {
  const byDay = Map.groupBy(active, task => task.due);
  if (!selectedDay && byDay.has(today)) setCalendarDay(today);
  if (!selectedDay) {
    const { earlier, later } = nearbyDeadlines(byDay.keys(), today);
    setCalendarDay(later || earlier || today);
  }
  const focused = document.activeElement;
  const { start, end, first: date, last } = showCalendarPeriod();
  const { earlier, later } = nearbyDeadlines(byDay.keys(), start, end);
  showDeadline(previousDeadline, earlier);
  showDeadline(nextDeadline, later);
  planTask.textContent = '+ Add for ' + dayFormat.format(new Date(selectedDay));

  const focusDay = days.contains(focused) ||
    (focused === previousPeriod && previousPeriod.disabled) || (focused === nextPeriod && nextPeriod.disabled) ||
    (focused === previousDeadline && !earlier) || (focused === nextDeadline && !later);
  days.replaceChildren();
  // Work in UTC so daylight saving changes never skip a calendar day.
  const matches = [];
  while (date <= last) {
    const day = date.toISOString().slice(0, 10);
    const items = byDay.get(day) || [];
    if (day >= start && day <= end) {
      for (const task of items) matches.push(task);
    }
    const total = items.length;
    const button = document.createElement('button');
    button.value = day;
    button.textContent = date.getUTCDate();
    button.setAttribute('aria-pressed', String(day === selectedDay));
    button.setAttribute('aria-label', `${dateFormat.format(date)}, ${activeCount(total)}`);
    if (day !== selectedDay) button.tabIndex = -1;
    if (day === today) button.setAttribute('aria-current', 'date');
    if (total) button.classList.add('scheduled');
    if (!days.childElementCount) button.style.gridColumnStart = date.getUTCDay() || 7;
    days.append(button);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  if (focusDay) days.querySelector('[aria-pressed="true"]').focus();
  return matches;
}

function selectDay(day, preferred) {
  if (!validDueDate(day)) return;
  setCalendarDay(day, preferred);
  visibleLimit = batchSize;
  render();
}

function changePeriod(offset) {
  if (offset < 0 && previousPeriod.disabled) return;
  if (offset > 0 && nextPeriod.disabled) return;
  if (weekView.checked) {
    selectDay(shiftDay(selectedDay, offset * 7) || '9999-12-31');
    return;
  }
  const day = adjacentMonth(selectedDay, offset, preferredDay);
  selectDay(day, preferredDay);
}

for (const button of [previousDeadline, nextDeadline]) {
  button.addEventListener('click', () => {
    selectDay(button.value);
    days.querySelector('[aria-pressed="true"]').focus();
  });
}

calendar.querySelector('.cases').addEventListener('change', () => selectDay(selectedDay, preferredDay));
previousPeriod.addEventListener('click', () => changePeriod(-1));
nextPeriod.addEventListener('click', () => changePeriod(1));
calendar.querySelector('#go-today').addEventListener('click', () => selectDay(today));
days.addEventListener('click', event => selectDay(event.target.value));
days.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault();
    if (event.key === 'PageUp') changePeriod(-1);
    else changePeriod(1);
    return;
  }
  const offset = offsets[event.key];
  if (!offset) return;
  event.preventDefault();
  selectDay(shiftDay(selectedDay, offset));
});

planTask.addEventListener('click', () => {
  newDue.value = selectedDay;
  showNewDate();
  titleInput.focus();
});
