const example = document.querySelector('.example');
const samples = {
  new: null,
  saved: JSON.stringify([{ title: 'Write a post', done: false }]),
  empty: '[]'
};

function showExample() {
  const saved = samples[example.querySelector(':checked').value];
  const tasks = readTasks(saved);
  const result = example.querySelector('.result');
  let value = 'null';
  if (saved !== null) value = `'${saved}'`;
  example.querySelector('code').textContent = value;
  result.replaceChildren();
  if (!tasks.length) result.textContent = 'Your list is empty.';
  for (const task of tasks) {
    const row = document.createElement('div');
    row.textContent = task.title;
    if (task.done) row.textContent += ' (completed)';
    result.append(row);
  }
}

example.addEventListener('change', showExample);
window.addEventListener('pageshow', showExample);
showExample();
example.hidden = false;
