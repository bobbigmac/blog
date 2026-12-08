(() => {
  const input = document.querySelector('[type="search"]#post-search');
  if (!input) return;

  const cards = [...document.querySelectorAll('.post-card[data-search]')];
  const count = document.querySelector('[data-result-count]');
  const empty = document.querySelector('[data-no-results]');
  const groups = [...document.querySelectorAll('[data-year-group]')];

  function filter() {
    const query = input.value.trim().toLowerCase();
    let visible = 0;

    for (const card of cards) {
      const show = !query || card.dataset.search.includes(query);
      card.hidden = !show;
      if (show) visible += 1;
    }

    for (const group of groups) {
      group.hidden = ![...group.querySelectorAll('.post-card')].some((card) => !card.hidden);
    }

    if (count) count.textContent = `${visible} post${visible === 1 ? '' : 's'}`;
    if (empty) empty.hidden = visible !== 0;
  }

  input.addEventListener('input', filter);
})();
