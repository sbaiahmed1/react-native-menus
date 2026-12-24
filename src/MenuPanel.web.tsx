/// <reference lib="dom" />
import React, { useLayoutEffect, useRef, useState } from 'react';
import type { MenuItem, MenuViewProps } from './index';
import type { createItemState } from './menuItems';

interface PanelProps {
  id: string;
  anchor: HTMLElement;
  items: readonly MenuItem[];
  options: MenuViewProps;
  itemState: ReturnType<typeof createItemState>;
  label: string;
  title?: string;
  dark: boolean;
  fromEnd?: boolean;
  close: () => void;
  back?: () => void;
}

function position(
  panel: HTMLElement,
  anchor: HTMLElement,
  nested: boolean,
  options: MenuViewProps
) {
  const rect = anchor.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = panel;
  const rtl = window.getComputedStyle(anchor).direction === 'rtl';
  const { menuAlignment, menuOffsetX = 0, menuOffsetY = 0 } = options;
  const right = document.documentElement.clientWidth - 8;
  const bottom = window.innerHeight - 8;
  let x, y;
  if (nested) {
    const left = rect.left - width;
    const fitsRight = rect.right + width <= right;
    x = (rtl ? left >= 8 || !fitsRight : !fitsRight && left >= 8)
      ? left
      : rect.right;
    y = rect.top - 6;
  } else {
    x =
      menuAlignment === 'center'
        ? rect.left + (rect.width - width) / 2
        : (menuAlignment === 'end') !== rtl
          ? rect.right - width
          : rect.left;
    x += menuOffsetX;
    y = rect.bottom + 4 + menuOffsetY;
    if (y + height > bottom && rect.top > bottom - rect.bottom)
      y = rect.top - height - 4 + menuOffsetY;
  }
  panel.style.left = Math.max(8, Math.min(x, right - width)) + 'px';
  panel.style.top = Math.max(8, Math.min(y, bottom - height)) + 'px';
}

