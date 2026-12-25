/// <reference lib="dom" />

// Each open menu level owns a prefix. Timestamps avoid timers after dismissal.
export function createTypeahead() {
  let prefix = '';
  let lastKeyTime = 0;

  function reset() {
    prefix = '';
  }

  function handle(
    event: KeyboardEvent,
    rows: HTMLButtonElement[],
    index: number
  ) {
    // AltGr can send Control and AltGraph keydowns before the printable key.
    if (['Shift', 'Control', 'Alt', 'AltGraph'].includes(event.key))
      return false;
    const active = prefix !== '' && event.timeStamp - lastKeyTime < 700;
    const searchSpace = active && event.key === ' ';
    if (
      event.defaultPrevented ||
      event.isComposing ||
      ((event.ctrlKey || event.altKey) &&
        !event.getModifierState('AltGraph')) ||
      event.metaKey ||
      (!searchSpace && !/^\S$/u.test(event.key))
    ) {
      reset();
      return false;
    }

    const key = event.key.toLowerCase();
    const extend = active && prefix !== key;
    prefix = extend ? prefix + key : key;
    lastKeyTime = event.timeStamp;

    // Narrow the current match first. A fresh or repeated letter cycles instead.
    const start = index < 0 ? 0 : extend ? index : index + 1;
    for (let offset = 0; offset < rows.length; offset++) {
      const row = rows[(start + offset) % rows.length]!;
      if (row.dataset.menuTitle?.trimStart().toLowerCase().startsWith(prefix)) {
        // Focusing the active row again won't reveal it after a manual scroll.
        if (row === rows[index]) {
          row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        } else {
          row.focus();
        }
        return true;
      }
    }
    reset();
    // Let Space activate the focused row if no title continues with a space.
    return !searchSpace;
  }

  return { handle, reset };
}
