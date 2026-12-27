import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { getMenuCapabilities } from './capabilities';
import type { MenuItem, MenuViewProps } from './index';
import { flattenMenuItems, soleCheckedItem } from './menuItems';

export interface MenuAsyncOptions {
  loadingText?: string;
  emptyText?: string;
  errorText?: string;
  retryLabel?: string;
}

type Status = 'loading' | 'empty' | 'error';
type Props = Omit<MenuViewProps, 'loadMenuItems' | 'asyncOptions'> & {
  showingStatus?: boolean;
};

export function asyncSelectionLabel(
  items: readonly MenuItem[],
  selectedIdentifiers?: readonly string[],
  selectedIdentifier?: string
) {
  const selected = soleCheckedItem(
    flattenMenuItems(items, selectedIdentifiers, false, selectedIdentifier)
  );
  return selected?.accessibilityLabel || selected?.title || undefined;
}

export function statusItems(
  status: Status,
  options: MenuAsyncOptions = {},
  canRetry = getMenuCapabilities().supportsKeepOpenOnSelect
): MenuItem[] {
  const titles = {
    loading: options.loadingText || 'Loading…',
    empty: options.emptyText || 'No items',
    error: options.errorText || 'Could not load items',
  };
  // UIKit may reuse a visible action with the same identifier even when
  // its title changes. Each status must replace the previous action.
  const items: MenuItem[] = [
    {
      identifier: `menu-${status}`,
      title: titles[status],
      role: 'action',
      disabled: true,
      // Use Android's live tooltip instead of the system popup's snapshot.
      keepOpenOnSelect: true,
    },
  ];
  if (status === 'error' && canRetry) {
    items.push({
      identifier: 'menu-retry',
      title: options.retryLabel || 'Retry',
      role: 'action',
      keepOpenOnSelect: true,
    });
  }
  return items;
}

// Resolve the tree before adding Search so status rows are never searchable
// and switching to the search panel keeps the same results until dismissal.
export function useAsyncMenuItems({
  loadMenuItems,
  asyncOptions,
  ...props
}: MenuViewProps): Props {
  const [items, setItems] = useState<readonly MenuItem[]>();
  const [status, setStatus] = useState<Status | undefined>('loading');
  const request = useRef<AbortController | null>(null);
  const source = useRef<'closed' | 'static' | 'async'>('closed');
  const hasLoader = !!loadMenuItems;
  const enabled = hasLoader && !props.disabled;

  useEffect(() => () => request.current?.abort(), []);

  const load = useCallback(async () => {
    if (!loadMenuItems || props.disabled) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setStatus('loading');
    try {
      const loaded = await loadMenuItems(controller.signal);
      if (controller.signal.aborted) return;
      setItems(loaded);
      setStatus(loaded.length ? undefined : 'empty');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [loadMenuItems, props.disabled]);

  const reset = useCallback(() => {
    request.current?.abort();
    request.current = null;
    // The browser derives the trigger's name from its children.
    if (Platform.OS === 'web') setItems(undefined);
    setStatus('loading');
  }, []);

  // Changing the source of a visible menu doesn't fire another open event.
  // An inline loader recreated by a parent render is still the same source.
  useEffect(() => {
    if (!hasLoader && items) setItems(undefined);
    if (source.current === 'closed') return;
    const next = enabled ? 'async' : 'static';
    if (source.current === next) return;
    source.current = next;
    if (enabled) load();
    else reset();
  }, [hasLoader, items, enabled, load, reset]);

  // Native triggers normally derive their name from the visible tree. While
  // it contains only status rows, resolve the current selection against the
  // last successful response without making those rows available to open.
  const { accessibilityLabel, selectedIdentifiers, selectedIdentifier } = props;
  const needsLabel =
    Platform.OS !== 'web' &&
    hasLoader &&
    !accessibilityLabel &&
    (!enabled || !!status);
  const label = useMemo(
    () =>
      needsLabel && items
        ? asyncSelectionLabel(items, selectedIdentifiers, selectedIdentifier)
        : undefined,
    [needsLabel, items, selectedIdentifiers, selectedIdentifier]
  );

  const menu: Props = {
    ...props,
    accessibilityLabel: label ?? accessibilityLabel,
    onMenuOpen(event) {
      source.current = enabled ? 'async' : 'static';
      if (enabled) load();
      props.onMenuOpen?.(event);
    },
    onMenuClose(event) {
      if (source.current === 'async') reset();
      source.current = 'closed';
      props.onMenuClose?.(event);
    },
  };
  if (!loadMenuItems) return menu;
  // An empty tree also dismisses Android's already-open native surface.
  if (!enabled) return { ...menu, menuItems: [] };
  if (!status) return { ...menu, menuItems: items };
  return {
    ...menu,
    menuItems: statusItems(status, asyncOptions),
    showingStatus: true,
    onMenuSelect(event) {
      if (status === 'error' && event.nativeEvent.identifier === 'menu-retry') {
        load();
      }
    },
  };
}
