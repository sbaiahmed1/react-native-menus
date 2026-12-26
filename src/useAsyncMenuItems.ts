import { useCallback, useEffect, useRef, useState } from 'react';
import { getMenuCapabilities } from './capabilities';
import type { MenuItem, MenuViewProps } from './index';

export interface MenuAsyncOptions {
  loadingText?: string;
  emptyText?: string;
  errorText?: string;
  retryLabel?: string;
}

type Status = 'loading' | 'empty' | 'error';
type Props = Omit<MenuViewProps, 'loadMenuItems' | 'asyncOptions'>;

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
  const [result, setResult] = useState<readonly MenuItem[] | Status>('loading');
  const request = useRef<AbortController | null>(null);
  const source = useRef<'closed' | 'static' | 'async'>('closed');
  const enabled = !!loadMenuItems && !props.disabled;

  useEffect(() => () => request.current?.abort(), []);

  const load = useCallback(async () => {
    if (!loadMenuItems || props.disabled) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResult('loading');
    try {
      const items = await loadMenuItems(controller.signal);
      if (!controller.signal.aborted) setResult(items.length ? items : 'empty');
    } catch {
      if (!controller.signal.aborted) setResult('error');
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [loadMenuItems, props.disabled]);

  const reset = useCallback(() => {
    request.current?.abort();
    request.current = null;
    setResult('loading');
  }, []);

  // Changing the source of a visible menu doesn't fire another open event.
  // An inline loader recreated by a parent render is still the same source.
  useEffect(() => {
    if (source.current === 'closed') return;
    const next = enabled ? 'async' : 'static';
    if (source.current === next) return;
    source.current = next;
    if (enabled) load();
    else reset();
  }, [enabled, load, reset]);

  const menu: Props = {
    ...props,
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
  if (typeof result !== 'string') return { ...menu, menuItems: result };
  return {
    ...menu,
    menuItems: statusItems(result, asyncOptions),
    searchable: false,
    onMenuSelect(event) {
      if (result === 'error' && event.nativeEvent.identifier === 'menu-retry') {
        load();
      }
    },
  };
}
