const bookmarks = document.querySelector('#bookmarks');
const findPosts = document.querySelector('#find-posts');
const postSearch = document.querySelector('#post-search');
const postInput = postSearch?.querySelector('input');
const postResults = document.querySelector('#post-results');
const bookmarkIcon = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5-7 5Z"/>
</svg>`;

const bookmarkWarning = document.createElement('div');
bookmarkWarning.setAttribute('role', 'alert');
bookmarkWarning.className = 'bookmark-warning';
document.querySelector('.post-heading, .reading h1').after(bookmarkWarning);

function filterPosts() {
  const savedOnly = bookmarks.getAttribute('aria-pressed') === 'true';
  const query = searchText(postInput.value);
  const words = query.split(/\s+/);
  let total = 0;
  let saved = 0;
  for (const post of posts) {
    if (post.saved) saved++;
    const matches = words.every(word => post.text.includes(word));
    const visible = matches && (!savedOnly || post.saved);
    if (!visible && post.article.contains(document.activeElement)) bookmarks.focus();
    post.article.hidden = !visible;
    if (visible) total++;
  }

  bookmarks.querySelector('span').textContent = saved;
  let message = '';
  if (savedOnly && !saved) {
    message = 'No bookmarks yet. Turn off Bookmarks and select the ribbon beside a post to keep it here.';
  } else if (savedOnly && !total) {
    message = 'No bookmarks match. Turn off Bookmarks to search all posts.';
  } else if (query && !total) {
    message = 'No posts found. Try another search.';
  } else if (query || savedOnly) {
    message = `${total} posts`;
    if (total === 1) message = '1 post';
  }
  postResults.textContent = message;
}

function displayBookmark(post) {
  post.button.setAttribute('aria-pressed', String(post.saved));
  post.button.title = 'Bookmark post';
  if (post.saved) post.button.title = 'Remove bookmark';
}

function toggleBookmark(post) {
  try {
    if (post.saved) localStorage.removeItem(post.key);
    else localStorage.setItem(post.key, '1');
  } catch {
    bookmarkWarning.textContent = 'Couldn’t update bookmarks. Check that browser storage is available.';
    return;
  }
  bookmarkWarning.textContent = '';
  post.saved = !post.saved;
  displayBookmark(post);
  if (bookmarks) filterPosts();
}

function setupPost(article) {
  const link = article.querySelector('.preview h3 a');
  const button = document.createElement('button');
  button.className = 'bookmark';
  button.innerHTML = bookmarkIcon;
  const post = { article, button, saved: false };
  // Separate keys let tabs save different posts without replacing each other's changes.
  const path = link?.pathname || location.pathname;
  post.key = 'blog.saved.' + path.split('/').pop();
  if (link) {
    post.text = searchText(article.textContent);
    button.classList.add('icon-button');
    button.setAttribute('aria-label', 'Bookmark ' + link.textContent);
    link.closest('div').append(button);
  } else {
    button.setAttribute('aria-label', 'Bookmark post');
    button.append('Bookmark');
    article.prepend(button);
  }
  button.addEventListener('click', () => toggleBookmark(post));
  return post;
}

const posts = Array.from(document.querySelectorAll('article'), setupPost);

function refreshBookmarks() {
  for (const post of posts) {
    try {
      post.saved = localStorage.getItem(post.key) === '1';
    } catch {
      // Reading and searching still work. Explain the problem if saving fails.
    }
    displayBookmark(post);
  }
  if (bookmarks) filterPosts();
}

if (bookmarks) {
  bookmarks.insertAdjacentHTML('afterbegin', bookmarkIcon);
  bookmarks.hidden = false;
  findPosts.hidden = false;
  bookmarks.addEventListener('click', () => {
    const pressed = bookmarks.getAttribute('aria-pressed') === 'true';
    bookmarks.setAttribute('aria-pressed', String(!pressed));
    filterPosts();
  });

  function closePostSearch() {
    postInput.value = '';
    postSearch.hidden = true;
    findPosts.setAttribute('aria-expanded', 'false');
    filterPosts();
    findPosts.focus();
  }

  findPosts.addEventListener('click', () => {
    if (!postSearch.hidden) {
      closePostSearch();
      return;
    }
    postSearch.hidden = false;
    findPosts.setAttribute('aria-expanded', 'true');
    postInput.focus();
  });
  postSearch.querySelector('button').addEventListener('click', closePostSearch);
  postSearch.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    closePostSearch();
  });
  postInput.addEventListener('input', filterPosts);
}

window.addEventListener('storage', event => {
  if (event.key === null || posts.some(post => post.key === event.key)) refreshBookmarks();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshBookmarks();
});
refreshBookmarks();
