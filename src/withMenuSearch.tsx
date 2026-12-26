import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { MenuViewProps, NativeRef } from './index';
import { searchAction, searchRows } from './menuSearch';
import { SearchPanel } from './SearchPanel';
import { useAsyncMenuItems } from './useAsyncMenuItems';

export interface MenuSearchOptions {
  /** Menu action title, search field label and placeholder. */
  label?: string;
  clearLabel?: string;
  cancelLabel?: string;
  emptyText?: string;
}

export interface SearchDialogProps {
  label: string;
  onShow: () => void;
  onDismiss: () => void;
  children: React.ReactNode;
}

type MenuProps = Omit<
  MenuViewProps,
  'searchable' | 'loadMenuItems' | 'asyncOptions'
>;
type CloseEvent = Parameters<NonNullable<MenuProps['onMenuClose']>>[0];

export function withMenuSearch(
  Menu: React.ComponentType<MenuProps & React.RefAttributes<NativeRef>>,
  Dialog: React.ComponentType<SearchDialogProps>
) {
  const MenuView = React.forwardRef<NativeRef, MenuViewProps>(
    (menuViewProps, ref) => {
      const { searchable, ...props } = useAsyncMenuItems(menuViewProps);
      const { menuItems, onMenuClose, onMenuSelect } = props;
      const options =
        searchable && typeof searchable === 'object' ? searchable : {};
      const label = options.label || 'Search';
      const enabled = !!searchable && !!menuItems?.length;
      const available = enabled && !props.disabled;
      const items = useMemo(() => {
        if (!enabled) return;
        return [searchAction(menuItems, label), ...menuItems];
      }, [enabled, menuItems, label]);

      const menu = useRef<NativeRef>(null);
      const pending = useRef(false);
      const deferredClose = useRef<CloseEvent | null>(null);
      const closeHandler = useRef(onMenuClose);
      const [searching, setSearching] = useState(false);

      const dismiss = useCallback(() => setSearching(false), []);
      const notifyClose = useCallback(() => {
        const event = deferredClose.current;
        if (!event) return;
        deferredClose.current = null;
        closeHandler.current?.(event);
      }, []);

      // A caller may retain this handle across selection or searchable changes.
      useImperativeHandle(
        ref,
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
            onMenuClose?.(event);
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
              rows={searchRows(menuItems, props)}
              theme={props.themeVariant ?? undefined}
              onDismiss={dismiss}
              onSelect={({ identifier, title, keepOpenOnSelect }) => {
                onMenuSelect?.({
                  nativeEvent: { identifier, title },
                } as Parameters<NonNullable<MenuProps['onMenuSelect']>>[0]);
                if (!keepOpenOnSelect) dismiss();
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
