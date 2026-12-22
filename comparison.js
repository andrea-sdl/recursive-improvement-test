const comparison = document.querySelector('.comparison');
const slider = comparison.querySelector('input');

function showDaylight() {
  comparison.style.setProperty('--daylight', slider.value + '%');
  slider.setAttribute('aria-valuetext', `${slider.value}% daylight, ${100 - slider.valueAsNumber}% moonlight`);
}

slider.addEventListener('input', showDaylight);
window.addEventListener('pageshow', showDaylight);
showDaylight();
slider.hidden = false;
comparison.querySelector('figcaption').hidden = false;
