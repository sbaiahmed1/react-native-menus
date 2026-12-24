(() => {
  const phones = document.querySelector('.phones');
  const picker = document.querySelectorAll('.phone-picker button');
  picker.forEach((button) => {
    button.onclick = () => {
      phones.dataset.phone = button.dataset.phone;
      picker.forEach((option) =>
        option.setAttribute('aria-pressed', String(option === button))
      );
    };
  });
  const types = [
    [
      'sort',
      ['Date', 'Name', 'Size', 'Kind'],
      [
        'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20',
        'M2 19L8 4L14 19M4 14H12M16 11Q21 9 21 14V19M21 15Q13 14 16 19Q18 20 21 18',
        'M3 19V14H7V19ZM10 19V9H14V19ZM17 19V4H21V19Z',
        'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
      ],
    ],
    [
      'actions',
      ['Reply', 'Forward', 'Archive', 'Delete'],
      [
        'M10 5L3 12L10 19V15Q18 14 21 20Q21 8 10 9Z',
        'M14 5L21 12L14 19V15Q6 14 3 20Q3 8 14 9Z',
        'M3 3H21V8H3ZM5 8V21H19V8M10 12H14',
        'M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17',
      ],
    ],
    [
      'filters',
      ['Pinned', 'Unread', 'Flagged', 'Done'],
      [
        'M7 3H17L16 11L20 15H4L8 11ZM12 15V22',
        'M3 5H21V19H3ZM3 5L12 13L21 5',
        'M5 22V3H20L16 8L20 13H5',
        'M4 12L10 18L20 6',
      ],
    ],
  ];
  const showMenu = window.MenuExamples.createPreview(
    document.querySelector('[data-web-example]')
  );
  function webExample(id, labels) {
    const multi = id === 'filters';
    let selected = multi ? ['pinned', 'unread'] : [];
    let current = id === 'sort' ? 'Date' : 'Message';
    const items = labels.map((title) => ({
      title,
      identifier: title.toLowerCase(),
      ...(title === 'Delete'
        ? { destructive: true, separatorBefore: true }
        : {}),
      ...(title === 'Done'
        ? { keepOpenOnSelect: false, separatorBefore: true }
        : {}),
    }));
    function update() {
      showMenu({
        label: multi
          ? 'Filters (' + selected.length + ')'
          : id === 'sort'
            ? 'Sort by ' + current
            : current,
        menuItems: items,
        selectedIdentifier: id === 'sort' ? current.toLowerCase() : undefined,
        selectedIdentifiers: multi ? selected : undefined,
        keepOpenOnSelect: multi,
        onMenuSelect: ({ nativeEvent: { identifier, title } }) => {
          if (identifier === 'done') return;
          if (multi)
            selected = selected.includes(identifier)
              ? selected.filter((value) => value !== identifier)
              : [...selected, identifier];
          else current = title;
          update();
        },
      });
    }
    update();
  }
  const buttons = [...document.querySelectorAll('.modes button')];
  function select(mode) {
    const [id, labels, icons] = types[mode];
    webExample(id, labels);
    buttons.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(i === mode))
    );
    document.querySelector('.customize').href =
      'playground/index.html?preset=' + id;
    document.querySelectorAll('.device').forEach((device) => {
      const trigger = device.querySelector('.launch'),
        list = device.querySelector('.choices');
      const chosen = new Set(mode === 2 ? [0, 1] : mode === 0 ? [0] : []);
      function show(open) {
        list.hidden = !open;
        trigger.setAttribute('aria-expanded', String(open));
      }
      function update() {
        trigger.textContent =
          mode === 0
            ? 'Sort by ' + labels[[...chosen][0]]
            : mode === 1
              ? 'Message'
              : 'Filters (' + chosen.size + ')';
        Array.from(list.children).forEach((b, i) => {
          if (mode !== 1 && labels[i] !== 'Done')
            b.setAttribute('aria-pressed', String(chosen.has(i)));
        });
      }
      list.replaceChildren();
      labels.forEach((label, i) => {
        const b = document.createElement('button');
        b.innerHTML = `<span>${label}</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>`;
        if (label === 'Delete') b.className = 'delete';
        b.onclick = () => {
          if (mode === 0) {
            chosen.clear();
            chosen.add(i);
          }
          if (mode === 2 && i !== 3)
            chosen.has(i) ? chosen.delete(i) : chosen.add(i);
          update();
          if (mode === 1) trigger.textContent = label;
          if (mode !== 2 || i === 3) {
            show(false);
            trigger.focus({ preventScroll: true });
          }
        };
        list.append(b);
      });
      trigger.onclick = () => show(list.hidden);
      device.onkeydown = (e) => {
        if (e.key === 'Escape') {
          show(false);
          trigger.focus();
        }
      };
      update();
      show(true);
    });
  }
  buttons.forEach((b, i) => (b.onclick = () => select(i)));
  select(0);
})();
