import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('controlled selection, refs and focus restoration', async ({ page }) => {
  const trigger = page.getByRole('button', { name: /Menu theme,/ });
  await trigger.press('ArrowUp');
  await expect(page.getByTestId('dark')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAccessibleName('Menu theme, Dark');
  await expect(trigger).toBeFocused();
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page.getByTestId('dark')).toBeChecked();
  await expect(page.getByTestId('dark')).toHaveRole('menuitemradio');
  // Inferred radio semantics keep the original checkmark-only presentation.
  await expect(page.getByTestId('dark').locator('svg path')).toHaveCount(1);
  await expect(page.getByTestId('light').locator('svg')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Open', exact: true })
  ).toBeFocused();
});

test('rerendering a focused panel keeps its submenu open', async ({ page }) => {
  await page.goto('/?fixture');
  await page.getByRole('button', { name: 'Sort options' }).click();
  const panel = page.getByRole('menu', { name: 'Sort options' });
  await panel.getByText('Group', { exact: true }).click();
  const submenu = page.getByRole('menu', { name: 'Group' });
  await expect(submenu).toBeVisible();
  await panel.getByText('Sort', { exact: true }).click();
  await expect(panel).toBeFocused();
  // Rerender the fixture's inline items without moving focus outside the menu.
  await page.getByText('Toggle search').dispatchEvent('click');
  await expect(panel).toBeFocused();
  await expect(submenu).toBeVisible();
});

test('typeahead scrolls to the matching enabled folder without selecting it', async ({
  page,
}) => {
  const trigger = page.getByTestId('folder-picker');
  await trigger.click();
  await expect(page.getByRole('menuitemradio')).toHaveCount(60);
  const marketing = page.getByTestId('marketing');
  await expect(page.getByTestId('market-research')).toBeDisabled();
  await expect(marketing).not.toBeInViewport();
  await page.keyboard.type('Mar');
  await expect(marketing).toBeFocused();
  await expect(marketing).toBeInViewport();
  await expect(marketing).not.toBeChecked();
  await expect(page.getByTestId('accounting')).toBeChecked();
  await expect(trigger).toHaveAccessibleName('Move to folder, Accounting');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName('Move to folder, Marketing');
  await expect(trigger).toBeFocused();
});

test('typeahead reveals a match even when it already has focus', async ({
  page,
}) => {
  await page.getByTestId('folder-picker').press('ArrowUp');
  const workshops = page.getByTestId('workshops');
  await expect(workshops).toBeFocused();
  await page.getByRole('menu').evaluate((menu) => menu.scrollTo(0, 0));
  await expect(workshops).not.toBeInViewport();
  await page.keyboard.press('w');
  await expect(workshops).toBeFocused();
  await expect(workshops).toBeInViewport();
  await expect(page.getByTestId('accounting')).toBeChecked();
});

test('scrolling under a stationary mouse keeps focus on the keyboard match', async ({
  page,
}) => {
  await page.getByTestId('folder-picker').click();
  await page.getByTestId('analytics').hover();
  await page.keyboard.press('m');
  await expect(page.getByTestId('analytics')).not.toBeInViewport();
  await expect(page.getByTestId('management')).toBeFocused();
  await page.getByTestId('marketing').hover();
  await expect(page.getByTestId('marketing')).toBeFocused();
});

