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
import { createItemState } from './menuItems';
import { MenuPanel } from './MenuPanel.web';

const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

// React Native Web forwards DOM events and its host ref on the styled View.
const Trigger = View as unknown as React.ComponentType<
  Omit<React.ComponentPropsWithRef<'div'>, 'style'> &
    Pick<MenuViewProps, 'nativeID' | 'onLayout' | 'testID'> & {
      style: [React.CSSProperties, MenuViewProps['style']];
    }
>;

export const MenuView = React.forwardRef<NativeRef, MenuViewProps>(
  (props, ref) => {
    const {
      children,
      menuItems,
      disabled,
      activationMode,
      themeVariant,
      selectedIdentifiers,
      selectedIdentifier,
      keepOpenOnSelect,
    } = props;
    const trigger = useRef<HTMLDivElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const [requested, setAnchor] = useState<HTMLElement | null>(null);
    const presented = useRef(false);
    const last = useRef(false);
    const id = React.useId();
    const scheme = useColorScheme();
    const dark =
      (themeVariant === 'system' || !themeVariant ? scheme : themeVariant) ===
      'dark';
    const hold = activationMode === 'longPress';
    const inactive = disabled || !menuItems?.length;

    const anchor = inactive ? null : requested;
    const hint = props.menuAccessibilityHint ?? props.accessibilityHint;
    const rtl = anchor && window.getComputedStyle(anchor).direction === 'rtl';

    function open(fromEnd = false) {
      // Retained imperative handles must check the current trigger.
      const node = trigger.current;
      if (!node || node.getAttribute('aria-disabled') === 'true') return;
      if (!presented.current) last.current = fromEnd;
      setAnchor(node);
    }
    function close(restore = true) {
      setAnchor(null);
      if (restore && presented.current)
        trigger.current?.focus({ preventScroll: true });
    }

    // Only notify for committed visibility changes. Batched open/close calls
    // can cancel each other without ever mounting a panel.
    useBrowserLayoutEffect(() => {
      if (inactive && requested) setAnchor(null);
      if (presented.current === !!anchor) return;
      presented.current = !!anchor;
      const notify = anchor ? props.onMenuOpen : props.onMenuClose;
      notify?.({ nativeEvent: null } as Parameters<
        NonNullable<typeof notify>
      >[0]);
    }, [anchor, inactive, requested, props.onMenuOpen, props.onMenuClose]);

    useImperativeHandle(ref, () => ({
      open: () => open(),
      close: () => close(),
    }));
    function cancelHold() {
      window.clearTimeout(timer.current);
    }
    useEffect(() => cancelHold, [inactive, hold]);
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
          aria-controls={anchor ? id : undefined}
          aria-expanded={!!anchor}
          aria-disabled={!!inactive}
          onClick={(event) => {
            if (!hold || event.detail === 0) {
              if (presented.current) close();
              else open();
            }
          }}
          onKeyDown={(event) => {
            if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
              event.preventDefault();
              open(event.key === 'ArrowUp');
            } else if (event.key === 'Escape') close();
          }}
          onContextMenu={(event) => {
            if (hold && !inactive) {
              event.preventDefault();
              cancelHold();
              open();
            }
          }}
          onPointerDown={(event) => {
            if (hold && !inactive && event.button === 0) {
              cancelHold();
              timer.current = window.setTimeout(() => open(), 500);
            }
          }}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onPointerUp={cancelHold}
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
                itemState={createItemState(
                  selectedIdentifiers,
                  keepOpenOnSelect,
                  selectedIdentifier
                )}
              />
            </div>,
            anchor.closest('dialog[open]') ?? document.body
          )}
      </>
    );
  }
);
MenuView.displayName = 'MenuView';
