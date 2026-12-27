import { Image } from 'react-native';
import type { NativeMenuItem } from './MenuViewNativeComponent';

export interface MenuItem
  extends Omit<
    NativeMenuItem,
    'parent' | 'checked' | 'mixed' | 'iconUri' | 'iconCircular'
  > {
  /** A bundled image (require) or a remote image URI. */
  icon?: number | { uri: string };
  iconShape?: 'square' | 'circle';
  /** Explicit leaf behavior. Radio choices are exclusive within their menu level. */
  role?: 'action' | 'checkbox' | 'radio';
  /** Override the menu selection for this leaf. */
  state?: 'on' | 'off' | 'mixed';
  /** Non-empty children create a submenu by default, or an inline section with displayInline. */
  children?: readonly MenuItem[];
  /** Additional terms for local search. Never shown as menu text. */
  keywords?: readonly string[];
}

// The native trigger label follows the effective selection, including item overrides.
export function soleCheckedItem(items: readonly NativeMenuItem[]) {
  const checked = items.filter((item) => item.checked);
  return checked.length === 1 ? checked[0] : undefined;
}

export function selectionProps(
  items: readonly NativeMenuItem[],
  multiple: boolean
) {
  const selectedIdentifier = soleCheckedItem(items)?.identifier;
  return {
    multiple,
    hasSelectedIdentifier: selectedIdentifier !== undefined,
    selectedIdentifier,
  };
}

type ResolvedItem = Omit<MenuItem, 'children' | 'state'> & {
  checked: boolean;
  mixed: boolean;
  keepOpenOnSelect: boolean;
};

export function createLevelResolver(
  selectedIdentifiers?: readonly string[],
  keepOpenOnSelect = false,
  selectedIdentifier?: string
) {
  const selected = new Set(
    selectedIdentifiers ??
      (selectedIdentifier !== undefined ? [selectedIdentifier] : [])
  );
  return (items: readonly MenuItem[]): ResolvedItem[] => {
    // Resolve each sibling group independently. Explicit state wins over IDs,
    // then menu order breaks ties if the caller supplies conflicting choices.
    let radio = -1;
    for (const [index, item] of items.entries()) {
      if (item.role !== 'radio' || item.children?.length) continue;
      if (item.state === 'on') {
        radio = index;
        break;
      }
      if (radio === -1 && !item.state && selected.has(item.identifier)) {
        radio = index;
      }
    }
    return items.map(({ children, state, ...item }, index) => {
      const submenu = !!children?.length;
      const checkable = !submenu && item.role !== 'action';
      const on = state ? state === 'on' : selected.has(item.identifier);
      return {
        ...item,
        role: submenu ? undefined : item.role,
        checked: checkable && (item.role === 'radio' ? index === radio : on),
        mixed: checkable && item.role !== 'radio' && state === 'mixed',
        keepOpenOnSelect:
          !submenu && (item.keepOpenOnSelect ?? keepOpenOnSelect),
      };
    });
  };
}

export interface SelectionOptions {
  selectedIdentifier?: string;
  selectedIdentifiers?: readonly string[];
  keepOpenOnSelect?: boolean;
}

export type AccessibleItem = ResolvedItem & {
  indicatorRole: MenuItem['role'];
  role: NonNullable<MenuItem['role']>;
};

// Search and web announce the same roles. Preserve the explicit role separately
// so the web menu can still draw the original indicator for legacy items.
export function createAccessibleLevelResolver({
  selectedIdentifier,
  selectedIdentifiers,
  keepOpenOnSelect,
}: SelectionOptions) {
  const resolve = createLevelResolver(
    selectedIdentifiers,
    keepOpenOnSelect,
    selectedIdentifier
  );
  const single =
    selectedIdentifier !== undefined && selectedIdentifiers === undefined;
  const controlled = single || selectedIdentifiers !== undefined;
  return (items: readonly MenuItem[]): AccessibleItem[] => {
    const rows = resolve(items);
    // Explicit overrides may check several rows in a single-select menu.
    const inferRadio =
      single &&
      rows.filter((row) => row.checked && row.role !== 'checkbox').length < 2;
    return rows.map((row, index) => {
      const item = items[index]!;
      let role: NonNullable<MenuItem['role']> = 'action';
      if (!item.children?.length) {
        if (row.role) role = row.role;
        else if (inferRadio && !row.mixed) role = 'radio';
        else if (controlled || item.state !== undefined) role = 'checkbox';
      }
      return { ...row, indicatorRole: row.role, role };
    });
  };
}

// Fabric cannot represent recursive structs. A parent references an earlier
// entry, so native code can reconstruct the tree in one pass without parsing JSON.
export function flattenMenuItems(
  items: readonly MenuItem[] = [],
  selectedIdentifiers?: readonly string[],
  keepOpenOnSelect = false,
  selectedIdentifier?: string
): NativeMenuItem[] {
  const resolveLevel = createLevelResolver(
    selectedIdentifiers,
    keepOpenOnSelect,
    selectedIdentifier
  );
  const result: NativeMenuItem[] = [];
  const seen = __DEV__ ? new Set<string>() : undefined;

  function append(level: readonly MenuItem[], parent: number) {
    const rows = resolveLevel(level);
    for (const [i, item] of level.entries()) {
      if (seen?.has(item.identifier)) {
        console.warn(
          `[react-native-menus] Duplicate identifier "${item.identifier}". Use a unique identifier for every row, including nested items.`
        );
      }
      seen?.add(item.identifier);

      const { icon, iconShape, ...fields } = rows[i]!;
      const nativeItem = { ...fields, parent };
      delete nativeItem.keywords;
      const uri =
        typeof icon === 'number'
          ? Image.resolveAssetSource(icon)?.uri
          : icon?.uri;
      const index = result.push(
        uri
          ? {
              ...nativeItem,
              iconUri: uri,
              iconCircular: iconShape === 'circle',
            }
          : nativeItem
      );
      if (item.children?.length) append(item.children, index);
    }
  }

  append(items, 0);
  return result;
}
