import {
  createAccessibleLevelResolver,
  type MenuItem,
  type SelectionOptions,
} from './menuItems';

// The Search action is private. No identifier or test ID is reserved by the API.
export function searchAction(
  items: readonly MenuItem[],
  label: string
): MenuItem {
  const ids = new Set<string>();
  function visit(level: readonly MenuItem[]) {
    for (const item of level) {
      ids.add(item.identifier);
      if (item.testID) ids.add(item.testID);
      if (item.children) visit(item.children);
    }
  }
  visit(items);
  let identifier = 'menu-search';
  while (ids.has(identifier)) identifier += '-';
  return {
    identifier,
    title: label,
    role: 'action',
    keepOpenOnSelect: false,
    iosSymbol: 'magnifyingglass',
    androidIcon: 'android:ic_menu_search',
  };
}

type ResolvedItem = ReturnType<
  ReturnType<typeof createAccessibleLevelResolver>
>[number];

export function searchRows(
  items: readonly MenuItem[],
  options: SelectionOptions = {}
) {
  const resolve = createAccessibleLevelResolver(options);
  const rows: (ResolvedItem & { path: string; group: number })[] = [];
  let nextGroup = 0;
  function visit(level: readonly MenuItem[], path: string) {
    // Distinct sibling lists can share a title, or have no title at all.
    const group = nextGroup++;
    // Resolve each original sibling group before filtering, including radio ties.
    const resolved = resolve(level);
    level.forEach((item, index) => {
      if (item.children?.length) {
        if (!item.disabled) {
          visit(item.children, [path, item.title].filter(Boolean).join(' › '));
        }
      } else {
        rows.push({ ...resolved[index]!, path, group });
      }
    });
  }
  visit(items, '');
  return rows;
}

export type SearchRow = ReturnType<typeof searchRows>[number];

export function filterRows(rows: SearchRow[], query: string) {
  const text = query.trim().toLowerCase();
  return text
    ? rows.filter((row) => row.title.toLowerCase().includes(text))
    : rows;
}
