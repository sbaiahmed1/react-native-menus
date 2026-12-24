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
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Open', exact: true })
  ).toBeFocused();
});

test('mixed state, deep submenus and keep-open overrides', async ({ page }) => {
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
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('urgent')).toBeChecked();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('labels')).toBeFocused();
  await page.getByTestId('done').click();
  await expect(page.getByTestId('filter-status')).toContainText(
    'Closed · Pinned, Unread, Urgent'
  );
});

test('context activation, disabled items and outside dismissal', async ({
  page,
}) => {
  const trigger = page.getByRole('button', { name: 'Hold for actions' });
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
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 560 } });
  test('submenus fit on small screens and provide a way back', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /Filter messages,/ }).tap();
    await page.getByTestId('labels').tap();
    const menu = page.getByRole('menu', { name: 'Labels' });
    await expect(menu).toBeInViewport({ ratio: 1 });
    await page.getByRole('menuitem', { name: 'Back from Labels' }).tap();
    await expect(menu).toHaveCount(0);
    await expect(page.getByTestId('labels')).toBeFocused();
  });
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