test('repeated letters cycle and wrap, while a pause starts a new prefix', async ({
  page,
}) => {
  await page.getByTestId('folder-picker').press('Enter');
  for (const id of [
    'management',
    'marketing',
    'media',
    'meeting-notes',
    'management',
  ]) {
    await page.keyboard.press('m');
    await expect(page.getByTestId(id)).toBeFocused();
  }
  await page.keyboard.type('ar');
  await expect(page.getByTestId('marketing')).toBeFocused();
  await page.waitForTimeout(800);
  await page.keyboard.press('d');
  await expect(page.getByTestId('data')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByTestId('folder-picker').press('Enter');
  await page.keyboard.press('m');
  await expect(page.getByTestId('management')).toBeFocused();
});

test('typeahead stays in the active submenu and includes inline actions', async ({
  page,
}) => {
  await page.getByRole('button', { name: /Filter messages,/ }).click();
  await page.keyboard.press('l');
  await expect(page.getByTestId('labels')).toBeFocused();
  await expect(page.getByRole('menu')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('s');
  await expect(page.getByTestId('work')).toBeFocused();
  await page.keyboard.press('u');
  await expect(page.getByTestId('urgent')).toBeFocused();
  await expect(page.getByTestId('urgent')).not.toBeChecked();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('l');
  await expect(page.getByTestId('low')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.keyboard.press('u');
  await expect(page.getByTestId('unread')).toBeFocused();
});

test('typeahead accepts AltGr characters at the start and within a title', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByRole('button', { name: 'Cities' }).press('Enter');
  const letter = { key: 'ł', ctrlKey: true, altKey: true };
  const altGr = { ...letter, modifierAltGraph: true };
  const london = page.getByTestId('london');
  await london.dispatchEvent('keydown', letter);
  await expect(london).toBeFocused();
  await london.dispatchEvent('keydown', altGr);
  await expect(page.getByTestId('lodz')).toBeFocused();

  await page.keyboard.press('Home');
  await page.keyboard.press('p');
  const paris = page.getByTestId('paris');
  await expect(paris).toBeFocused();
  await paris.dispatchEvent('keydown', { key: 'Control', ctrlKey: true });
  await paris.dispatchEvent('keydown', { ...altGr, key: 'AltGraph' });
  await paris.dispatchEvent('keydown', altGr);
  await expect(page.getByTestId('plock')).toBeFocused();
});

test('Space narrows a multiword search and Enter activates the match', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByRole('button', { name: 'Cities' }).press('Enter');
  await page.keyboard.type('new');
  await expect(page.getByTestId('new-delhi')).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('y');
  await expect(page.getByTestId('new-york')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toHaveCount(0);
});

test('Space activates the focused row when only a disabled title could match', async ({
  page,
}) => {
  const trigger = page.getByTestId('folder-picker');
  await trigger.press('Enter');
  await page.keyboard.type('market');
  await page.keyboard.press('Space');
  await expect(trigger).toHaveAccessibleName('Move to folder, Marketing');
});

test('Space activates a multiword match after the search expires', async ({
  page,
}) => {
  const trigger = page.getByTestId('folder-picker');
  await trigger.press('Enter');
  await page.keyboard.type('meeting');
  await expect(page.getByTestId('meeting-notes')).toBeFocused();
  await page.waitForTimeout(800);
  await page.keyboard.press('Space');
  await expect(trigger).toHaveAccessibleName('Move to folder, Meeting Notes');
});

test('typeahead ignores shortcuts and composition and leaves Space available', async ({
  page,
}) => {
  await page.getByTestId('folder-picker').press('Enter');
  await page.keyboard.press('ArrowDown');
  const current = page.getByTestId('accounting');
  await expect(current).toBeFocused();
  for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'isComposing']) {
    await current.dispatchEvent('keydown', { key: 'm', [modifier]: true });
    await expect(current).toBeFocused();
  }
  await page.keyboard.press('m');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('folder-picker')).toHaveAccessibleName(
    'Move to folder, Management'
  );
});

test('state overrides preserve all checks without announcing two selected radios', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByRole('button', { name: 'State overrides' }).click();
  const choices = page.getByTestId('choices');
  await expect(choices).toHaveRole('menuitem');
  await choices.press('ArrowRight');
  for (const id of ['current', 'extra']) {
    await expect(page.getByTestId(id)).toHaveRole('menuitemcheckbox');
    await expect(page.getByTestId(id)).toBeChecked();
  }
  const labelInset = (id: string) =>
    page
      .getByTestId(id)
      .locator('span:last-of-type')
      .evaluate((label: HTMLElement) => label.offsetLeft);
  expect(await labelInset('choices')).toEqual(await labelInset('current'));
});

