document.querySelectorAll('form[data-confirm]').forEach(form => {
  form.addEventListener('submit', event => { if (!window.confirm(form.dataset.confirm)) event.preventDefault(); });
});
document.querySelector('[data-back]')?.addEventListener('click', () => window.history.length > 1 ? window.history.back() : window.location.assign('/'));
document.querySelector('#image-input')?.addEventListener('change', event => {
  const file = event.target.files[0];
  event.target.setCustomValidity(file && file.size > 5 * 1024 * 1024 ? 'Choose an image smaller than 5 MB.' : '');
  event.target.reportValidity();
});
