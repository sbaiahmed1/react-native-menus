import { asyncSelectionLabel, statusItems } from '../useAsyncMenuItems';
import { flattenMenuItems, type MenuItem } from '../menuItems';

describe('async trigger label between opens', () => {
  const people: MenuItem[] = [
    {
      identifier: 'people',
      title: 'People',
      children: [
        { identifier: 'a', title: 'Alpha', accessibilityLabel: 'First' },
        { identifier: 'b', title: 'Bravo' },
      ],
    },
  ];

  it('uses the current checked leaf from the last response', () => {
    expect(asyncSelectionLabel(people, undefined, 'a')).toBe('First');
    expect(asyncSelectionLabel(people, ['b'], 'a')).toBe('Bravo');
    expect(asyncSelectionLabel(people, [], 'a')).toBeUndefined();
    expect(asyncSelectionLabel(people, ['a', 'b'])).toBeUndefined();
    expect(asyncSelectionLabel([], ['a'])).toBeUndefined();
  });

  it('honors explicit item states and ignores action identifiers', () => {
    const items: MenuItem[] = [
      { identifier: 'a', title: 'Alpha', state: 'off' },
      { identifier: 'b', title: 'Bravo', state: 'on' },
      { identifier: 'retry', title: 'Retry', role: 'action' },
    ];
    expect(asyncSelectionLabel(items, ['a', 'retry'])).toBe('Bravo');
  });
});

describe('async menu rows', () => {
  it('replaces loading with a distinct disabled row for an empty list', () => {
    const loading = statusItems('loading', { loadingText: 'Loading people' });
    const empty = statusItems('empty', { emptyText: 'Nobody here' });
    expect(loading[0]?.identifier).not.toBe(empty[0]?.identifier);
    expect(loading[0]?.title).toBe('Loading people');
    expect(empty[0]?.title).toBe('Nobody here');
    for (const rows of [loading, empty]) {
      expect(flattenMenuItems(rows, [rows[0]!.identifier])).toMatchObject([
        {
          role: 'action',
          disabled: true,
          checked: false,
          keepOpenOnSelect: true,
        },
      ]);
    }
  });

  it('only offers retry where a selection can keep the menu open', () => {
    const options = { errorText: 'Offline', retryLabel: 'Try again' };
    expect(statusItems('error', options, false)).toMatchObject([
      { title: 'Offline', disabled: true },
    ]);
    expect(statusItems('error', options, true)).toMatchObject([
      { title: 'Offline', disabled: true },
      { title: 'Try again', role: 'action', keepOpenOnSelect: true },
    ]);
  });
});
