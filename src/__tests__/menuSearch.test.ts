import { filterRows, searchAction, searchRows } from '../menuSearch';

const notes = { identifier: 'notes', title: 'Meeting Notes' };
const draft = { identifier: 'draft', title: 'Draft', disabled: true };
const files = {
  identifier: 'files',
  title: 'Files',
  displayInline: true,
  children: [notes, draft],
};

describe('menu search', () => {
  it('opts into subtitle and accent matching and keeps keyword results stable', () => {
    const rows = searchRows([
      {
        ...notes,
        title: 'Café',
        subtitle: 'Résumés',
        keywords: ['München', 'drafts'],
      },
    ]);
    expect(filterRows(rows, 'cafe')).toEqual([]);
    expect(filterRows(rows, 'Résumés')).toEqual([]);
    expect(filterRows(rows, 'resumes', { includeSubtitles: true })).toEqual([]);
    expect(filterRows(rows, 'drafts')[0]).toBe(rows[0]);
    const options = { ignoreAccents: true, includeSubtitles: true };
    for (const query of ['CAFE', ' résumes ', 'munchen', 'cafe\u0301']) {
      expect(filterRows(rows, query, options)[0]).toBe(rows[0]);
    }
  });
  it('reserves no user identifiers or test IDs for the search command', () => {
    const action = searchAction(
      [
        {
          ...files,
          identifier: 'menu-search',
          children: [{ ...notes, testID: 'menu-search-' }],
        },
      ],
      'Find files'
    );
    expect(action).toMatchObject({
      identifier: 'menu-search--',
      title: 'Find files',
      role: 'action',
      keepOpenOnSelect: false,
    });
  });

  it('keeps paths, disabled leaves and empty submenus but skips disabled branches', () => {
    const rows = searchRows([
      { identifier: 'recent', title: 'Recent', children: [files] },
      { ...files, identifier: 'hidden', disabled: true },
      { identifier: 'empty', title: 'Empty', children: [] },
    ]);
    expect(rows.map(({ identifier }) => identifier)).toEqual([
      'notes',
      'draft',
      'empty',
    ]);
    expect(rows[1]).toMatchObject({ disabled: true, path: 'Recent › Files' });
    expect(filterRows(rows, '  nOTEs ')).toEqual([rows[0]]);
    expect(filterRows(rows, 'recent')).toEqual([]);
    expect(filterRows(rows, '  ')).toEqual(rows);
  });

  it('resolves radio ties in each original level before filtering', () => {
    const rows = searchRows(
      [
        { ...notes, role: 'radio' },
        { ...draft, role: 'radio', state: 'on' },
        {
          ...files,
          children: [{ identifier: 'copy', title: 'Copy', role: 'radio' }],
        },
      ],
      { selectedIdentifiers: ['notes', 'copy'] }
    );
    expect(rows.map(({ checked }) => checked)).toEqual([false, true, true]);
    expect(filterRows(rows, 'notes')[0]?.checked).toBe(false);
  });

  it('retains explicit and inferred roles, mixed states and dismissal overrides', () => {
    const rows = searchRows(
      [
        notes,
        { ...draft, state: 'mixed' },
        {
          identifier: 'done',
          title: 'Done',
          role: 'action',
          keepOpenOnSelect: false,
        },
      ],
      { selectedIdentifier: 'notes', keepOpenOnSelect: true }
    );
    expect(rows[0]).toMatchObject({
      checked: true,
      role: 'radio',
      keepOpenOnSelect: true,
    });
    expect(rows[1]).toMatchObject({ mixed: true, role: 'checkbox' });
    expect(rows[2]).toMatchObject({ role: 'action', keepOpenOnSelect: false });
  });
});