test('one menu keeps checkboxes, radio choices and actions independent', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: /Filter messages,/ });
  const pinned = page.getByTestId('pinned');
  const unread = page.getByTestId('unread');
  const date = page.getByTestId('date');
  const name = page.getByTestId('name');
  const done = page.getByTestId('done');
  await trigger.click();
  await expect(pinned).toHaveRole('menuitemcheckbox');
  await expect(pinned).toBeChecked();
  await unread.click();
  await pinned.click();
  await expect(pinned).not.toBeChecked();
  await expect(unread).toBeChecked();
  await page.getByTestId('sort').press('ArrowRight');
  await expect(date).toHaveRole('menuitemradio');
  await expect(date).toBeFocused();
  await expect(date).toBeChecked();
  await expect(name).not.toBeChecked();
  await expect(date.locator('svg circle')).toHaveCount(2);
  await expect(name.locator('svg circle')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(name).toBeChecked();
  await expect(date).not.toBeChecked();
  await name.press('Enter');
  await expect(name).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(unread).toBeChecked();
  await expect(done).toHaveRole('menuitem');
  await expect(done).not.toHaveAttribute('aria-checked');
  await done.click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.getByTestId('filter-status')).toHaveText(
    'Closed · Unread · Sort by name'
  );
  await trigger.click();
  await page.getByTestId('sort').click();
  await expect(name).toBeChecked();
  await expect(date).not.toBeChecked();
});

test('inline sections skip headings and disabled rows without adding a menu level', async ({
  page,
}) => {
  await page.getByRole('button', { name: /Filter messages,/ }).click();
  await expect(page.getByTestId('unread')).toHaveAttribute(
    'aria-checked',
    'mixed'
  );
  await page.getByTestId('unread').click();
  await expect(page.getByTestId('unread')).toBeChecked();
  await expect(page.getByTestId('unread')).toHaveRole('menuitemcheckbox');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('work')).toBeFocused();
  const priority = page.getByRole('group', { name: 'Priority' });
  await expect(priority).toBeVisible();
  await expect(priority).toHaveAccessibleDescription(
    'Select one or both priority filters'
  );
  await expect(priority).not.toHaveAttribute('aria-checked');
  await expect(priority.getByText('Priority')).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(2);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('personal')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(priority.getByTestId('urgent')).toBeFocused();
  await page.keyboard.press('End');
  await expect(priority.getByTestId('low')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('urgent')).toBeChecked();
  await expect(page.getByTestId('urgent')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('labels')).toBeFocused();
  await page.getByTestId('done').click();
  await expect(page.getByTestId('filter-status')).toContainText(
    'Closed · Pinned, Unread, Urgent'
  );
});

test('nested inline sections keep radio groups independent and respect disabled parents', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByRole('button', { name: 'Sort options' }).click();
  const sort = page.getByRole('group', { name: 'Sort' });
  const order = sort.getByRole('group', { name: 'Order' });
  await expect(sort.getByTestId('date')).toBeFocused();
  await expect(sort.getByTestId('date')).toBeChecked();
  await expect(sort.getByTestId('name')).not.toBeChecked();
  await expect(order.getByTestId('ascending')).not.toBeChecked();
  await expect(order.getByTestId('descending')).toBeChecked();
  await expect(page.getByTestId('locked')).toBeDisabled();
  await expect(page.getByTestId('remove')).toHaveCount(0);
  // The iOS-only flag keeps this a regular submenu on web.
  await page.keyboard.press('End');
  await expect(page.getByTestId('branch')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('hide')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('branch')).toBeFocused();
});

