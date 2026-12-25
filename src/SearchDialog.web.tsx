/// <reference lib="dom" />
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { SearchDialogProps } from './withMenuSearch';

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
