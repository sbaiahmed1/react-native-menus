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
    if (event.key === 'Shift') return false;
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      !/^\S$/u.test(event.key)
    ) {
      reset();
      return false;
    }

    const key = event.key.toLowerCase();
    const extend =
      prefix !== '' && prefix !== key && event.timeStamp - lastKeyTime < 700;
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
    return true;
  }

  return { handle, reset };
}