test('context activation, disabled items and outside dismissal', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Hold for actions' });
  await expect(trigger).toHaveAttribute('aria-keyshortcuts', 'Shift+F10');
  await trigger.click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await trigger.click({ button: 'right' });
  await expect(page.getByTestId('paste')).toBeDisabled();
  await page.getByTestId('copy').press('ArrowDown');
  await expect(page.getByTestId('archive')).toBeFocused();
  await page.mouse.click(1, 1);
  await expect(page.getByTestId('menu-status')).toContainText(
    'Opened 1 · Closed 1 · Selected None'
  );
  await trigger.press('Shift+F10');
  await expect(page.getByTestId('reply')).toBeFocused();
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 560 } });
  test('a touch tap reads a message and a hold opens only its menu', async ({
    page,
  }) => {
    const row = page.getByTestId('message-trip');
    const counts = page.getByTestId('message-counts');
    await row.tap();
    await expect(counts).toHaveText('Reads 1 · Menus 0 · Actions 0');
    const box = (await row.boundingBox())!;
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + 24, y: box.y + 24 }],
    });
    await expect(page.getByRole('menu')).toBeVisible();
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await page.getByTestId('archive').tap();
    await expect(counts).toHaveText('Reads 1 · Menus 1 · Actions 1');
    await row.tap();
    await expect(counts).toHaveText('Reads 2 · Menus 1 · Actions 1');
  });

  test('submenus fit on small screens and provide a way back', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Filter messages,/ }).tap();
    await page.getByTestId('labels').tap();
    const menu = page.getByRole('menu', { name: 'Labels' });
    await expect(menu).toBeInViewport({ ratio: 1 });
    await menu.getByText('Priority').tap();
    await expect(menu.getByTestId('low')).not.toBeChecked();
    await menu.getByTestId('low').tap();
    await expect(menu.getByTestId('low')).toBeChecked();
    await page.getByRole('menuitem', { name: 'Back from Labels' }).tap();
    await expect(menu).toHaveCount(0);
    await expect(page.getByTestId('labels')).toBeFocused();
  });
});

test('one row handles clicks, holds, context clicks and dismissal independently', async ({
  page,
}) => {
  const row = page.getByTestId('message-trip');
  const counts = page.getByTestId('message-counts');
  await row.click();
  await expect(page.getByTestId('message-preview')).toContainText('trailhead');
  await expect(counts).toHaveText('Reads 1 · Menus 0 · Actions 0');
  await row.click({ delay: 650 });
  await expect(page.getByTestId('reply')).toBeFocused();
  const menu = page.getByRole('menu');
  await expect(menu).toHaveAccessibleDescription(/Weekend plans.*trailhead/);
  await expect(menu.getByText(/trailhead/)).toBeVisible();
  await expect(menu.getByRole('menuitem')).toHaveCount(2);
  await expect(counts).toHaveText('Reads 1 · Menus 1 · Actions 0');
  await page.getByTestId('reply').click();
  await expect(page.getByTestId('message-preview')).toHaveText(
    'Reply · Weekend plans'
  );
  await row.click({ button: 'right' });
  await expect(page.getByRole('menu')).toBeVisible();
  await page.mouse.click(1, 1);
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(counts).toHaveText('Reads 1 · Menus 2 · Actions 1');
  await row.click();
  await expect(counts).toHaveText('Reads 2 · Menus 2 · Actions 1');
});

test('keyboard and assistive activation keep both actions reachable', async ({
  page,
}) => {
  const row = page.getByTestId('message-photos');
  await expect(row).toHaveAccessibleName(
    'Read message from Sam Rivera, Photos from Lisbon'
  );
  await expect(row).toHaveAttribute('aria-keyshortcuts', 'Shift+F10');
  await expect(row).toHaveAccessibleDescription(/Shift\+F10/);
  await row.press('Enter');
  await row.press('Space');
  await row.evaluate((node: HTMLElement) => node.click());
  await expect(page.getByTestId('message-preview')).toContainText('album');
  for (const [key, item] of [
    ['ArrowDown', 'reply'],
    ['ArrowUp', 'archive'],
    ['Shift+F10', 'reply'],
    ['ContextMenu', 'reply'],
  ] as const) {
    await row.press(key);
    await expect(page.getByTestId(item)).toBeFocused();
    await expect(page.getByRole('menu')).toHaveAccessibleDescription(
      /Photos from Lisbon.*album/
    );
    await page.keyboard.press('Escape');
    await expect(row).toBeFocused();
  }
  await expect(page.getByTestId('message-counts')).toHaveText(
    'Reads 3 · Menus 4 · Actions 0'
  );
});

