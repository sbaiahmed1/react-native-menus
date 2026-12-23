import type { NativeMenuItem } from './MenuViewNativeComponent';

export interface MenuItem extends Omit<NativeMenuItem, 'parent' | 'checked'> {
  /** Non-empty children turn this item into a submenu rather than an action. */
  children?: readonly MenuItem[];
}

export function selectionProps(
  selectedIdentifier?: string,
  selectedIdentifiers?: readonly string[]
) {
  const multiple = selectedIdentifiers !== undefined;
  return {
    multiple,
    selectedIdentifier: multiple ? undefined : selectedIdentifier,
  };
}

// Fabric cannot represent recursive structs. A parent references an earlier
// entry, so native code can reconstruct the tree in one pass without parsing JSON.
export function flattenMenuItems(
  items: readonly MenuItem[] = [],
  selectedIdentifiers?: readonly string[],
  keepOpenOnSelect = false
): NativeMenuItem[] {
  const selected = new Set(selectedIdentifiers);
  const result: NativeMenuItem[] = [];

  function append(level: readonly MenuItem[], parent: number) {
    for (const { children, ...item } of level) {
      const submenu = !!children?.length;
      const index = result.push({
        ...item,
        parent,
        checked: !submenu && selected.has(item.identifier),
        keepOpenOnSelect:
          !submenu && (item.keepOpenOnSelect ?? keepOpenOnSelect),
      });
      if (submenu) append(children, index);
    }
  }

  append(items, 0);
  return result;
}
