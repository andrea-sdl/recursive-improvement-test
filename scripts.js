function trackClick() {
  localStorage.setItem('click',localStorage.getItem('click') ? parseInt(localStorage.getItem('click')) + 1 : 1);
}
