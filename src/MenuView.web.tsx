/// <reference lib="dom" />
import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { View, useColorScheme } from 'react-native';
import type { MenuViewProps, NativeRef } from './index';
import { createItemState } from './menuItems';
import { MenuPanel } from './MenuPanel.web';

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
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const visible = useRef(false);
    const last = useRef(false);
    const id = React.useId();
    const scheme = useColorScheme();
    const dark =
      (themeVariant === 'system' || !themeVariant ? scheme : themeVariant) ===
      'dark';
    const hold = activationMode === 'longPress';
    const inactive = disabled || !menuItems?.length;

    function open(fromEnd = false) {
      if (inactive || visible.current || !trigger.current) return;
      visible.current = true;
      last.current = fromEnd;
      setAnchor(trigger.current);
      props.onMenuOpen?.({ nativeEvent: null } as Parameters<
        NonNullable<MenuViewProps['onMenuOpen']>
      >[0]);
    }
    function close(restore = true) {
      if (!visible.current) return;
      visible.current = false;
      setAnchor(null);
      if (restore) trigger.current?.focus({ preventScroll: true });
      props.onMenuClose?.({ nativeEvent: null } as Parameters<
        NonNullable<MenuViewProps['onMenuClose']>
      >[0]);
    }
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
      if (inactive) {
        close();
        return;
      }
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
        <View
          style={props.style}
          onLayout={props.onLayout}
          nativeID={props.nativeID}
        >
          <div
            ref={trigger}
            role="button"
            tabIndex={inactive ? -1 : 0}
            data-testid={props.testID}
            aria-label={props.accessibilityLabel}
            aria-description={
              props.menuAccessibilityHint ?? props.accessibilityHint
            }
            aria-haspopup="menu"
            aria-controls={anchor ? id : undefined}
            aria-expanded={!!anchor}
            aria-disabled={!!inactive}
            style={{
              cursor: inactive ? 'default' : 'pointer',
              userSelect: 'none',
            }}
            onClick={(event) => {
              if (!hold || event.detail === 0) {
                if (visible.current) close();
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
          </div>
        </View>
        {anchor &&
          menuItems &&
          createPortal(
            <div
              ref={popup}
              dir={window.getComputedStyle(anchor).direction}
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
                fromEnd={last.current}
                close={close}
                itemState={createItemState(
                  selectedIdentifiers,
                  keepOpenOnSelect,
                  selectedIdentifier
                )}
              />
            </div>,
            document.body
          )}
      </>
    );
  }
);
MenuView.displayName = 'MenuView';
