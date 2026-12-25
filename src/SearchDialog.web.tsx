/// <reference lib="dom" />
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { SearchDialogProps } from './withMenuSearch';

function onResultKeyDown(event: React.KeyboardEvent<HTMLDialogElement>) {
  const target = event.target;
  if (
    !(target instanceof HTMLElement) ||
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    !target.matches('[role="radio"], [role="checkbox"]') ||
    target.getAttribute('aria-disabled') === 'true'
  )
    return;

  // Pressable already handles Enter, but only handles Space for buttons.
  if (event.key === ' ') {
    event.preventDefault();
    if (!event.repeat) target.click();
    return;
  }

  const group = target.dataset.radioGroup;
  if (group === undefined) return;
  const rtl = getComputedStyle(target).direction === 'rtl';
  const step = {
    ArrowDown: 1,
    ArrowUp: -1,
    ArrowRight: rtl ? -1 : 1,
    ArrowLeft: rtl ? 1 : -1,
  }[event.key];
  if (!step) return;
  event.preventDefault();
  const siblings = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(
      '[data-radio-group]:not([aria-disabled="true"])'
    )
  ).filter((node) => node.dataset.radioGroup === group);
  const index = siblings.indexOf(target);
  siblings[(index + step + siblings.length) % siblings.length]?.focus();
}

export function SearchDialog({
  label,
  onDismiss,
  onShow,
  children,
}: SearchDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    onShow();
    return () => dialog.close();
  }, [onShow]);

  // A modal dialog keeps focus inside search even when the trigger itself is
  // inside another dialog. Closing it restores focus to that trigger.
  return createPortal(
    <dialog
      ref={ref}
      aria-label={label}
      onKeyDown={onResultKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      style={{
        width: '100%',
        height: '100dvh',
        maxWidth: 'none',
        maxHeight: 'none',
        padding: 0,
        margin: 0,
        border: 0,
        background: 'transparent',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {children}
    </dialog>,
    document.body
  );
}
