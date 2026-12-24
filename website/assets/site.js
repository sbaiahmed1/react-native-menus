const themeButton = document.getElementById('theme');
function applyTheme(mode) {
  document.documentElement.style.colorScheme = mode;
  themeButton.textContent = mode === 'dark' ? '☀' : '☾';
  themeButton.setAttribute(
    'aria-label',
    'Use ' + (mode === 'dark' ? 'light' : 'dark') + ' theme'
  );
}
try {
  applyTheme(
    window.localStorage.getItem('rnm-theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light')
  );
} catch {}
themeButton.onclick = () => {
  const mode =
    document.documentElement.style.colorScheme === 'dark' ? 'light' : 'dark';
  applyTheme(mode);
  try {
    window.localStorage.setItem('rnm-theme', mode);
  } catch {}
};
document.querySelectorAll('[data-copy]').forEach((button) => {
  const label = button.querySelector('span') || button;
  const text = label.textContent;
  const target =
    document.getElementById(button.dataset.copy) ||
    button.querySelector('code') ||
    document.querySelector('.sample');
  let timer;
  button.onclick = async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(target.textContent);
      label.textContent = 'Copied';
    } catch {
      const parent = target.closest('details');
      if (parent) parent.open = true;
      window.getSelection().selectAllChildren(target);
      label.textContent = 'Press ⌘C or Ctrl+C';
    }
    timer = setTimeout(() => (label.textContent = text), 1800);
  };
});
const anchors = [...document.querySelectorAll('aside a')];
if (anchors.length) {
  const targets = anchors.map((a) => document.querySelector(a.hash));
  function highlight() {
    const active = targets.findLastIndex(
      (el) => el.getBoundingClientRect().top < 140
    );
    anchors.forEach((a, i) =>
      i === active
        ? a.setAttribute('aria-current', 'location')
        : a.removeAttribute('aria-current')
    );
  }
  highlight();
  window.addEventListener('scroll', highlight, { passive: true });
}
const search = document.querySelector('.lookup input');
if (search) {
  const results = document.querySelector('.matches');
  const choices = anchors.map((a) => [a.textContent, a.hash]);
  for (const heading of document.querySelectorAll('#menuview,#menuitem')) {
    const table = heading.nextElementSibling;
    table.querySelectorAll('tbody tr').forEach((row) => {
      const names = [...row.cells[0].querySelectorAll('code')].map(
        (code) => code.textContent
      );
      row.id = heading.id + '-' + names[0];
      for (const name of names)
        choices.push([heading.textContent + ' · ' + name, '#' + row.id]);
    });
  }
  function showResults() {
    const term = search.value.toLowerCase().trim();
    results.hidden = !term;
    results.replaceChildren();
    if (!term) return;
    for (const [label, hash] of choices.filter(([name]) =>
      name.toLowerCase().includes(term)
    )) {
      const a = document.createElement('a');
      a.textContent = label;
      a.href = hash;
      a.onclick = () => {
        results.hidden = true;
        search.value = '';
      };
      results.append(a);
    }
    if (!results.children.length) {
      const empty = document.createElement('p');
      empty.textContent = 'No matching section or prop';
      results.append(empty);
    }
  }
  search.oninput = search.onfocus = showResults;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') results.hidden = true;
    if (
      e.key === 'Enter' &&
      document.activeElement === search &&
      !results.hidden
    )
      results.querySelector('a')?.click();
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.lookup')) results.hidden = true;
  });
}
