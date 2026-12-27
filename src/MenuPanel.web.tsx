/// <reference lib="dom" />
import React, { useLayoutEffect, useRef, useState } from 'react';
import type { MenuItem, MenuViewProps } from './index';
import type { createAccessibleLevelResolver } from './menuItems';
import { createTypeahead } from './typeahead.web';
import { MenuIcon } from './MenuIcon';

interface PanelProps {
  id: string;
  anchor: HTMLElement;
  items: readonly MenuItem[];
  options: MenuViewProps;
  resolveLevel: ReturnType<typeof createAccessibleLevelResolver>;
  label: string;
  title?: string;
  dark: boolean;
  rtl: boolean;
  fromEnd?: boolean;
  close: () => void;
  back?: () => void;
}

const inset = 6;
const submenuGap = 8;

function Indicator({
  role,
  checked,
  mixed,
  dark,
}: {
  role: MenuItem['role'];
  checked: boolean;
  mixed: boolean;
  dark: boolean;
}) {
  const accent = dark ? '#9ebaff' : '#3458da';
  const marked = checked || mixed;
  return (
    <span
      aria-hidden
      style={{
        display: 'grid',
        placeItems: 'center',
        width: 18,
        height: 18,
        flexShrink: 0,
      }}
    >
      {role === 'radio' ? (
        <svg width="18" height="18" viewBox="0 0 18 18">
          <circle
            cx="9"
            cy="9"
            r="7.5"
            stroke={checked ? accent : 'currentColor'}
            strokeOpacity={checked ? 1 : 0.6}
            strokeWidth="1.5"
            fill="none"
          />
          {checked && <circle cx="9" cy="9" r="4.5" fill={accent} />}
        </svg>
      ) : (
        (role === 'checkbox' || marked) && (
          <svg width="18" height="18" viewBox="0 0 18 18">
            <rect
              x="1"
              y="1"
              width="16"
              height="16"
              rx="5"
              fill={marked ? accent : 'none'}
              fillOpacity={mixed ? 0.16 : 1}
              stroke={marked ? 'none' : 'currentColor'}
              strokeOpacity="0.6"
              strokeWidth="1.5"
            />
            {marked && (
              <path
                d={mixed ? 'M5.5 9h7' : 'M5 9.2l2.6 2.6 5.4-5.6'}
                fill="none"
                stroke={mixed ? accent : dark ? '#182442' : 'white'}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
        )
      )}
    </span>
  );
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
    // Measure the whole parent, including its padding and any scrollbar.
    const parent = anchor.closest('[role="menu"]')?.getBoundingClientRect();
    if (!parent) return;
    const left = parent.left - submenuGap - width;
    const start = parent.right + submenuGap;
    const fitsRight = start + width <= right;
    const fitsLeft = left >= 8;
    const useLeft = rtl ? fitsLeft || !fitsRight : !fitsRight && fitsLeft;
    x = useLeft ? left : start;
    // Keep the first action level with the parent row, below the back heading.
    const heading = panel.querySelector<HTMLElement>('[data-back]');
    y = rect.top - inset - (heading?.offsetHeight ?? 0);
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

interface PanelRow {
  item: MenuItem;
  role: NonNullable<MenuItem['role']>;
  indicatorRole: MenuItem['role'];
  checked: boolean;
  mixed: boolean;
  section?: PanelRow[];
}

// Inline groups share one keyboard and focus boundary, but each sibling list
// still resolves its own radio choices, just like a native menu.
function panelContent(
  items: readonly MenuItem[],
  resolveLevel: PanelProps['resolveLevel'],
  options: MenuViewProps
) {
  const submenus = new Map<string, MenuItem>();
  const controlled =
    options.selectedIdentifier !== undefined ||
    options.selectedIdentifiers !== undefined;
  let reserveIndicator = false;
  let hasEnabledRows = false;

  function rows(level: readonly MenuItem[]): PanelRow[] {
    const resolved = resolveLevel(level);
    return level.map((item, index) => {
      const { checked, mixed, role, indicatorRole } = resolved[index]!;
      let section: PanelRow[] | undefined;
      if (item.children?.length) {
        if (!item.disabled) {
          if (item.displayInline) section = rows(item.children);
          else submenus.set(item.identifier, item);
        }
        // Keep the original label alignment on submenu-only levels.
        if (!section && (controlled || item.state !== undefined))
          reserveIndicator = true;
      } else if (role !== 'action') reserveIndicator = true;
      if (!item.disabled && !section) hasEnabledRows = true;
      return { item, role, indicatorRole, checked, mixed, section };
    });
  }
  const content = rows(items);
  return { content, submenus, reserveIndicator, hasEnabledRows };
}

export function MenuPanel(props: PanelProps) {
  const {
    id,
    anchor,
    items,
    options,
    resolveLevel,
    label,
    title,
    dark,
    rtl,
    fromEnd,
    close,
    back,
  } = props;
  const panel = useRef<HTMLDivElement>(null);
  const [typeahead] = useState(createTypeahead);
  const [child, setChild] = useState<{ id: string; node: HTMLElement } | null>(
    null
  );
  const [active, setActive] = useState<string>();
  const { content, submenus, reserveIndicator, hasEnabledRows } = React.useMemo(
    () => panelContent(items, resolveLevel, options),
    [items, resolveLevel, options]
  );
  const branch = child && submenus.get(child.id);
  const nested = !!back;
  const preview =
    !nested && options.activationMode === 'longPress' && options.preview;
  const hoverTimer = useRef<number | undefined>(undefined);
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  function cancelHover() {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = undefined;
  }
  useLayoutEffect(() => cancelHover, [items, anchor]);

  useLayoutEffect(() => {
    const node = panel.current!;
    // Keep the panel inside the modal's focus boundary while escaping any
    // transform or clipping that would change its fixed positioning.
    if (
      node.closest('dialog[open]') &&
      typeof node.showPopover === 'function' &&
      !node.matches(':popover-open')
    ) {
      node.popover = 'manual';
      node.showPopover();
    }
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
    if (!reduceMotion) {
      node.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 110 });
    }
  }, [anchor, fromEnd, reduceMotion]);

  // A loading message leaves focus on the panel. Transfer it only when
  // actions first become available, never on a refresh of enabled rows.
  useLayoutEffect(() => {
    const node = panel.current!;
    if (!hasEnabledRows || document.activeElement !== node) return;
    const rows = node.querySelectorAll<HTMLButtonElement>(
      'button:enabled:not([data-back])'
    );
    rows[fromEnd ? rows.length - 1 : 0]?.focus();
  }, [hasEnabledRows, fromEnd]);

  useLayoutEffect(() => {
    const node = panel.current!;
    // React keys preserve the anchor across selection-only changes. Discard
    // the stored element as soon as the branch ceases to be usable.
    if (child && (!branch || !node.contains(child.node))) {
      setChild(null);
    }
    // A removed or disabled button can drop focus onto the document. Nested
    // layout effects run first, so the deepest remaining panel gets priority.
    if (
      document.activeElement === document.body ||
      (node.contains(document.activeElement) &&
        document.activeElement?.matches(':disabled'))
    ) {
      setActive(undefined);
      (
        node.querySelector<HTMLButtonElement>(
          'button:enabled:not([data-back])'
        ) ?? node
      ).focus();
    }
  }, [items, child, branch]);

  function enter(item: MenuItem, node: HTMLElement) {
    if (item.disabled) return;
    typeahead.reset();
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
    if (!(item.keepOpenOnSelect ?? options.keepOpenOnSelect)) close();
  }

  return (
    <>
      <div
        role="menu"
        id={id}
        aria-label={label}
        aria-describedby={preview ? `${id}-preview` : undefined}
        ref={panel}
        tabIndex={-1}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            typeahead.reset();
        }}
        style={{
          position: 'fixed',
          inset: 'auto',
          margin: 0,
          border: 0,
          zIndex: 2147483647,
          boxSizing: 'border-box',
          overflowY: 'auto',
          maxHeight: 'calc(100vh - 16px)',
          maxWidth: 'calc(100vw - 16px)',
          width: 'max-content',
          minWidth: 'min(216px, 90vw)',
          background: dark ? '#232428' : 'white',
          color: dark ? '#f7f7fa' : '#202124',
          borderRadius: 13,
          boxShadow:
            '0 10px 28px #101c381c, 0 2px 6px #101c3812, 0 0 0 1px #80889b38',
          padding: inset,
          font: '14px/1.4 system-ui, sans-serif',
        }}
        onKeyDown={(event) => {
          cancelHover();
          const node = event.currentTarget;
          const rows = Array.from(
            node.querySelectorAll<HTMLButtonElement>('button:enabled')
          );
          const index = rows.indexOf(
            document.activeElement as HTMLButtonElement
          );

          if (typeahead.handle(event.nativeEvent, rows, index)) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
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
        {preview && (
          <div
            id={`${id}-preview`}
            aria-hidden
            style={{
              padding: '10px 12px 14px',
              maxWidth: 'min(280px, 72vw)',
              borderBottom: '1px solid #8885',
              marginBottom: 5,
              overflowWrap: 'anywhere',
              lineHeight: 1.45,
            }}
          >
            <strong>{preview.title}</strong>
            <div
              style={{
                marginTop: 4,
                whiteSpace: 'pre-line',
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: 4,
                overflow: 'hidden',
              }}
            >
              {preview.body}
            </div>
          </div>
        )}
        {title && (
          <div
            aria-hidden
            style={{ padding: '6px 12px', opacity: 0.72, fontWeight: 600 }}
          >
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
              padding: '8px 12px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              width: '100%',
              fontSize: 12,
              fontWeight: 600,
              opacity: 0.76,
              borderBottom: '1px solid #8883',
            }}
          >
            <svg
              style={{ transform: rtl ? 'scaleX(-1)' : undefined }}
              aria-hidden
              width="14"
              height="14"
              viewBox="0 0 16 16"
            >
              <path
                d="M10 3.5L5.5 8l4.5 4.5"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {label}
          </button>
        )}
        {content.map(function renderRow(entry, index): React.ReactNode {
          const { item, role, checked, mixed, section } = entry;
          const { identifier, children, disabled } = item;
          const separator = !!index && item.separatorBefore && (
            <div
              role="separator"
              style={{ height: 1, background: '#8883', margin: '5px 8px' }}
            />
          );
          if (section) {
            return (
              <React.Fragment key={identifier}>
                {separator}
                <div
                  role="group"
                  aria-label={item.accessibilityLabel || item.title}
                  aria-description={item.accessibilityHint}
                  data-testid={item.testID ?? identifier}
                >
                  {item.title && (
                    <div
                      aria-hidden
                      style={{
                        padding: '8px 12px 4px',
                        fontSize: 12,
                        fontWeight: 600,
                        opacity: 0.75,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {item.title}
                    </div>
                  )}
                  {section.map(renderRow)}
                </div>
              </React.Fragment>
            );
          }
          const submenu = !!children?.length;
          const expanded = submenu && branch === item;
          const checkable = role !== 'action';
          const highlighted = expanded || active === identifier;
          return (
            <React.Fragment key={identifier}>
              {separator}
              <button
                type="button"
                tabIndex={-1}
                disabled={disabled}
                role={
                  !checkable
                    ? 'menuitem'
                    : role === 'radio'
                      ? 'menuitemradio'
                      : 'menuitemcheckbox'
                }
                aria-checked={
                  checkable ? (mixed ? 'mixed' : checked) : undefined
                }
                aria-label={item.accessibilityLabel}
                aria-description={item.accessibilityHint}
                aria-haspopup={submenu ? 'menu' : undefined}
                aria-expanded={submenu ? expanded : undefined}
                aria-controls={expanded ? id + '-sub' : undefined}
                data-menu-title={item.title}
                data-testid={item.testID ?? identifier}
                onFocus={() => {
                  setActive(identifier);
                  if (child?.id !== identifier) setChild(null);
                }}
                onPointerMove={(event) => {
                  // Scrolling to a keyboard match also fires pointerenter under
                  // a stationary mouse. Only real movement should take focus.
                  if (
                    event.pointerType !== 'mouse' ||
                    disabled ||
                    expanded ||
                    hoverTimer.current !== undefined
                  )
                    return;
                  const row = event.currentTarget;
                  if (document.activeElement !== row) typeahead.reset();
                  // Allow diagonal travel into the open panel across adjacent rows.
                  if (!child) row.focus({ preventScroll: true });
                  if (submenu || child) {
                    hoverTimer.current = window.setTimeout(
                      () => {
                        row.focus({ preventScroll: true });
                        if (submenu) enter(item, row);
                      },
                      child ? 180 : 120
                    );
                  }
                }}
                onPointerLeave={cancelHover}
                onClick={(event) => {
                  cancelHover();
                  enter(item, event.currentTarget);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '10px 12px',
                  transition: reduceMotion
                    ? 'none'
                    : 'background-color 120ms ease-out',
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
                      ? '#37435d'
                      : '#eaf0ff'
                    : 'transparent',
                }}
              >
                {reserveIndicator && (
                  <Indicator
                    role={entry.indicatorRole}
                    checked={checked}
                    mixed={mixed}
                    dark={dark}
                  />
                )}
                {!!item.icon && <MenuIcon item={item} />}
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
                {submenu && (
                  <svg
                    aria-hidden
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    style={{
                      transform: rtl ? 'scaleX(-1)' : undefined,
                      opacity: expanded ? 1 : 0.65,
                      color: expanded
                        ? dark
                          ? '#9ebaff'
                          : '#3458da'
                        : 'inherit',
                    }}
                  >
                    <path
                      d="M6 3.5l4.5 4.5L6 12.5"
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            </React.Fragment>
          );
        })}
      </div>
      {child && branch?.children?.length ? (
        <MenuPanel
          {...props}
          key={child.id}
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