export function MenuPanel(props: PanelProps) {
  const {
    id,
    anchor,
    items,
    options,
    itemState,
    label,
    title,
    dark,
    fromEnd,
    close,
    back,
  } = props;
  const panel = useRef<HTMLDivElement>(null);
  const [child, setChild] = useState<{ id: string; node: HTMLElement } | null>(
    null
  );
  const [active, setActive] = useState<string>();
  const branch = items.find(
    (item) => item.identifier === child?.id && !item.disabled
  );
  const nested = !!back;

  useLayoutEffect(() => {
    const node = panel.current!;
    const update = () => position(node, anchor, nested, options);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    observer.observe(anchor);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [anchor, nested, options]);

  useLayoutEffect(() => {
    const node = panel.current!;
    const rows = node.querySelectorAll<HTMLButtonElement>(
      'button:enabled:not([data-back])'
    );
    (rows[fromEnd ? rows.length - 1 : 0] ?? node).focus({
      preventScroll: true,
    });
    if (fromEnd) node.scrollTop = node.scrollHeight;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 110 });
    }
  }, [anchor, fromEnd]);

  function enter(item: MenuItem, node: HTMLElement) {
    if (item.disabled) return;
    if (item.children?.length) {
      if (child?.node === node) {
        document
          .getElementById(id + '-sub')
          ?.querySelector<HTMLButtonElement>('button:enabled:not([data-back])')
          ?.focus();
        return;
      }
      setChild({ id: item.identifier, node });
      return;
    }
    const { identifier, title: name } = item;
    options.onMenuSelect?.({
      nativeEvent: { identifier, title: name },
    } as Parameters<NonNullable<MenuViewProps['onMenuSelect']>>[0]);
    if (!itemState(item).keepOpenOnSelect) close();
  }

  return (
    <>
      <div
        role="menu"
        id={id}
        aria-label={label}
        ref={panel}
        tabIndex={-1}
        style={{
          position: 'fixed',
          zIndex: 2147483647,
          boxSizing: 'border-box',
          overflowY: 'auto',
          maxHeight: 'calc(100vh - 16px)',
          maxWidth: 'calc(100vw - 16px)',
          width: 'max-content',
          minWidth: 'min(208px, 90vw)',
          background: dark ? '#232428' : 'white',
          color: dark ? '#f7f7fa' : '#202124',
          borderRadius: 13,
          boxShadow: '0 6px 28px #0003, 0 0 0 1px #8884',
          padding: 6,
          font: '14px/1.4 system-ui, sans-serif',
        }}
        onKeyDown={(event) => {
          const node = event.currentTarget;
          const rows = Array.from(
            node.querySelectorAll<HTMLButtonElement>('button:enabled')
          );
          const index = rows.indexOf(
            document.activeElement as HTMLButtonElement
          );
          const rtl = window.getComputedStyle(node).direction === 'rtl';
          switch (event.key) {
            case 'ArrowDown':
              rows[(index + 1) % rows.length]?.focus();
              break;
            case 'ArrowUp':
              rows[(index + rows.length - 1) % rows.length]?.focus();
              break;
            case 'Home':
              rows[0]?.focus();
              break;
            case 'End':
              rows[rows.length - 1]?.focus();
              break;
            case rtl ? 'ArrowLeft' : 'ArrowRight':
              if (rows[index]?.hasAttribute('aria-haspopup'))
                rows[index].click();
              break;
            case rtl ? 'ArrowRight' : 'ArrowLeft':
              back?.();
              break;
            case 'Escape':
              (back ?? close)();
              break;
            default:
              return;
          }
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {title && (
          <div style={{ padding: '6px 12px', opacity: 0.72, fontWeight: 600 }}>
            {title}
          </div>
        )}
        {back && (
          <button
            type="button"
            role="menuitem"
            data-back=""
            tabIndex={-1}
            onFocus={() => {
              setActive(undefined);
              setChild(null);
            }}
            onClick={back}
            aria-label={'Back from ' + label}
            style={{
              background: 'transparent',
              color: 'inherit',
              cursor: 'pointer',
              border: 0,
              font: 'inherit',
              padding: '8px 10px',
            }}
          >
            <span aria-hidden>‹ </span>
            {label}
          </button>
        )}
        {items.map((item, index) => {
          const { identifier, children, disabled } = item;
          const submenu = !!children?.length;
          const { checked, mixed } = itemState(item);
          const expanded = submenu && branch === item;
          const checkable =
            !submenu &&
            (item.state !== undefined ||
              options.selectedIdentifiers !== undefined ||
              options.selectedIdentifier !== undefined);
          const highlighted = expanded || active === identifier;
          return (
            <React.Fragment key={identifier}>
              {!!index && item.separatorBefore && (
                <div
                  role="separator"
                  style={{ height: 1, background: '#8885', margin: 4 }}
                />
              )}
              <button
                type="button"
                tabIndex={-1}
                disabled={disabled}
                role={checkable ? 'menuitemcheckbox' : 'menuitem'}
                aria-checked={
                  checkable ? (mixed ? 'mixed' : checked) : undefined
                }
                aria-label={item.accessibilityLabel}
                aria-description={item.accessibilityHint}
                aria-haspopup={submenu ? 'menu' : undefined}
                aria-expanded={submenu ? expanded : undefined}
                aria-controls={expanded ? id + '-sub' : undefined}
                data-testid={item.testID ?? identifier}
                onFocus={() => {
                  setActive(identifier);
                  if (child?.id !== identifier) setChild(null);
                }}
                onPointerMove={(event) => {
                  if (event.pointerType !== 'mouse' || disabled || expanded)
                    return;
                  event.currentTarget.focus({ preventScroll: true });
                  if (submenu) enter(item, event.currentTarget);
                }}
                onClick={(event) => enter(item, event.currentTarget)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '9px 10px',
                  border: 0,
                  borderRadius: 8,
                  font: 'inherit',
                  textAlign: 'start',
                  cursor: disabled ? 'default' : 'pointer',
                  opacity: disabled ? 0.46 : 1,
                  color: item.destructive
                    ? dark
                      ? '#ff8b86'
                      : '#b42318'
                    : 'inherit',
                  background: highlighted
                    ? dark
                      ? '#41444b'
                      : '#eaf1ff'
                    : 'transparent',
                }}
              >
                <span aria-hidden style={{ width: 14 }}>
                  {mixed ? '−' : checked ? '✓' : ''}
                </span>
                <span style={{ flex: 1, overflowWrap: 'anywhere' }}>
                  {item.title}
                  {item.subtitle && (
                    <span
                      style={{ display: 'block', fontSize: 12, opacity: 0.75 }}
                    >
                      {item.subtitle}
                    </span>
                  )}
                </span>
                {submenu && <span aria-hidden>›</span>}
              </button>
            </React.Fragment>
          );
        })}
      </div>
      {child && branch?.children?.length ? (
        <MenuPanel
          {...props}
          id={id + '-sub'}
          title={undefined}
          label={branch.title}
          anchor={child.node}
          items={branch.children}
          fromEnd={false}
          back={() => {
            setChild(null);
            child.node.focus();
          }}
        />
      ) : null}
    </>
  );
}
