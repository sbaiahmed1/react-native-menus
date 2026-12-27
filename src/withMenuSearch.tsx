import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { MenuItem, MenuViewProps, NativeRef } from './index';
import {
  searchAction,
  searchRows,
  type LocalSearchOptions,
} from './menuSearch';
import { SearchPanel } from './SearchPanel';
import { useAsyncMenuItems } from './useAsyncMenuItems';
import { useMenuVisibility } from './useMenuVisibility';
import { Platform } from 'react-native';

export interface MenuSearchOptions extends LocalSearchOptions {
  /** Menu action title, search field label and placeholder. */
  label?: string;
  clearLabel?: string;
  cancelLabel?: string;
  emptyText?: string;
  /** Fetch results for a trimmed query. Returned rows preserve server order. */
  onSearch?: (
    query: string,
    signal: AbortSignal
  ) => Promise<readonly MenuItem[]>;
  /** Change when switching accounts or directories to invalidate remote results. */
  scopeKey?: string | number;
  debounceMs?: number;
  minQueryLength?: number;
  promptText?: string;
  loadingText?: string;
  errorText?: string;
  retryLabel?: string;
}

export interface SearchDialogProps {
  label: string;
  onShow: () => void;
  onDismiss: () => void;
  children: React.ReactNode;
}

export type MenuProps = Omit<
  MenuViewProps,
  'searchable' | 'loadMenuItems' | 'asyncOptions' | 'isOpen' | 'onOpenChange'
> & {
  /** Web can defer a gesture until the controlled parent accepts it. */
  requestVisibilityChange?: (open: boolean) => boolean;
};
type CloseEvent = Parameters<NonNullable<MenuProps['onMenuClose']>>[0];

export function withMenuSearch(
  Menu: React.ComponentType<MenuProps & React.RefAttributes<NativeRef>>,
  Dialog: React.ComponentType<SearchDialogProps>
) {
  const MenuView = React.forwardRef<NativeRef, MenuViewProps>(
    (menuViewProps, ref) => {
      const { isOpen, onOpenChange, ...input } = menuViewProps;
      const { searchable, showingStatus, ...base } = useAsyncMenuItems(input);
      const { menuItems, onMenuSelect } = base;
      // The loader owns status and retry rows. Remote search can still run
      // independently, even before there are any suggestions.
      const suggestions = showingStatus ? undefined : menuItems;
      const options =
        searchable && typeof searchable === 'object' ? searchable : {};
      const label = options.label || 'Search';
      const enabled =
        !!searchable && (!!suggestions?.length || !!options.onSearch);
      const available = enabled && !base.disabled;
      const items = useMemo(() => {
        if (!enabled) return;
        const choices = menuItems ?? [];
        return [searchAction(choices, label), ...choices];
      }, [enabled, menuItems, label]);

      const menu = useRef<NativeRef>(null);
      const pending = useRef(false);
      const deferredClose = useRef<CloseEvent | null>(null);
      const [searching, setSearching] = useState(false);

      const dismiss = useCallback(() => setSearching(false), []);
      const commands = useMemo<NativeRef>(
        () => ({
          open() {
            if (!pending.current && !deferredClose.current)
              menu.current?.open();
          },
          close() {
            if (deferredClose.current) dismiss();
            else {
              pending.current = false;
              menu.current?.close();
            }
          },
        }),
        [dismiss]
      );

      // UIKit needs a laid-out anchor. A style alone can size the host, and
      // a React child can render nothing until its data arrives.
      // The parent may take control after the initial layout event.
      const measureAnchor = Platform.OS === 'ios';
      const [hasSize, setHasSize] = useState(false);
      const visibility = useMenuVisibility(
        ref,
        commands,
        {
          isOpen,
          onOpenChange,
          onMenuOpen: base.onMenuOpen,
          onMenuClose: base.onMenuClose,
        },
        !base.disabled && !!(items ?? menuItems)?.length,
        !measureAnchor || hasSize
      );
      const props: MenuProps = {
        ...base,
        ...visibility,
        onLayout: measureAnchor
          ? (event) => {
              const { width, height } = event.nativeEvent.layout;
              setHasSize(width > 0 && height > 0);
              base.onLayout?.(event);
            }
          : base.onLayout,
      };
      if (Platform.OS === 'web' && isOpen !== undefined) {
        props.requestVisibilityChange = (next) => {
          // Handing off to the search dialog only closes the underlying panel.
          if (!next && pending.current) return true;
          if (isOpen !== next) onOpenChange?.(next);
          return false;
        };
      }
      function requestDismiss() {
        if (isOpen === undefined) dismiss();
        else if (isOpen) onOpenChange?.(false);
      }
      const { onMenuClose } = visibility;
      const closeHandler = useRef(onMenuClose);
      const notifyClose = useCallback(() => {
        const event = deferredClose.current;
        if (!event) return;
        deferredClose.current = null;
        closeHandler.current(event);
      }, []);

      useEffect(() => {
        closeHandler.current = onMenuClose;
        if (!available) {
          pending.current = false;
          if (searching) dismiss();
        }
        // Notify after the panel unmounts and the parent's selection commits.
        if (!searching) notifyClose();
      }, [searching, available, dismiss, onMenuClose, notifyClose]);

      // Selecting a result can remove the trigger and skip the next render.
      useEffect(() => notifyClose, [notifyClose]);

      // Menus without search receive their original handlers and items.
      const overrides: MenuProps | undefined = items && {
        menuItems: items,
        onMenuSelect(event) {
          if (event.nativeEvent.identifier === items[0]!.identifier) {
            pending.current = true;
          } else {
            onMenuSelect?.(event);
          }
        },
        onMenuClose(event) {
          // Wait for UIKit's dismissal animation before presenting search.
          // Both surfaces form one open/close cycle for the caller.
          const showSearch = pending.current && available;
          pending.current = false;
          if (showSearch) {
            event.persist?.();
            deferredClose.current = event;
            setSearching(true);
          } else {
            onMenuClose(event);
          }
        },
      };

      return (
        <>
          <Menu {...props} {...overrides} ref={menu} />
          {searching && available && (
            <SearchPanel
              Dialog={Dialog}
              options={options}
              label={label}
              rows={searchRows(suggestions ?? [], props)}
              selection={props}
              theme={props.themeVariant ?? undefined}
              onDismiss={requestDismiss}
              onSelect={({ identifier, title, keepOpenOnSelect }) => {
                input.onMenuSelect?.({
                  nativeEvent: { identifier, title },
                } as Parameters<NonNullable<MenuProps['onMenuSelect']>>[0]);
                if (!keepOpenOnSelect) requestDismiss();
              }}
            />
          )}
        </>
      );
    }
  );
  MenuView.displayName = 'MenuView';
  return MenuView;
}
