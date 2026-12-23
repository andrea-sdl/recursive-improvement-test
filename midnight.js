const example = document.querySelector('#midnight');
const slider = example.querySelector('input');
const task = { due: '2027-01-01', done: false };
const utc = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', day: 'numeric',
  hourCycle: 'h23', hour: '2-digit', minute: '2-digit'
});
const cities = Array.from(example.querySelectorAll('[data-zone]'), city => ({
  city,
  dateLabel: new Intl.DateTimeFormat('en-US', {
    timeZone: city.dataset.zone, month: 'short', day: 'numeric'
  }),
  format: new Intl.DateTimeFormat('en-US', {
    timeZone: city.dataset.zone, year: 'numeric', month: '2-digit',
    day: '2-digit', hourCycle: 'h23', hour: '2-digit'
  })
}));

function showClocks() {
  const instant = new Date(Date.UTC(2026, 11, 31, 12 + slider.valueAsNumber));
  const label = utc.format(instant) + ' UTC';
  example.querySelector('label span').textContent = label;
  slider.setAttribute('aria-valuetext', label);

  for (const { city, dateLabel, format } of cities) {
    const parts = {};
    for (const part of format.formatToParts(instant)) {
      parts[part.type] = part.value;
    }
    const day = `${parts.year}-${parts.month}-${parts.day}`;
    const time = city.querySelector('time');
    time.dateTime = instant.toISOString();
    time.textContent = `${dateLabel.format(instant)} · ${parts.hour}:00`;
    city.style.setProperty('--hour', parts.hour);

    const due = scheduleFilter(task, day) === 'due';
    city.classList.toggle('due', due);
    let status = 'Upcoming';
    if (due) status = 'Due';
    city.querySelector('span').textContent = status;
  }
}

slider.addEventListener('input', showClocks);
window.addEventListener('pageshow', showClocks);
showClocks();
example.hidden = false;
