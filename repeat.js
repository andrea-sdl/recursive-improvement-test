const frequency = document.querySelector('#frequency');
const repeatCount = document.querySelector('#repeat-count');
const repeatSummary = document.querySelector('#repeat-summary');
const repeatDates = document.querySelector('#repeat-dates');
const addButton = document.querySelector('#add-task .primary');
const addLabel = addButton.querySelector('span');

function seriesDates(start, interval, total) {
  const preferredDay = new Date(start).getUTCDate();
  const days = { daily: 1, weekly: 7, fortnightly: 14 };
  const dates = [start];
  // Always count from the first date so February never moves later deadlines.
  for (let index = 1; index < total; index++) {
    let next;
    if (interval === 'monthly') next = adjacentMonth(start, index, preferredDay);
    else if (interval === 'yearly') next = adjacentMonth(start, index * 12, preferredDay);
    else next = shiftDay(start, index * days[interval]);
    if (!next) return [];
    dates.push(next);
  }
  return dates;
}

function updateRepeat() {
  const repeating = Boolean(frequency.value);
  newDue.required = repeating;
  repeatCount.disabled = !repeating;
  repeatCount.parentElement.hidden = !repeating;
  repeatDates.hidden = true;
  repeatDates.replaceChildren();
  addButton.disabled = repeating;
  addLabel.textContent = 'Add task';
  repeatSummary.textContent = '';
  if (!repeating) return [];

  addLabel.textContent = 'Add tasks';
  if (!newDue.value || !newDue.validity.valid) {
    repeatSummary.textContent = 'Choose a due date for the first task.';
    return [];
  }
  if (!repeatCount.validity.valid) {
    repeatSummary.textContent = 'Enter a whole number from 2 to 100, including the first task.';
    return [];
  }

  const dates = seriesDates(newDue.value, frequency.value, repeatCount.valueAsNumber);
  if (!dates.length) {
    repeatSummary.textContent = 'The last date falls after year 9999. Start earlier or add fewer tasks.';
    return [];
  }

  for (const day of dates) {
    const row = document.createElement('li');
    const time = document.createElement('time');
    time.dateTime = day;
    time.textContent = dateFormat.format(new Date(day));
    row.append(time);
    repeatDates.append(row);
  }
  repeatDates.hidden = false;
  repeatDates.scrollTop = 0;
  repeatSummary.textContent = `${dates.length} separate tasks through ${repeatDates.lastElementChild.textContent}.`;
  addLabel.textContent = `Add ${dates.length} tasks`;
  addButton.disabled = false;
  return dates;
}

function resetRepeat() {
  frequency.value = '';
  repeatCount.value = repeatCount.defaultValue;
  updateRepeat();
}

frequency.addEventListener('change', updateRepeat);
repeatCount.addEventListener('input', updateRepeat);
newDue.addEventListener('input', updateRepeat);
newDate.addEventListener('click', event => {
  if (event.target.matches('.today, .tomorrow')) updateRepeat();
});
