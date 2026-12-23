const example = document.querySelector('#short-month');
const startDay = example.querySelector('#start-day');
const pages = example.querySelectorAll('time');

function showMonths() {
  const year = example.querySelector(':checked').value;
  const preferred = startDay.valueAsNumber;
  const january = `${year}-01-${preferred}`;
  const february = adjacentMonth(january, 1, preferred);
  const march = adjacentMonth(february, 1, preferred);

  for (const [index, day] of [january, february, march].entries()) {
    pages[index].dateTime = day;
    pages[index].querySelector('b').textContent = day.slice(-2);
  }

  const shown = february.slice(-2);
  let result = `Day ${preferred} fits in all three months.`;
  if (shown !== january.slice(-2)) {
    result = `February stops at ${shown}. Remembering January ${preferred} brings you to March ${march.slice(-2)} instead of March ${shown}.`;
  }
  example.querySelector('[role="status"]').textContent = result;
}

example.addEventListener('input', showMonths);
window.addEventListener('pageshow', showMonths);
showMonths();
example.hidden = false;
