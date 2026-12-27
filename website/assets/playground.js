(() => {
  const root = document.getElementById('rn-menu-site'),
    q = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)];
  let seed = 9;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 78; i++) {
    const x = rand() * 500,
      y = rand() * 155;
    q('.stars').insertAdjacentHTML(
      'beforeend',
      i % 12
        ? `<circle cx="${x}" cy="${y}" r="${rand() + 0.25}" opacity=".72"/>`
        : `<path transform="translate(${x} ${y})" d="M0 -6Q0 0 4 0Q0 0 0 6Q0 0 -4 0Q0 0 0 -6"/>`
    );
    q('.water').insertAdjacentHTML(
      'beforeend',
      `<rect x="${rand() * 500}" y="${310 + rand() * 105}" width="${rand() * 55}" height="1" opacity=".5"/>`
    );
  }
  for (const [layer, color] of ['#5941b2', '#3b2a88', '#20194e'].entries()) {
    let d = '';
    for (let x = 0; x <= 500; x += 2) {
      const edge = Math.abs(x - 270) / 270;
      const y =
        318 +
        layer * 72 -
        edge * (75 + layer * 25) +
        7 * Math.sin(x / 44 + layer);
      const h = (rand() ** 3 * 28 + 6) * (1 + layer * 1.6) * edge ** 2;
      d += `M${x} ${y}v${457 - y}h3V${y}z M${x} ${y - h}l${h * 0.13} ${h}h-${h * 0.26}z `;
    }
    q('.trees').insertAdjacentHTML(
      'beforeend',
      `<path fill="${color}" d="${d}"/>`
    );
  }
  const icon = (d) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const people = [
    {
      title: 'Renée',
      subtitle: 'Design',
      keywords: ['illustration'],
      avatar: 'indigo',
    },
    {
      title: 'José',
      subtitle: 'Engineering',
      keywords: ['mobile'],
      avatar: 'coral',
    },
    {
      title: 'Maya',
      subtitle: 'Product',
      keywords: ['roadmap'],
      avatar: 'mint',
    },
  ];
  async function searchPeople(query, signal) {
    const response = await fetch(
      'https://jsonplaceholder.typicode.com/users?q=' +
        encodeURIComponent(query),
      { signal }
    );
    if (!response.ok) throw new Error('Directory unavailable');
    const users = await response.json();
    return users.map(({ name, email }) => ({
      identifier: name,
      title: name,
      subtitle: email,
    }));
  }
  const presets = [
    [
      'Single select',
      'Sort by',
      'single',
      ['date'],
      ['Date', 'Name', 'Size', 'Kind'],
    ],
    [
      'Actions',
      'Message',
      'action',
      [],
      [
        'Reply',
        { title: 'Forward', subtitle: 'Send to a contact' },
        { title: 'Archive', disabled: true },
        { title: 'Delete', destructive: true, separatorBefore: true },
      ],
    ],
    [
      'Multi-select',
      'Filters',
      'multi',
      ['pinned', 'unread'],
      [
        { title: 'Pinned', role: 'checkbox' },
        { title: 'Unread', role: 'checkbox' },
        { title: 'Flagged', role: 'checkbox' },
        {
          title: 'Sort by date',
          identifier: 'date',
          role: 'radio',
          separatorBefore: true,
        },
        { title: 'Sort by name', identifier: 'name', role: 'radio' },
        {
          title: 'Done',
          role: 'action',
          separatorBefore: true,
          keepOpenOnSelect: false,
        },
      ],
    ],
    [
      'Nested',
      'Move to',
      'action',
      [],
      [
        'Inbox',
        {
          title: 'Projects',
          children: [
            'Design',
            'Development',
            { title: 'Archive', children: ['2025', '2026'] },
          ],
        },
        'Personal',
      ],
    ],
    [
      'Inline groups',
      'Appearance',
      'single',
      ['light'],
      [
        {
          title: 'Theme',
          displayInline: true,
          children: ['System', 'Light', 'Dark'],
        },
      ],
    ],
    [
      'Mixed state',
      'Permissions',
      'multi',
      ['read'],
      ['Read', { title: 'Write', state: 'mixed' }, 'Execute'],
    ],
    ['Tap & hold', 'Weekend plans', 'action', [], ['Reply', 'Archive']],
    [
      'Typeahead',
      'Move to',
      'single',
      ['accounting'],
      [
        'Accounting',
        'Design',
        'Management',
        { title: 'Market Research', disabled: true },
        'Marketing',
        'Media',
      ],
    ],
    ['People', 'Assign to', 'single', ['Renée'], people],
    [
      'Directory',
      'Assign to',
      'single',
      ['Ervin Howell'],
      ['Ervin Howell', 'Leanne Graham'],
    ],
  ];
  const symbols = {
    Date: 'calendar',
    Name: 'textformat',
    Size: 'chart.bar',
    Kind: 'square.grid.2x2',
    Reply: 'arrowshape.turn.up.left',
    Forward: 'arrowshape.turn.up.right',
    Archive: 'archivebox',
    Delete: 'trash',
    Unread: 'envelope',
    Pinned: 'pin',
    Flagged: 'flag',
  };
  const paths = {
    Date: 'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M8 15H9',
    Name: 'M2 19L8 4L14 19M4 14H12M15 12Q21 9 21 14V19M21 15Q13 14 16 19Q18 20 21 18',
    Size: 'M3 20V14H7V20ZM10 20V9H14V20ZM17 20V4H21V20Z',
    Kind: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
    Reply: 'M10 5L3 12L10 19V15Q18 14 21 20Q21 8 10 9Z',
    Forward: 'M14 5L21 12L14 19V15Q6 14 3 20Q3 8 14 9Z',
    Delete: 'M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17',
    Archive: 'M3 3H21V8H3ZM5 8V21H19V8M10 12H14',
    Unread: 'M3 5H21V19H3ZM3 5L12 13L21 5',
    Pinned: 'M7 3H17L16 11L20 15H4L8 11ZM12 15V22',
    Flagged: 'M5 22V3H20L16 8L20 13H5',
  };
  const pop = q('.pop'),
    trigger = q('.trigger'),
    platforms = all('.platform button'),
    stage = q('.stage'),
    feedback = q('.feedback');
  const showWeb = window.MenuExamples.createPreview(q('#live-menu'));
  const searchAction = { title: 'Search', role: 'action' };
  let searching = false;
  const typeahead = window.MenuExamples.createTypeahead();
  let web = true;
  let reveal = '',
    android = false,
    index,
    mode,
    chosen,
    sortBy,
    tree,
    flat,
    props,
    tuning,
    caption,
    stack,
    editing,
    opened;
  const defaults = {
    hapticFeedback: 'none',
    hapticOnOpen: false,
    title: '',
    activationMode: 'press',
    themeVariant: 'system',
    menuAlignment: 'auto',
    androidDisplayMode: 'dialog',
    iosElementSize: 'auto',
    keepOpenOnSelect: false,
    searchable: false,
    disabled: false,
  };
  function build(item) {
    const data = typeof item === 'string' ? { title: item } : item;
    const { avatar, ...fields } = data;
    const nameAsId = ['people', 'directory'].includes(presetKeys[index]);
    const node = {
      identifier: nameAsId ? data.title : data.title.toLowerCase(),
      ...fields,
    };
    if (avatar) {
      node.icon = {
        uri: new URL('../assets/avatar-' + avatar + '.png', document.baseURI)
          .href,
      };
      node.iconShape = 'circle';
    }
    if (symbols[data.title]) node.iosSymbol = symbols[data.title];
    flat.push(node);
    if (data.children) node.children = data.children.map(build);
    return node;
  }
  function reset(i) {
    reveal = 'top';
    index = i;
    const [, label, type, initial, items] = presets[i];
    mode = type;
    caption = label;
    chosen = [...initial];
    flat = [];
    tree = items.map(build);
    sortBy = flat.find((item) => item.role === 'radio')?.identifier;
    props = { ...defaults, keepOpenOnSelect: type === 'multi' };
    tuning = {
      includeSubtitles: true,
      ignoreAccents: true,
      minQueryLength: 2,
      debounceMs: 300,
      previewTitle: 'Weekend plans',
      previewBody: 'Meet at the trailhead at 9 on Saturday?',
      controlled: presetKeys[i] === 'directory',
    };
    if (['people', 'directory'].includes(presetKeys[i]))
      props.searchable = true;
    if (presetKeys[i] === 'inbox') props.activationMode = 'longPress';
    if (presetKeys[i] === 'typeahead') props.androidMenuMaxHeight = 320;
    stack = [];
    editing = 0;
    opened = !hasPrimaryPress() && !tuning.controlled;
    all('.presets button').forEach((b, j) =>
      b.setAttribute('aria-pressed', String(i === j))
    );
    q('.itemEdit').open = false;
    q('.edit').scrollTop = 0;
    controls();
    render();
  }
  presets.forEach(([label], i) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => reset(i);
    q('.presets').append(b);
  });
  q('.reset').onclick = () => reset(index);
  function isInline(node) {
    return (
      node.children?.length &&
      !node.disabled &&
      (node.displayInline || (!android && !web && node.iosDisplayInline))
    );
  }
  function field(parent, label, obj, key, options) {
    const wrap = document.createElement('label');
    wrap.append(label);
    const select = Array.isArray(options);
    const el = document.createElement(select ? 'select' : 'input');
    if (select)
      options.forEach((value) =>
        el.add(new window.Option(value || 'Inherit', value))
      );
    else el.type = options || 'text';
    if (el.type === 'text' || key === 'editing') wrap.className = 'stack';
    if (el.type === 'checkbox') el.checked = !!obj[key];
    else el.value = obj[key] ?? '';
    if (el.type === 'number') {
      el.placeholder = 'Auto';
      el.min = key.startsWith('menuOffset')
        ? -100
        : key === 'androidMenuWidth'
          ? 160
          : key === 'androidMenuMaxHeight'
            ? 96
            : 0;
      el.max =
        key === 'debounceMs'
          ? 2000
          : key.startsWith('androidMenuM') || key.endsWith('Width')
            ? 600
            : 100;
    }
    if (el.type === 'text') el.maxLength = 60;
    if (el.type === 'color' && !obj[key])
      el.value = key === 'checkedColor' ? '#007aff' : '#8e8e93';
    el.name = key;
    el.oninput = () => {
      if (key === 'editing') {
        editing = el.selectedIndex;
        itemControls();
        q('[name=editing]').focus();
        return;
      }
      if (el.type === 'checkbox') obj[key] = el.checked;
      else if (el.type === 'number' && el.value !== '')
        obj[key] = Math.max(
          +el.min,
          Math.min(+el.max, Math.round(el.valueAsNumber))
        );
      else if (el.value === '') delete obj[key];
      else obj[key] = el.value;
      if (key === 'title' && obj !== props) {
        if (!obj.title) obj.title = obj.identifier;
        q('[name=editing]').options[editing].textContent = obj.title;
      }
      const item = obj !== props && obj !== tuning;
      if (item) {
        stack = [];
        function path(nodes) {
          for (const n of nodes) {
            if (n === obj) return true;
            if (n.children && path(n.children)) {
              if (n.disabled) stack = [];
              else if (!isInline(n)) stack.unshift(n);
              return true;
            }
          }
        }
        path(tree);
      } else stack = [];
      reveal = item ? obj.identifier : 'top';
      opened =
        !props.disabled && !tuning.controlled && (!hasPrimaryPress() || item);
      if (key === 'controlled') controls();
      render();
    };
    el.onchange = () => {
      if (el.type === 'number' || el.type === 'text') el.value = obj[key] ?? '';
    };
    wrap.append(el);
    parent.append(wrap);
  }
  function itemControls() {
    const box = q('.itemFields');
    box.replaceChildren();
    const node = flat[editing];
    field(
      box,
      'Edit item',
      { editing: node.identifier },
      'editing',
      flat.map((n) => n.identifier)
    );
    flat.forEach(
      (n, i) => (q('[name=editing]').options[i].textContent = n.title)
    );
    field(box, 'Label', node, 'title');
    field(box, 'Subtitle', node, 'subtitle');
    if (node.icon)
      field(box, 'Image shape', node, 'iconShape', ['circle', 'square']);
    if (node.children) {
      field(box, 'Inline section', node, 'displayInline', 'checkbox');
      if (!web && !android)
        field(box, 'Inline on iOS', node, 'iosDisplayInline', 'checkbox');
    } else {
      if (!node.role || node.role === 'checkbox')
        field(box, 'State', node, 'state', ['', 'on', 'off', 'mixed']);
      field(box, 'Destructive', node, 'destructive', 'checkbox');
    }
    field(box, 'Disabled', node, 'disabled', 'checkbox');
    field(box, 'Separator before', node, 'separatorBefore', 'checkbox');
  }
  function controls() {
    const main = q('.fields'),
      layout = q('.layout');
    main.replaceChildren();
    layout.replaceChildren();
    const prop = (label, key, type, parent = main) =>
      field(parent, label, props, key, type);
    const option = (label, key, type) => field(main, label, tuning, key, type);
    const preset = presetKeys[index];
    if (preset === 'people') {
      option('Include subtitles', 'includeSubtitles', 'checkbox');
      option('Ignore accents', 'ignoreAccents', 'checkbox');
    } else if (preset === 'directory') {
      option('Minimum characters', 'minQueryLength', 'number');
      option('Debounce (ms)', 'debounceMs', 'number');
    } else if (preset === 'inbox') {
      option('Preview title', 'previewTitle');
      option('Preview text', 'previewBody');
    }
    option('Control visibility', 'controlled', 'checkbox');
    if (tuning.controlled) {
      const button = document.createElement('button');
      button.className = 'openState';
      button.textContent = 'Open from state';
      button.onclick = () => setOpen(true);
      main.append(button);
    }
    prop('Menu title', 'title');
    prop('Activation', 'activationMode', ['press', 'longPress']);
    prop('Theme', 'themeVariant', ['system', 'light', 'dark']);
    q('[name=themeVariant]').options[0].textContent = 'Site theme';
    if (android) prop('Display', 'androidDisplayMode', ['dialog', 'tooltip']);
    else if (!web)
      prop('Row size', 'iosElementSize', ['auto', 'small', 'medium', 'large']);
    prop('Keep open', 'keepOpenOnSelect', 'checkbox');
    prop('Searchable', 'searchable', 'checkbox');
    prop('Disabled', 'disabled', 'checkbox');
    prop(
      'Alignment',
      'menuAlignment',
      ['auto', 'start', 'center', 'end'],
      layout
    );
    prop('Offset X', 'menuOffsetX', 'number', layout);
    prop('Offset Y', 'menuOffsetY', 'number', layout);
    if (android) {
      for (const name of ['Width', 'MaxHeight', 'CornerRadius', 'Elevation'])
        prop(
          name.replace(/([a-z])([A-Z])/g, '$1 $2'),
          'androidMenu' + name,
          'number',
          layout
        );
      for (const key of ['checkedColor', 'uncheckedColor'])
        prop(
          key === 'checkedColor' ? 'Checked' : 'Unchecked',
          key,
          'color',
          layout
        );
    }
    if (!web) {
      prop('Haptics', 'hapticFeedback', ['none', 'selection'], layout);
      prop('Haptic on open', 'hapticOnOpen', 'checkbox', layout);
    }
    itemControls();
  }
  const quote = JSON.stringify;
  function hasPrimaryPress() {
    return (
      presetKeys[index] === 'inbox' && props.activationMode === 'longPress'
    );
  }
  // Simple tooltips use Android's system popup, which handles its own keys.
  function hasAndroidTypeahead() {
    return (
      android &&
      (props.androidDisplayMode === 'dialog' ||
        props.searchable ||
        mode === 'multi' ||
        props.keepOpenOnSelect ||
        props.menuAlignment !== 'auto' ||
        props.menuOffsetX ||
        props.menuOffsetY ||
        props.androidMenuWidth ||
        props.androidMenuMaxHeight ||
        props.androidMenuCornerRadius != null ||
        props.androidMenuElevation != null ||
        tree.some(
          (n) =>
            n.children ||
            n.subtitle ||
            n.state === 'mixed' ||
            n.role === 'radio' ||
            n.role === 'checkbox' ||
            n.keepOpenOnSelect
        ))
    );
  }
  function readMessage() {
    feedback.textContent = 'onPrimaryPress · Message opened';
  }
  function activeSettings() {
    const settings = { ...props };
    const {
      includeSubtitles,
      ignoreAccents,
      previewTitle,
      previewBody,
      minQueryLength = 1,
      debounceMs = 300,
    } = tuning;
    if (props.searchable && presetKeys[index] === 'people') {
      settings.searchable = { includeSubtitles, ignoreAccents };
    }
    if (props.searchable && presetKeys[index] === 'directory') {
      settings.searchable = {
        minQueryLength,
        debounceMs,
        onSearch: searchPeople,
      };
    }
    if (hasPrimaryPress() && (previewTitle || previewBody)) {
      settings.preview = { title: previewTitle || '', body: previewBody || '' };
    }
    return Object.entries(settings).filter(
      ([k, v]) =>
        v !== defaults[k] &&
        (!k.startsWith('ios') || (!web && !android)) &&
        (!k.startsWith('haptic') || !web) &&
        (!/^(android|checked|unchecked)/.test(k) || android)
    );
  }
  function source() {
    const lines = [];
    function rows(nodes, pad) {
      for (const node of nodes) {
        lines.push(pad + '{');
        for (const [key, value] of Object.entries(node)) {
          if (key === 'children') {
            lines.push(pad + '  children: [');
            rows(value, pad + '    ');
            lines.push(pad + '  ],');
          } else if (key === 'icon') {
            const file = value.uri.split('/').pop();
            lines.push(
              pad +
                '  icon: { uri: ' +
                quote(
                  'https://sbaiahmed1.github.io/react-native-menus/assets/' +
                    file
                ) +
                ' },'
            );
          } else lines.push(pad + '  ' + key + ': ' + quote(value) + ',');
        }
        lines.push(pad + '},');
      }
    }
    rows(tree, '  ');
    const multi = mode === 'multi',
      action = mode === 'action';
    const settings = activeSettings();
    const remote = props.searchable && presetKeys[index] === 'directory';
    const jsx = settings.map(([k, v]) => {
      if (k === 'searchable' && remote) {
        return (
          '      searchable={{ minQueryLength: ' +
          v.minQueryLength +
          ', debounceMs: ' +
          v.debounceMs +
          ', onSearch: searchPeople }}'
        );
      }
      return '      ' + k + (v === true ? '' : '={' + quote(v) + '}');
    });
    if (tuning.controlled)
      jsx.push('      isOpen={open}', '      onOpenChange={setOpen}');
    if (hasPrimaryPress())
      jsx.push("      onPrimaryPress={() => console.log('Message opened')}");
    if (sortBy) jsx.push('      selectedIdentifiers={[...selected, sortBy]}');
    else if (!action)
      jsx.push('      selectedIdentifier' + (multi ? 's' : '') + '={selected}');
    const nl = String.fromCharCode(10);
    const code = [
      ...(action && !tuning.controlled
        ? []
        : ["import { useState } from 'react';"]),
      tuning.controlled
        ? "import { Button, Text } from 'react-native';"
        : "import { Text } from 'react-native';",
      "import { MenuView, type MenuItem } from 'react-native-menus';",
      '',
      'export function ExampleMenu() {',
      ...(tuning.controlled
        ? ['  const [open, setOpen] = useState(false);']
        : []),
      ...(action
        ? []
        : [
            '  const [selected, setSelected] = useState' +
              (multi ? '<string[]>' : '') +
              '(' +
              quote(multi ? chosen : chosen[0]) +
              ');',
            ...(sortBy
              ? [
                  '  const [sortBy, setSortBy] = useState(' +
                    quote(sortBy) +
                    ');',
                ]
              : []),
            '',
          ]),
      '  return (',
      ...(tuning.controlled
        ? [
            '    <>',
            '    <Button title="Open from state" onPress={() => setOpen(true)} />',
          ]
        : []),
      '    <MenuView',
      '      menuItems={items}',
      ...jsx,
      '      onMenuSelect={({ nativeEvent: { identifier } }) => {',
      ...(action
        ? ['        console.log(identifier);']
        : multi
          ? [
              ...(sortBy
                ? [
                    "        if (identifier === 'done') return;",
                    "        if (identifier === 'date' || identifier === 'name') {",
                    '          setSortBy(identifier);',
                    '          return;',
                    '        }',
                  ]
                : []),
              '        setSelected(ids => ids.includes(identifier)',
              '          ? ids.filter(id => id !== identifier)',
              '          : [...ids, identifier]',
              '        );',
            ]
          : ['        setSelected(identifier);']),
      '      }}',
      '    >',
      '      <Text style={{ padding: 16 }}>',
      '        ' +
        caption +
        (multi ? ' ({selected.length})' : action ? '' : ' {selected}') +
        ' ▾',
      '      </Text>',
      '    </MenuView>',
      ...(tuning.controlled ? ['    </>'] : []),
      '  );',
      '}',
      '',
      'const items: MenuItem[] = [',
      ...lines,
      '];',
      ...(remote
        ? [
            '',
            'async function searchPeople(query: string, signal: AbortSignal): Promise<MenuItem[]> {',
            "  const url = 'https://jsonplaceholder.typicode.com/users?q=';",
            '  const response = await fetch(url + encodeURIComponent(query), { signal });',
            "  if (!response.ok) throw new Error('Directory unavailable');",
            '  const users: { name: string; email: string }[] = await response.json();',
            '  return users.map(({ name, email }) => ({',
            '    identifier: name, title: name, subtitle: email,',
            '  }));',
            '}',
          ]
        : []),
    ].join(nl);

    const pre = q('.sample');
    const pos = pre.scrollTop;
    pre.replaceChildren();
    const tokens = code.split(
      /("(?:[^"\\]|\\.)*"|'[^']*'|\b(?:import|from|const|export|function|return|if|true|false|MenuView|Text|useState|MenuItem)\b)/g
    );
    tokens.forEach((part, i) => {
      if (i % 2 === 0) pre.append(part);
      else {
        const span = document.createElement(/^['"]/.test(part) ? 'em' : 'b');
        span.textContent = part;
        pre.append(span);
      }
    });
    if (reveal) {
      pre.scrollTop = pos;
      const span = [...pre.querySelectorAll('em')].find(
        (el) =>
          el.textContent === quote(reveal) &&
          el.previousSibling?.textContent.endsWith('identifier: ')
      );
      pre.scrollTop = span
        ? span.getBoundingClientRect().top -
          pre.getBoundingClientRect().top +
          pos -
          60
        : 0;
      pre.scrollLeft = 0;
      reveal = '';
    } else pre.scrollTop = pos;
  }
  function selectItem(identifier) {
    const role = flat.find((item) => item.identifier === identifier)?.role;
    if (mode === 'single') chosen = [identifier];
    if (role === 'radio') sortBy = identifier;
    else if (mode === 'multi' && role !== 'action')
      chosen = chosen.includes(identifier)
        ? chosen.filter((id) => id !== identifier)
        : [...chosen, identifier];
    reveal = 'top';
  }
  function render(message) {
    cancelHold();
    typeahead.reset();
    const typeaheadPreset = presetKeys[index] === 'typeahead';
    let navigationHint = 'Use the arrow keys to navigate';
    if (typeaheadPreset) {
      // When several folders match, the result depends on the focused row.
      const matches = tree.filter(
        (item) =>
          !item.disabled &&
          item.title.trimStart().toLowerCase().startsWith('mar')
      );
      navigationHint =
        matches.length === 1
          ? 'Type “mar” to focus ' + matches[0].title
          : 'Type a folder name to move focus';
    }
    const dialog = android && props.androidDisplayMode === 'dialog';
    stage.classList.toggle('android', android);
    stage.classList.toggle('dialog', dialog);
    stage.classList.toggle('web', web);
    platforms.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(i === (web ? 0 : android ? 2 : 1)))
    );
    const triggerLabel =
      caption +
      (mode === 'single'
        ? ' ' + chosen[0]
        : mode === 'multi'
          ? ' (' + chosen.length + ')'
          : '');
    const menuProps = {
      ...Object.fromEntries(activeSettings()),
      menuItems: tree,
      selectedIdentifier: mode === 'single' ? chosen[0] : undefined,
      selectedIdentifiers: sortBy
        ? [...chosen, sortBy]
        : mode === 'multi'
          ? chosen
          : undefined,
    };
    if (tuning.controlled) q('.openState').disabled = props.disabled;
    if (web) {
      if (!tuning.controlled) opened = false;
      else {
        menuProps.isOpen = opened;
        menuProps.onOpenChange = (next) => setOpen(next);
      }
      const hint = props.disabled
        ? 'Trigger disabled'
        : hasPrimaryPress()
          ? 'Tap to read · Hold for actions'
          : props.activationMode === 'longPress'
            ? 'Hold or right-click to open'
            : props.searchable && presetKeys[index] === 'directory'
              ? 'Search JSONPlaceholder for “ervin”'
              : props.searchable && presetKeys[index] === 'people'
                ? 'Search “renee”, “design” or “mobile”'
                : 'Click or press Enter to open';
      feedback.textContent = message || hint;
      showWeb({
        ...menuProps,
        onPrimaryPress: hasPrimaryPress() ? readMessage : undefined,
        label: triggerLabel,
        onMenuOpen: () => {
          feedback.textContent = navigationHint;
        },
        onMenuClose: () => {
          if (feedback.textContent === navigationHint)
            feedback.textContent = hint;
        },
        onMenuSelect: ({ nativeEvent: { identifier } }) => {
          selectItem(identifier);
          render('onMenuSelect · ' + identifier);
        },
      });
      source();
      return;
    }
    if (searching) {
      showWeb({
        ...menuProps,
        searchOnly: true,
        onDismiss() {
          searching = false;
          render();
        },
        onSelect({ identifier, keepOpenOnSelect }) {
          selectItem(identifier);
          searching = keepOpenOnSelect;
          render('onMenuSelect · ' + identifier);
        },
      });
    } else showWeb(null);
    trigger.disabled = props.disabled;
    trigger.setAttribute('aria-expanded', String(opened));
    trigger.textContent = triggerLabel + ' ▾';
    pop.hidden = !opened;
    pop.classList.toggle(
      'dark',
      props.themeVariant === 'dark' ||
        (props.themeVariant === 'system' &&
          document.documentElement.style.colorScheme === 'dark')
    );
    const s = pop.style;
    s.setProperty(
      '--size',
      (android
        ? 48
        : { small: 40, medium: 50, large: 60 }[props.iosElementSize] || 46) +
        'px'
    );
    s.width = android
      ? props.androidMenuWidth
        ? Math.max(160, props.androidMenuWidth) + 'px'
        : dialog
          ? '92%'
          : '230px'
      : '';
    s.maxHeight =
      android && props.androidMenuMaxHeight
        ? Math.max(96, Math.min(300, props.androidMenuMaxHeight)) + 'px'
        : '';
    s.borderRadius = android
      ? (props.androidMenuCornerRadius ?? (dialog ? 24 : 8)) + 'px'
      : '';
    const elevation = props.androidMenuElevation ?? 8;
    s.boxShadow = android
      ? '0 ' +
        elevation +
        'px ' +
        elevation * 2 +
        'px #0003' +
        (dialog ? ',0 0 0 800px #130a3344' : '')
      : '';
    pop.replaceChildren();
    const current = stack.at(-1);
    pop.setAttribute('aria-label', current?.title || props.title || caption);
    function heading(text, back = false, container = pop) {
      const el = document.createElement(back ? 'button' : 'div');
      el.className = 'group';
      el.textContent = (back ? '‹  ' : '') + text;
      if (back) {
        el.setAttribute('role', 'menuitem');
        el.tabIndex = -1;
        el.onclick = () => {
          stack.pop();
          render();
          pop.querySelector('button:enabled')?.focus();
        };
      } else {
        // The menu or inline group already carries this accessible name.
        el.setAttribute('aria-hidden', 'true');
      }
      container.append(el);
    }
    if (!current && menuProps.preview) {
      const card = document.createElement('div');
      card.className = 'messagePreview';
      const title = document.createElement('strong');
      title.textContent = menuProps.preview.title;
      card.append(title, menuProps.preview.body);
      pop.append(card);
    }
    if (current) heading(current.title, true);
    else if (props.title) heading(props.title);
    function itemState(n) {
      const selected =
        n.role === 'radio'
          ? n.identifier === sortBy
          : chosen.includes(n.identifier);
      return n.state ?? (selected ? 'on' : 'off');
    }
    function rows(items, container) {
      const inferRadio =
        mode === 'single' &&
        items.filter((n) => !n.children && itemState(n) === 'on').length <= 1;
      items.forEach((n) => row(n, container, inferRadio));
    }
    function row(n, container, inferRadio) {
      if (isInline(n)) {
        const group = document.createElement('div');
        group.classList.toggle('sep', !!n.separatorBefore);
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', n.title);
        heading(n.title, false, group);
        rows(n.children, group);
        container.append(group);
        return;
      }
      const b = document.createElement('button');
      b.disabled = !!n.disabled;
      b.dataset.menuTitle = n.title;
      b.tabIndex = -1;
      b.classList.toggle('sep', !!n.separatorBefore);
      b.classList.toggle('danger', !!n.destructive);
      const state = itemState(n);
      const role =
        n.role ??
        (inferRadio && state !== 'mixed'
          ? 'radio'
          : mode === 'action' && !n.state
            ? 'action'
            : 'checkbox');
      if (n.children || role === 'action') {
        b.setAttribute('role', 'menuitem');
        if (n.children) b.setAttribute('aria-haspopup', 'menu');
      } else {
        b.setAttribute(
          'role',
          role === 'radio' ? 'menuitemradio' : 'menuitemcheckbox'
        );
        b.setAttribute(
          'aria-checked',
          state === 'mixed' ? 'mixed' : String(state === 'on')
        );
      }
      const label = document.createElement('span');
      label.textContent = n.title;
      if (n.icon) {
        const avatar = document.createElement('img');
        avatar.src = n.icon.uri;
        avatar.alt = '';
        avatar.width = avatar.height = 24;
        avatar.style.borderRadius = n.iconShape === 'circle' ? '50%' : '0';
        b.append(avatar);
      }
      if (n.subtitle) {
        const sub = document.createElement('small');
        sub.textContent = n.subtitle;
        label.append(sub);
      }
      b.append(label);
      if (!android && n.iosSymbol)
        b.insertAdjacentHTML(
          'beforeend',
          icon(
            paths[Object.keys(symbols).find((k) => symbols[k] === n.iosSymbol)]
          )
        );
      const mark = document.createElement('span');
      mark.className = 'mark';
      mark.setAttribute('aria-hidden', 'true');
      if (n.children) mark.textContent = '›';
      else if (state === 'mixed') mark.textContent = '−';
      else if (android && n.role === 'radio')
        mark.textContent = state === 'on' ? '◉' : '○';
      else if (android && n.role === 'checkbox')
        mark.textContent = state === 'on' ? '☑' : '☐';
      else if (state === 'on') mark.textContent = '✓';
      else if (android && b.hasAttribute('aria-checked'))
        mark.textContent = '○';
      if (android && !n.children)
        mark.style.color =
          state === 'off'
            ? props.uncheckedColor || '#8e8e93'
            : props.checkedColor || '#007aff';
      if (!android && (n.role || b.querySelector('svg')))
        b.insertBefore(mark, label);
      else b.append(mark);
      b.onclick = () => {
        if (n === searchAction) {
          searching = true;
          trigger.focus({ preventScroll: true });
          setOpen(false);
          return;
        }
        if (n.children) {
          stack.push(n);
          render();
          pop.querySelector('button:enabled')?.focus();
          return;
        }
        selectItem(n.identifier);
        opened = n.keepOpenOnSelect ?? props.keepOpenOnSelect;
        const idx = all('.pop button').indexOf(b);
        if (!opened) stack = [];
        reveal = 'top';
        render('onMenuSelect · ' + n.identifier);
        if (opened) all('.pop button')[idx]?.focus({ preventScroll: true });
        else trigger.focus({ preventScroll: true });
      };
      container.append(b);
    }
    if (!current && props.searchable) row(searchAction, pop, false);
    rows(current?.children ?? tree, pop);
    positionMenu();
    feedback.textContent = props.disabled
      ? 'Trigger disabled'
      : message ||
        (opened
          ? typeaheadPreset && hasAndroidTypeahead()
            ? navigationHint
            : 'Choose an item'
          : hasPrimaryPress()
            ? 'Tap to read · Hold for actions'
            : props.activationMode === 'longPress'
              ? 'Hold the trigger to open'
              : 'Tap the trigger to open');
    source();
  }
  // Resizing the preview must not replace the focused menu item.
  function positionMenu() {
    if (!opened) return;
    if (android && props.androidDisplayMode === 'dialog') {
      pop.style.transform = '';
      return;
    }
    const x =
      (props.menuOffsetX || 0) +
      (({ start: 1, end: -1 }[props.menuAlignment] || 0) *
        (pop.offsetWidth - trigger.offsetWidth)) /
        2;
    const dx = Math.max(0, (stage.clientWidth - pop.offsetWidth) / 2 - 5);
    const y = Math.min(
      stage.clientHeight - pop.offsetHeight - pop.offsetTop - 60,
      Math.max(-8, props.menuOffsetY || 0)
    );
    pop.style.transform = `translate(${Math.min(dx, Math.max(-dx, x))}px,${y}px)`;
  }
  function setOpen(value, fromEnd = false) {
    if (opened !== value) {
      stack = [];
      opened = value;
      render();
    }
    if (opened && !web) {
      (all('.pop button:enabled').at(fromEnd ? -1 : 0) ?? pop).focus();
    }
  }
  let pointer = null;
  let suppressClick = false;
  function finishHold() {
    clearTimeout(pointer.timer);
    pointer = null;
  }
  function cancelHold() {
    if (!pointer) return;
    finishHold();
    suppressClick = true;
  }
  trigger.onclick = (e) => {
    if (suppressClick && e.detail !== 0) return;
    if (hasPrimaryPress() && !opened) return readMessage();
    if (!e.detail) setOpen(true);
    else if (hasPrimaryPress() || props.activationMode === 'press')
      setOpen(!opened);
  };
  trigger.onkeydown = (e) => {
    if (e.key === 'Escape') cancelHold();
    if (e.key === 'Tab' && opened) setOpen(false);
    if (
      e.key === 'ArrowDown' ||
      e.key === 'ArrowUp' ||
      e.key === 'ContextMenu' ||
      (e.shiftKey && e.key === 'F10')
    ) {
      e.preventDefault();
      setOpen(true, e.key === 'ArrowUp');
    }
  };
  pop.onkeydown = (e) => {
    if (e.key === 'Tab') {
      setOpen(false);
      trigger.focus();
      return;
    }
    const buttons = all('.pop button:enabled');
    const active = buttons.indexOf(e.target);
    if (active < 0) return;
    if (hasAndroidTypeahead() && typeahead.handle(e, buttons, active)) {
      e.preventDefault();
      return;
    }
    const next = {
      ArrowDown: (active + 1) % buttons.length,
      ArrowUp: (active + buttons.length - 1) % buttons.length,
      Home: 0,
      End: buttons.length - 1,
    }[e.key];
    if (typeof next === 'number') {
      e.preventDefault();
      buttons[next].focus();
    }
  };
  trigger.oncontextmenu = (e) => {
    e.preventDefault();
    if (hasPrimaryPress() && !props.disabled && !opened) {
      setOpen(true);
    }
  };
  trigger.onpointerdown = (e) => {
    cancelHold();
    if (!e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    if (props.activationMode === 'longPress' && !props.disabled) {
      pointer = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        timer: setTimeout(() => setOpen(!opened), 500),
      };
    }
  };
  trigger.onpointermove = (e) => {
    if (
      pointer?.id === e.pointerId &&
      Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 10
    ) {
      cancelHold();
    }
  };
  trigger.onpointerup = (e) => {
    if (pointer?.id === e.pointerId) finishHold();
  };
  for (const type of ['blur', 'pointerleave', 'pointercancel'])
    trigger.addEventListener(type, cancelHold);
  stage.onclick = (e) => {
    if (
      !web &&
      opened &&
      !pop.contains(e.target) &&
      !trigger.contains(e.target) &&
      !e.composedPath().includes(pop)
    )
      setOpen(false);
  };
  stage.onkeydown = (e) => {
    if (!web && e.key === 'Escape' && opened) {
      setOpen(false);
      trigger.focus();
    }
  };
  platforms.forEach(
    (b, i) =>
      (b.onclick = () => {
        web = i === 0;
        android = i === 2;
        reveal = 'top';
        stack = [];
        opened = !props.disabled && !hasPrimaryPress() && !tuning.controlled;
        controls();
        render();
      })
  );
  const presetKeys = [
    'sort',
    'actions',
    'filters',
    'nested',
    'inline',
    'mixed',
    'inbox',
    'typeahead',
    'people',
    'directory',
  ];
  const params = new URLSearchParams(window.location.search);
  android = params.get('platform') === 'android';
  web = !android && params.get('platform') !== 'ios';
  reset(Math.max(0, presetKeys.indexOf(params.get('preset'))));
  document.addEventListener('site-theme', () => {
    if (!web && props.themeVariant === 'system') render();
  });
  new window.ResizeObserver(positionMenu).observe(stage);
})();
