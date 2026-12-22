const frequency = document.querySelector('#frequency');
const newDateLabel = newDate.querySelector('label span');
const repeatDays = document.querySelector('#repeat-days');
const repeatEnd = document.querySelector('#repeat-end');
const endMode = document.querySelector('#end-mode');
const endDate = document.querySelector('#end-date');
const repeatCount = document.querySelector('#repeat-count');
const repeatSummary = document.querySelector('#repeat-summary');
const repeatDates = document.querySelector('#repeat-dates');
const addButton = document.querySelector('#add-task .primary');
const addLabel = addButton.querySelector('span');

function seriesDates(start, interval, weekdays, limit, end) {
  const preferredDay = new Date(start).getUTCDate();
  const days = { daily: 1, custom: 1, weekly: 7, fortnightly: 14 };
  const dates = [];
  // Always count from the first date so February never moves later deadlines.
  let day = start;
  for (let index = 1; day && dates.length < limit; index++) {
    if (end && day > end) break;
    if (interval !== 'custom' || weekdays.includes(new Date(day).getUTCDay())) {
      dates.push(day);
    }
    if (interval === 'monthly') day = adjacentMonth(start, index, preferredDay);
    else if (interval === 'yearly') day = adjacentMonth(start, index * 12, preferredDay);
    else day = shiftDay(start, index * days[interval]);
  }
  return dates;
}

function updateRepeat() {
  const repeating = Boolean(frequency.value);
  const custom = frequency.value === 'custom';
  const byDate = endMode.value === 'date';
  repeatDays.hidden = !custom;
  if (custom) newDateLabel.textContent = 'Start date';
  else newDateLabel.textContent = 'Due date';
  newDue.required = repeating;
  repeatEnd.hidden = !repeating;
  repeatCount.disabled = !repeating || byDate;
  repeatCount.parentElement.hidden = byDate;
  endDate.disabled = !repeating || !byDate;
  endDate.hidden = !byDate;
  endDate.min = newDue.value || newDue.min;
  repeatDates.hidden = true;
  repeatDates.replaceChildren();
  addButton.disabled = repeating;
  addLabel.textContent = 'Add task';
  repeatSummary.textContent = '';
  if (!repeating) return [];

  addLabel.textContent = 'Add tasks';
  if (!newDue.value || !newDue.validity.valid) {
    repeatSummary.textContent = 'Choose a start date.';
    return [];
  }
  const weekdays = Array.from(repeatDays.querySelectorAll(':checked'), input => Number(input.value));
  if (custom && !weekdays.length) {
    repeatSummary.textContent = 'Choose at least one day of the week.';
    return [];
  }
  if (byDate && !endDate.validity.valid) {
    repeatSummary.textContent = 'Choose an end date after the start date.';
    return [];
  }
  if (!byDate && !repeatCount.validity.valid) {
    repeatSummary.textContent = 'Enter a whole number from 2 to 100, including the first task.';
    return [];
  }

  const max = Number(repeatCount.max);
  let limit = repeatCount.valueAsNumber;
  let end;
  if (byDate) {
    // Look one task past the limit so a long range is never silently truncated.
    limit = max + 1;
    end = endDate.value;
  }
  const dates = seriesDates(newDue.value, frequency.value, weekdays, limit, end);
  if (!byDate && dates.length < limit) {
    repeatSummary.textContent = 'The last date falls after year 9999. Start earlier or add fewer tasks.';
    return [];
  }
  if (dates.length < 2) {
    repeatSummary.textContent = 'Choose a range with at least two matching dates.';
    return [];
  }
  if (dates.length > max) {
    repeatSummary.textContent = 'More than 100 tasks match. Choose a shorter range.';
    return [];
  }

  let format = dateFormat;
  if (custom) format = weekdayFormat;
  for (const day of dates) {
    const row = document.createElement('li');
    const time = document.createElement('time');
    time.dateTime = day;
    time.textContent = format.format(new Date(day));
    row.append(time);
    repeatDates.append(row);
  }
  repeatDates.hidden = false;
  repeatDates.scrollTop = 0;
  const range = dateFormat.formatRange(new Date(dates[0]), new Date(dates.at(-1)));
  repeatSummary.textContent = `${dates.length} tasks · ${range}`;
  addLabel.textContent = `Add ${dates.length} tasks`;
  addButton.disabled = false;
  return dates;
}

function resetRepeat() {
  frequency.value = '';
  endMode.value = 'count';
  endDate.value = '';
  for (const day of repeatDays.querySelectorAll('input')) day.checked = day.defaultChecked;
  repeatCount.value = repeatCount.defaultValue;
  updateRepeat();
}

frequency.addEventListener('change', updateRepeat);
repeatDays.addEventListener('change', updateRepeat);
endMode.addEventListener('change', updateRepeat);
endDate.addEventListener('input', updateRepeat);
repeatCount.addEventListener('input', updateRepeat);
newDue.addEventListener('input', updateRepeat);
newDate.addEventListener('click', event => {
  if (event.target.matches('.today, .tomorrow')) updateRepeat();
});
