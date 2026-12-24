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
