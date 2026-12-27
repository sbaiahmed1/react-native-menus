/// <reference lib="dom" />
import React, {
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { View, useColorScheme } from 'react-native';
import type { MenuViewProps, NativeRef } from './index';
import { createAccessibleLevelResolver } from './menuItems';
import { MenuPanel } from './MenuPanel.web';
import { withMenuSearch, type MenuProps } from './withMenuSearch';
import { SearchDialog } from './SearchDialog.web';

const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

function notify(handler: MenuViewProps['onMenuOpen']) {
  handler?.({ nativeEvent: null } as Parameters<
    NonNullable<typeof handler>
  >[0]);
}

// React Native Web forwards DOM events and its host ref on the styled View.
const Trigger = View as unknown as React.ComponentType<
  Omit<React.ComponentPropsWithRef<'div'>, 'style'> &
    Pick<MenuViewProps, 'nativeID' | 'onLayout' | 'testID'> & {
      style: [React.CSSProperties, MenuViewProps['style']];
    }
>;

const PlatformMenuView = React.forwardRef<NativeRef, MenuProps>(
  (props, ref) => {
    const { children, menuItems, disabled, activationMode, themeVariant } =
      props;
    const trigger = useRef<HTMLDivElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    const pointer = useRef<{
      id: number;
      x: number;
      y: number;
      finish: () => void;
    } | null>(null);
    const suppressClick = useRef(false);
    const [requested, setAnchor] = useState<HTMLElement | null>(null);
    const presented = useRef(false);
    const closeHandler = useRef(props.onMenuClose);
    const last = useRef(false);
    const restoreFocus = useRef(true);
    const id = React.useId();
    const scheme = useColorScheme();
    const dark =
      (themeVariant === 'system' || !themeVariant ? scheme : themeVariant) ===
      'dark';
    const hold = activationMode === 'longPress';
    const primary = hold ? props.onPrimaryPress : undefined;
    const inactive = disabled || !menuItems?.length;

    const anchor = inactive ? null : requested;
    const hint =
      props.menuAccessibilityHint ??
      props.accessibilityHint ??
      (primary
        ? 'Hold, right-click or press Shift+F10 for menu actions'
        : undefined);
    const rtl = anchor && window.getComputedStyle(anchor).direction === 'rtl';

    function open(fromEnd = false, command = false) {
      // Retained imperative handles must check the current trigger.
      const node = trigger.current;
      if (!node || node.getAttribute('aria-disabled') === 'true') return;
      cancelHold();
      if (!presented.current && !command) last.current = fromEnd;
      if (!command && props.requestVisibilityChange?.(true) === false) return;
      setAnchor(node);
    }
    function close(restore = true, command = false) {
      cancelHold();
      if (!command && presented.current) {
        restoreFocus.current = restore;
        if (props.requestVisibilityChange?.(false) === false) return;
      }
      setAnchor(null);
      if (restore && presented.current)
        trigger.current?.focus({ preventScroll: true });
      restoreFocus.current = true;
    }

    // Only notify for committed visibility changes. Batched open/close calls
    // can cancel each other without ever mounting a panel.
    useBrowserLayoutEffect(() => {
      closeHandler.current = props.onMenuClose;
      if (inactive && requested) setAnchor(null);
      if (presented.current === !!anchor) return;
      presented.current = !!anchor;
      if (!anchor) last.current = false;
      notify(anchor ? props.onMenuOpen : props.onMenuClose);
    }, [anchor, inactive, requested, props.onMenuOpen, props.onMenuClose]);

    // Deleting the trigger in onMenuSelect skips the next visibility update.
    useEffect(
      () => () => {
        if (!presented.current) return;
        presented.current = false;
        notify(closeHandler.current);
      },
      []
    );

    useImperativeHandle(ref, () => ({
      open: () => open(false, true),
      close: () => close(restoreFocus.current, true),
    }));
    function cancelHold() {
      if (!pointer.current) return;
      // Browsers can still generate a click after a drag or a long press.
      // A fresh pointerdown starts an independent gesture, even after dismissal.
      suppressClick.current = true;
      pointer.current.finish();
    }
    useBrowserLayoutEffect(() => cancelHold, [inactive, hold]);
    useEffect(() => {
      if (!anchor) return;
      function outside(event: Event) {
        const target = event.target as Node;
        if (!anchor?.contains(target) && !popup.current?.contains(target))
          close(false);
      }
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('focusin', outside, true);
      return () => {
        document.removeEventListener('pointerdown', outside, true);
        document.removeEventListener('focusin', outside, true);
      };
    });

    return (
      <>
        <Trigger
          style={[
            { cursor: inactive ? 'default' : 'pointer', userSelect: 'none' },
            props.style,
          ]}
          onLayout={props.onLayout}
          nativeID={props.nativeID}
          ref={trigger}
          role="button"
          tabIndex={inactive ? -1 : 0}
          testID={props.testID}
          aria-label={props.accessibilityLabel}
          aria-describedby={hint ? id + '-hint' : undefined}
          aria-haspopup="menu"
          aria-keyshortcuts={hold ? 'Shift+F10' : undefined}
          aria-controls={anchor ? id : undefined}
          aria-expanded={!!anchor}
          aria-disabled={!!inactive}
          onBlur={cancelHold}
          onClick={(event) => {
            if (inactive) return;
            if (
              event.detail !== 0 &&
              (suppressClick.current || (hold && !primary))
            ) {
              return;
            }
            if (presented.current) close();
            else if (primary) primary();
            else open();
          }}
          onKeyDown={(event) => {
            const activate = event.key === 'Enter' || event.key === ' ';
            if (activate && primary) {
              event.preventDefault();
              cancelHold();
              if (!inactive && !event.repeat && !presented.current) primary();
            } else if (
              activate ||
              event.key === 'ArrowDown' ||
              event.key === 'ArrowUp' ||
              (hold &&
                (event.key === 'ContextMenu' ||
                  (event.shiftKey && event.key === 'F10')))
            ) {
              event.preventDefault();
              open(event.key === 'ArrowUp');
            } else if (event.key === 'Escape') close();
          }}
          onContextMenu={(event) => {
            if (hold && !inactive) {
              event.preventDefault();
              open();
            }
          }}
          onPointerDown={(event) => {
            cancelHold();
            if (!event.isPrimary || event.button !== 0) return;
            suppressClick.current = false;
            if (!hold || inactive) return;
            // The pointer path crosses shadow boundaries, but scroll events
            // stay inside their own root. Listen once per root on that path.
            const path = event.nativeEvent.composedPath();
            const ancestors = path.slice(path.indexOf(event.currentTarget));
            const roots = ancestors.filter(
              (node) => node instanceof Document || node instanceof ShadowRoot
            );
            function cancelOnScroll({ target }: Event) {
              if (target && ancestors.includes(target)) cancelHold();
            }
            const timer = window.setTimeout(() => open(), 500);
            pointer.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              finish() {
                window.clearTimeout(timer);
                pointer.current = null;
                window.removeEventListener('blur', cancelHold);
                for (const root of roots) {
                  root.removeEventListener('scroll', cancelOnScroll, true);
                }
              },
            };
            window.addEventListener('blur', cancelHold);
            for (const root of roots) {
              root.addEventListener('scroll', cancelOnScroll, true);
            }
          }}
          onPointerMove={(event) => {
            const start = pointer.current;
            if (
              start &&
              start.id === event.pointerId &&
              Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10
            ) {
              cancelHold();
            }
          }}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onPointerUp={(event) => {
            if (pointer.current?.id === event.pointerId)
              pointer.current.finish();
          }}
        >
          {children}
        </Trigger>
        {hint && (
          <span hidden id={id + '-hint'}>
            {hint}
          </span>
        )}
        {anchor &&
          menuItems &&
          createPortal(
            <div
              ref={popup}
              dir={rtl ? 'rtl' : 'ltr'}
              onKeyDown={(event) => {
                // Start native Tab traversal from the trigger, outside the portal.
                if (event.key === 'Tab') close();
              }}
            >
              <MenuPanel
                id={id}
                anchor={anchor}
                items={menuItems}
                title={props.title}
                label={
                  props.title ||
                  props.accessibilityLabel ||
                  anchor.textContent ||
                  'Menu'
                }
                options={props}
                dark={dark}
                rtl={!!rtl}
                fromEnd={last.current}
                close={close}
                resolveLevel={createAccessibleLevelResolver(props)}
              />
            </div>,
            anchor.closest('dialog[open]') ?? document.body
          )}
      </>
    );
  }
);
export const MenuView = withMenuSearch(PlatformMenuView, SearchDialog);