test('dismissing before release consumes only the click from that hold', async ({
  page,
}) => {
  const row = page.getByTestId('message-trip');
  await row.hover();
  await page.mouse.down();
  await expect(page.getByTestId('reply')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(row).toBeFocused();
  await page.mouse.up();
  const counts = page.getByTestId('message-counts');
  await expect(counts).toHaveText('Reads 0 · Menus 1 · Actions 0');
  await row.click();
  await expect(counts).toHaveText('Reads 1 · Menus 1 · Actions 0');
});

test('scrolling elsewhere preserves taps and holds', async ({ page }) => {
  const row = page.getByTestId('message-trip');
  const other = page.getByTestId('message-photos');
  const counts = page.getByTestId('message-counts');
  await row.hover();
  await page.clock.install();
  await page.mouse.down();
  await other.dispatchEvent('scroll', { bubbles: false });
  await page.mouse.up();
  await expect(counts).toHaveText('Reads 1 · Menus 0 · Actions 0');

  await page.mouse.down();
  await other.dispatchEvent('scroll', { bubbles: false });
  await page.clock.fastForward(650);
  await expect(page.getByTestId('reply')).toBeFocused();
  await page.mouse.up();
  await expect(counts).toHaveText('Reads 1 · Menus 1 · Actions 0');
});

test('scrolling on either side of a shadow root cancels a hold', async ({
  page,
}) => {
  await page.locator('#root').evaluate((root) => {
    const host = document.createElement('div');
    root.before(host);
    host.attachShadow({ mode: 'open' }).append(root);
  });
  const row = page.getByTestId('message-trip');
  const counts = page.getByTestId('message-counts');
  await page.clock.install();
  for (const scroller of [page.locator('body'), page.locator('#root')]) {
    await row.hover();
    await page.mouse.down();
    await scroller.dispatchEvent('scroll', { bubbles: false, composed: false });
    await page.clock.fastForward(650);
    await page.mouse.up();
    await expect(counts).toHaveText('Reads 0 · Menus 0 · Actions 0');
  }
  await row.click();
  await expect(counts).toHaveText('Reads 1 · Menus 0 · Actions 0');
});

test('cancelling a pending hold also cancels its click', async ({ page }) => {
  const row = page.getByTestId('message-trip');
  await row.scrollIntoViewIfNeeded();
  const box = (await row.boundingBox())!;
  await page.clock.install();
  for (const kind of [
    'drag',
    'scroll',
    'document',
    'pointercancel',
    'Escape',
    'Tab',
  ]) {
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    if (kind === 'drag') await page.mouse.move(box.x + 50, box.y + 20);
    else if (kind === 'scroll')
      await row.evaluate((node) =>
        node.parentElement!.dispatchEvent(new Event('scroll'))
      );
    else if (kind === 'document')
      await page.evaluate(() => document.dispatchEvent(new Event('scroll')));
    else if (kind === 'Escape' || kind === 'Tab')
      await page.keyboard.press(kind);
    else await row.dispatchEvent(kind);
    await page.clock.fastForward(650);
    await page.mouse.up();
    await expect(page.getByTestId('message-counts'), kind).toHaveText(
      'Reads 0 · Menus 0 · Actions 0'
    );
  }
  await row.click();
  await expect(page.getByTestId('message-counts')).toHaveText(
    'Reads 1 · Menus 0 · Actions 0'
  );
});

test('press mode, ref commands and disabled triggers never invoke the primary action', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByText('Show dialog').click();
  const trigger = page.getByRole('button', { name: 'Options', exact: true });
  await trigger.click();
  await page.keyboard.press('Escape');
  await page.getByText('Toggle long press').click();
  await page.getByText('Open retained').click();
  await expect(page.getByTestId('remove')).toBeFocused();
  await page.keyboard.press('Escape');
  await trigger.click();
  await page.getByText('Toggle disabled').click();
  await trigger.click({ force: true });
  await trigger.dispatchEvent('keydown', { key: 'Enter' });
  await page.getByText('Open retained').click();
  await expect(page.locator('output')).toHaveText(
    'open close open close primary'
  );
});

