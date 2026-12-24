import type { NativeMenuItem } from './MenuViewNativeComponent';

export interface MenuItem
  extends Omit<NativeMenuItem, 'parent' | 'checked' | 'mixed'> {
  /** Override the menu selection for this leaf. */
  state?: 'on' | 'off' | 'mixed';
  /** Non-empty children turn this item into a submenu rather than an action. */
  children?: readonly MenuItem[];
}

// The native trigger label follows the effective selection, including item overrides.
export function selectionProps(
  items: readonly NativeMenuItem[],
  multiple: boolean
) {
  const checked = items.filter((item) => item.checked);
  const selectedIdentifier =
    checked.length === 1 ? checked[0]?.identifier : undefined;
  return {
    multiple,
    hasSelectedIdentifier: selectedIdentifier !== undefined,
    selectedIdentifier,
  };
}

export function createItemState(
  selectedIdentifiers?: readonly string[],
  keepOpenOnSelect = false,
  selectedIdentifier?: string
) {
  const selected = new Set(
    selectedIdentifiers ??
      (selectedIdentifier !== undefined ? [selectedIdentifier] : [])
  );
  return ({ children, state, ...item }: MenuItem) => {
    const submenu = !!children?.length;
    return {
      ...item,
      checked:
        !submenu && (state ? state === 'on' : selected.has(item.identifier)),
      mixed: !submenu && state === 'mixed',
      keepOpenOnSelect: !submenu && (item.keepOpenOnSelect ?? keepOpenOnSelect),
    };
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
  const itemState = createItemState(
    selectedIdentifiers,
    keepOpenOnSelect,
    selectedIdentifier
  );
  const result: NativeMenuItem[] = [];
  const seen = __DEV__ ? new Set<string>() : undefined;

  function append(level: readonly MenuItem[], parent: number) {
    for (const item of level) {
      if (seen?.has(item.identifier)) {
        console.warn(
          `[react-native-menus] Duplicate identifier "${item.identifier}". Use a unique identifier for every row, including nested items.`
        );
      }
      seen?.add(item.identifier);

      const index = result.push({
        ...itemState(item),
        parent,
      });
      if (item.children?.length) append(item.children, index);
    }
  }

  append(items, 0);
  return result;
}
