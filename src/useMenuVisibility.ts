import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ForwardedRef,
} from 'react';
import type { MenuViewProps, NativeRef } from './index';
import { getMenuCapabilities } from './capabilities';

const COMMAND_TIMEOUT_MS = 1000;

// Track the whole session, including the hand-off from the menu to Search.
// Native controls report touch opens and system dismissals after presentation.
export function useMenuVisibility(
  ref: ForwardedRef<NativeRef>,
  commands: NativeRef,
  { isOpen, onOpenChange, onMenuOpen, onMenuClose }: MenuViewProps,
  available: boolean,
  anchorReady: boolean
) {
  const [presented, setPresented] = useState(false);
  const controlled = isOpen !== undefined;
  const desired = !!isOpen && available;
  const moving = useRef<boolean | undefined>(undefined);

  useEffect(() => {
    if (!controlled) {
      moving.current = undefined;
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    function reconcile() {
      moving.current = undefined;
      if (presented === desired) return;
      if (
        desired &&
        (!anchorReady || !getMenuCapabilities().supportsProgrammaticOpen)
      )
        return;
      moving.current = desired;
      timer = setTimeout(() => {
        moving.current = undefined;
      }, COMMAND_TIMEOUT_MS);
      if (desired) commands.open();
      else commands.close();
    }

    // Let UIKit finish presenting before reversing a command. A host that
    // couldn't present may never acknowledge it, so bound the wait and
    // reconcile any newer request once without polling an unavailable host.
    if (moving.current === undefined) reconcile();
    else timer = setTimeout(reconcile, COMMAND_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [controlled, desired, presented, commands, anchorReady]);

  // Consumers can retain this handle while parent state and callbacks change.
  const handle = useRef<NativeRef>(commands);
  useImperativeHandle(
    handle,
    () =>
      controlled
        ? {
            open() {
              if (available) onOpenChange?.(true);
            },
            close() {
              // The parent may still be batching the preceding open request.
              if (available || isOpen) onOpenChange?.(false);
            },
          }
        : commands,
    [available, commands, controlled, isOpen, onOpenChange]
  );
  useImperativeHandle(
    ref,
    () => ({
      open: () => handle.current?.open(),
      close: () => handle.current?.close(),
    }),
    []
  );

  function changed(open: boolean) {
    // Don't echo a command or let a late native acknowledgement undo
    // a newer prop change.
    const expected = moving.current;
    if (open === expected) moving.current = undefined;
    setPresented(open);
    if (expected === undefined && open !== isOpen) onOpenChange?.(open);
  }

  return {
    onMenuOpen(event: Parameters<NonNullable<typeof onMenuOpen>>[0]) {
      changed(true);
      onMenuOpen?.(event);
    },
    onMenuClose(event: Parameters<NonNullable<typeof onMenuClose>>[0]) {
      changed(false);
      onMenuClose?.(event);
    },
  };
}
