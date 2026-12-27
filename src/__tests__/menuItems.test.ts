import { flattenMenuItems, selectionProps, type MenuItem } from '../menuItems';

const copy = { identifier: 'copy', title: 'Copy' };
const paste = { identifier: 'paste', title: 'Paste', disabled: true };
const group = { identifier: 'edit', title: 'Edit', children: [copy, paste] };

describe('menu items passed to Fabric', () => {
  it('passes only the resolved image URI and shape to native rows', () => {
    const icon = { uri: 'https://example.test/a.png' };
    const [item] = flattenMenuItems([
      { ...copy, icon, iconShape: 'circle', keywords: ['duplicate'] },
    ]);
    expect(item).toMatchObject({ iconUri: icon.uri, iconCircular: true });
    expect(item).not.toHaveProperty('keywords');
    expect(item).not.toHaveProperty('icon');
  });
  it('keeps inline sections as separate sibling groups and checks only leaves', () => {
    const rows = flattenMenuItems(
      [
        { ...copy, role: 'radio' },
        {
          ...group,
          displayInline: true,
          state: 'on',
          children: [
            { identifier: 'a', title: 'A', role: 'radio' },
            { identifier: 'b', title: 'B', role: 'radio' },
          ],
        },
        { ...paste, children: [], displayInline: true },
      ],
      ['copy', 'edit', 'a', 'b', 'paste'],
      true
    );
    expect(rows[1]).toMatchObject({
      displayInline: true,
      keepOpenOnSelect: false,
      checked: false,
    });
    expect(rows.map(({ parent, checked }) => [parent, checked])).toEqual([
      [0, true],
      [0, false],
      [2, true],
      [2, false],
      [0, true],
    ]);
  });

  it('mixes roles without making actions selectable or changing their dismissal rules', () => {
    const items: MenuItem[] = [
      { ...copy, role: 'checkbox', state: 'mixed' },
      { ...paste, role: 'checkbox' },
      {
        ...group,
        role: 'radio',
        children: [
          { identifier: 'date', title: 'Date', role: 'radio' },
          { identifier: 'name', title: 'Name', role: 'radio' },
        ],
      },
      {
        identifier: 'done',
        title: 'Done',
        role: 'action',
        state: 'on',
        keepOpenOnSelect: false,
      },
    ];
    const rows = flattenMenuItems(
      items,
      ['copy', 'paste', 'edit', 'name', 'done'],
      true
    );
    expect(
      rows.map(({ role, checked, mixed, keepOpenOnSelect }) => [
        role,
        checked,
        mixed,
        keepOpenOnSelect,
      ])
    ).toEqual([
      ['checkbox', false, true, true],
      ['checkbox', true, false, true],
      [undefined, false, false, false],
      ['radio', false, false, true],
      ['radio', true, false, true],
      ['action', false, false, false],
    ]);
    expect(
      selectionProps(flattenMenuItems(items, ['name', 'done']), true)
        .selectedIdentifier
    ).toBe('name');
  });

  it('resolves conflicting radios per level, preferring explicit on and then menu order', () => {
    const rows: MenuItem[] = [
      { ...copy, role: 'radio' },
      { ...paste, role: 'radio', state: 'on' },
      {
        ...group,
        children: [
          { identifier: 'a', title: 'A', role: 'radio', state: 'mixed' },
          { identifier: 'b', title: 'B', role: 'radio', state: 'off' },
          { identifier: 'c', title: 'C', role: 'radio' },
          { identifier: 'd', title: 'D', role: 'radio' },
        ],
      },
    ];
    const items = flattenMenuItems(rows, ['copy', 'a', 'b', 'd', 'c']);
    expect(
      items.filter((item) => item.checked).map((item) => item.identifier)
    ).toEqual(['paste', 'c']);
    expect(items.some((item) => item.mixed)).toBe(false);
  });

  it('supports roles without a menu selection and ignores action state', () => {
    const items = flattenMenuItems([
      { ...copy, role: 'action', state: 'mixed' },
      { ...paste, role: 'radio' },
      { identifier: 'save', title: 'Save', role: 'checkbox', state: 'on' },
    ]);
    expect(items.map(({ checked, mixed }) => [checked, mixed])).toEqual([
      [false, false],
      [false, false],
      [true, false],
    ]);
  });

  it('clears single selection when controlled multi-selection is empty', () => {
    expect(
      selectionProps(flattenMenuItems([copy], undefined, false, 'copy'), false)
    ).toEqual({
      multiple: false,
      hasSelectedIdentifier: true,
      selectedIdentifier: 'copy',
    });
    expect(
      selectionProps(flattenMenuItems([copy], [], false, 'copy'), true)
    ).toStrictEqual({
      multiple: true,
      hasSelectedIdentifier: false,
      selectedIdentifier: undefined,
    });
  });

  it('keeps an explicitly selected empty identifier distinct from no selection', () => {
    const row = { ...copy, identifier: '' };
    expect(
      selectionProps(flattenMenuItems([row], undefined, false, ''), false)
        .hasSelectedIdentifier
    ).toBe(true);
    expect(
      selectionProps(flattenMenuItems([row]), false).hasSelectedIdentifier
    ).toBe(false);
    expect(flattenMenuItems([row], undefined, false, '')[0]?.checked).toBe(
      true
    );
    expect(flattenMenuItems([row])[0]?.checked).toBe(false);
  });

  it('derives the trigger label only from a sole checked leaf after overrides', () => {
    const rows: MenuItem[] = [
      { ...group, children: [{ ...copy, state: 'on' }] },
      { ...paste, state: 'off' },
    ];
    expect(
      selectionProps(flattenMenuItems(rows), false).selectedIdentifier
    ).toBe('copy');
    expect(
      selectionProps(flattenMenuItems(rows, undefined, false, 'paste'), false)
        .selectedIdentifier
    ).toBe('copy');
    const many = flattenMenuItems([copy, paste], ['copy', 'paste']);
    expect(selectionProps(many, true).hasSelectedIdentifier).toBe(false);
    const mixed = flattenMenuItems([{ ...copy, state: 'mixed' }]);
    expect(selectionProps(mixed, false).hasSelectedIdentifier).toBe(false);
  });

  it('resolves explicit leaf states before controlled selection', () => {
    const rows: MenuItem[] = [
      { ...group, state: 'mixed', children: [{ ...copy, state: 'mixed' }] },
      { ...paste, state: 'off' },
      { identifier: 'save', title: 'Save', state: 'on' },
    ];
    expect(
      flattenMenuItems(rows, ['copy', 'paste']).map(({ checked, mixed }) => [
        checked,
        mixed,
      ])
    ).toEqual([
      [false, false],
      [false, true],
      [false, false],
      [true, false],
    ]);
    expect(flattenMenuItems([copy], undefined, false, 'copy')[0]?.checked).toBe(
      true
    );
    expect(flattenMenuItems([copy], [], false, 'copy')[0]?.checked).toBe(false);
  });

  it('warns about repeated identifiers across levels in development', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      flattenMenuItems([group, copy]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('copy'));
    } finally {
      warn.mockRestore();
    }
  });

  it('keeps checked states aligned for a large menu', () => {
    const rows = Array.from({ length: 1000 }, (_, index) => ({
      title: String(index),
      identifier: String(index),
    }));
    const result = flattenMenuItems(rows, ['999']);
    expect(result).toHaveLength(1000);
    expect(
      result.filter((item) => item.checked).map((item) => item.identifier)
    ).toEqual(['999']);
  });

  it('preserves order and references the right parent at each level', () => {
    const items = flattenMenuItems([
      {
        identifier: 'more',
        title: 'More',
        children: [group, { identifier: 'save', title: 'Save' }],
      },
      { identifier: 'done', title: 'Done' },
    ]);
    expect(items.map(({ identifier, parent }) => [identifier, parent])).toEqual(
      [
        ['more', 0],
        ['edit', 1],
        ['copy', 2],
        ['paste', 2],
        ['save', 1],
        ['done', 0],
      ]
    );
    expect(items.every((item) => !('children' in item))).toBe(true);
  });

  it('checks only selected leaves, including disabled ones', () => {
    const ids = ['edit', 'copy', 'paste', 'missing'];
    expect(flattenMenuItems([group], ids).map((item) => item.checked)).toEqual([
      false,
      true,
      true,
    ]);
    expect(flattenMenuItems([group], []).every((item) => !item.checked)).toBe(
      true
    );
  });

  it('applies explicit overrides in either direction and treats empty children as a leaf', () => {
    const item: MenuItem = { ...copy, children: [] };
    expect(flattenMenuItems([item], ['copy'])[0]).toMatchObject({
      checked: true,
      keepOpenOnSelect: false,
    });
    expect(
      flattenMenuItems([{ ...item, keepOpenOnSelect: true }])[0]
        ?.keepOpenOnSelect
    ).toBe(true);
    expect(
      flattenMenuItems(
        [{ ...group, children: [copy, { ...paste, keepOpenOnSelect: false }] }],
        [],
        true
      ).map((row) => row.keepOpenOnSelect)
    ).toEqual([false, true, false]);
  });

  it('preserves per-item styling, grouping and accessibility without mutating input', () => {
    const item = Object.freeze({
      ...copy,
      color: '#004477',
      tintColor: '#112233',
      separatorBefore: true,
      iosDisplayInline: true,
      iosImage: 'Copy',
      androidIcon: 'ic_copy',
      iconSize: 18,
      testID: 'copy-button',
      accessibilityLabel: 'Copy text',
    });
    expect(flattenMenuItems([item])[0]).toMatchObject(item);
    expect(flattenMenuItems()).toEqual([]);
  });
});
