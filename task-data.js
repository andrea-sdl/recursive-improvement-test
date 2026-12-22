// Compare Latin letters without accents while preserving marks in other scripts.
function searchText(text) {
  return text.trim().toLowerCase().normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC');
}

function readTasks(saved) {
  if (saved === null) {
    return [
      { title: 'Redo the design', done: false },
      { title: 'Work on the blog', done: true }
    ];
  }

  const items = JSON.parse(saved);
  const valid = Array.isArray(items) && items.every(item =>
    typeof item?.title === 'string' && item.title.trim() && typeof item.done === 'boolean'
  );
  if (!valid) throw new TypeError('Invalid task list');
  return items;
}
