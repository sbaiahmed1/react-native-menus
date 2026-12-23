import { flattenMenuItems, selectionProps, type MenuItem } from '../menuItems';

const copy = { identifier: 'copy', title: 'Copy' };
const paste = { identifier: 'paste', title: 'Paste', disabled: true };
const group = { identifier: 'edit', title: 'Edit', children: [copy, paste] };

describe('menu items passed to Fabric', () => {
  it('clears single selection when controlled multi-selection is empty', () => {
    expect(selectionProps('copy')).toEqual({
      multiple: false,
      hasSelectedIdentifier: true,
      selectedIdentifier: 'copy',
    });
    expect(selectionProps('copy', [])).toStrictEqual({
      multiple: true,
      hasSelectedIdentifier: false,
      selectedIdentifier: undefined,
    });
  });

  it('keeps an explicitly selected empty identifier distinct from no selection', () => {
    expect(selectionProps('').hasSelectedIdentifier).toBe(true);
    expect(selectionProps().hasSelectedIdentifier).toBe(false);
    const row = { ...copy, identifier: '' };
    expect(flattenMenuItems([row], undefined, false, '')[0]?.checked).toBe(
      true
    );
    expect(flattenMenuItems([row])[0]?.checked).toBe(false);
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
