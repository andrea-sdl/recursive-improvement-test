const example = document.querySelector('#search-example');
const phrase = example.querySelector('input');
const rows = example.querySelectorAll('tbody tr');

function showMatches() {
  const query = searchText(phrase.value);
  let exact = 0;
  let matches = 0;
  for (const row of rows) {
    const [title, literal, result] = row.cells;
    literal.textContent = 'No';
    result.textContent = 'No';
    if (title.textContent.includes(phrase.value.trim())) {
      literal.textContent = 'Yes';
      exact++;
    }
    if (searchText(title.textContent).includes(query)) {
      result.textContent = 'Yes';
      matches++;
    }
  }
  example.querySelector('[role="status"]').textContent =
    `Exact text found ${exact} of ${rows.length}. Task search found ${matches} of ${rows.length}.`;
}

phrase.addEventListener('input', showMatches);
window.addEventListener('pageshow', showMatches);
showMatches();
example.hidden = false;