test('holding opens once and delivers the selected title', async ({ page }) => {
  await page
    .getByRole('button', { name: 'Hold for actions' })
    .click({ delay: 650 });
  await page.getByTestId('message-remove').click();
  await expect(page.getByTestId('menu-status')).toContainText(
    'Opened 1 · Closed 1 · Selected Remove'
  );
});

test('hover opens a separated submenu and keeps it open across the gap', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.getByRole('button', { name: /Filter messages,/ }).click();
  const labels = page.getByTestId('labels');
  await labels.hover();
  const submenu = page.getByRole('menu', { name: 'Labels' });
  await expect(submenu).toBeVisible();
  const parent = await page.getByRole('menu').first().boundingBox();
  const child = await submenu.boundingBox();
  expect(child!.x - parent!.x - parent!.width).toBeCloseTo(8, 0);
  const row = await labels.boundingBox();
  await page.mouse.move(child!.x - 4, row!.y + row!.height / 2);
  await page.getByTestId('personal').hover();
  await expect(page.getByTestId('personal')).toBeFocused();
  await page.getByTestId('done').hover();
  await expect(submenu).toBeHidden();
});

test('the styled trigger opens inside its modal and mirrors RTL icons', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByText('Show dialog').click();
  const dialog = page.getByRole('dialog');
  await dialog.evaluate((element) => {
    element.style.transform = 'translate(-40px, -50px) scale(0.9)';
  });
  const trigger = dialog.getByRole('button', { name: 'Options' });
  await expect(trigger).toHaveCSS('height', '90px');
  await trigger.click({ position: { x: 4, y: 80 } });
  await expect(dialog.getByTestId('actions')).toHaveRole('group');
  await expect(dialog.getByTestId('remove')).toBeFocused();
  const control = await trigger.boundingBox();
  const popup = await dialog.getByRole('menu').boundingBox();
  expect(popup!.y).toBeCloseTo(control!.y + control!.height + 4, 0);
  expect(popup!.x + popup!.width).toBeCloseTo(control!.x + control!.width, 0);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.getByTestId('hide')).toBeFocused();
  for (const button of [
    dialog.getByTestId('branch'),
    dialog.getByRole('menuitem', { name: 'Back from Group' }),
  ]) {
    await expect(button.locator('svg')).toHaveCSS(
      'transform',
      'matrix(-1, 0, 0, 1, 0, 0)'
    );
  }
});

test('keep-open updates recover focus without resurrecting removed submenus', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByText('Show dialog').click();
  await page.getByText('Open retained').click();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('branch')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('hide')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('restore')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('branch')).toHaveAttribute(
    'aria-expanded',
    'false'
  );
  await expect(page.getByTestId('restore')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('output')).toHaveText('open close');
});

test('selecting a menu action that removes its trigger still delivers one close', async ({
  page,
}) => {
  await page.goto('/?fixture');
  const trigger = page.getByRole('button', { name: 'File actions' });
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Delete file' }).click();
  await expect(trigger).toHaveCount(0);
  await expect(page.getByTestId('search-events')).toHaveText(
    'open delete close'
  );
});

test('retained refs honor disabled and callbacks track committed visibility', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByText('Show dialog').click();
  await page.getByText('Open and close').click();
  await expect(page.locator('output')).toBeEmpty();
  await page.getByText('Toggle disabled').click();
  await page.getByText('Open retained').click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.locator('output')).toBeEmpty();
});
