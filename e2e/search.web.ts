import { expect, test } from '@playwright/test';

test('search filters on touch, clears and selects without losing the previous choice', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 375, height: 640 },
    hasTouch: true,
    isMobile: true,
  });
  await page.goto('/');
  const trigger = page.getByTestId('folder-picker');
  await trigger.tap();
  await page.getByRole('menuitem', { name: 'Search folders' }).tap();
  const dialog = page.getByRole('dialog', { name: 'Search folders' });
  const input = dialog.getByRole('textbox');
  await expect(input).toBeFocused();
  await expect(dialog.getByTestId('accounting')).toBeChecked();
  await input.fill('  MaRkET ');
  await expect(dialog.getByTestId('accounting')).toHaveCount(0);
  await expect(dialog.getByTestId('market-research')).toBeDisabled();
  await expect(dialog.getByTestId('marketing')).toBeEnabled();
  await input.fill('missing');
  await expect(dialog.getByText('No folders found')).toBeVisible();
  await dialog.getByRole('button', { name: 'Clear search' }).tap();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(dialog.getByTestId('accounting')).toBeVisible();
  await input.fill('notes');
  await dialog.getByTestId('meeting-notes').tap();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName('Move to folder, Meeting Notes');
  await expect(trigger).toBeFocused();
  await page.close();
});

test('search dismisses without a selection and reopens with a fresh query', async ({
  page,
}) => {
  await page.goto('/');
  const trigger = page.getByTestId('folder-picker');
  for (const action of ['cancel', 'escape', 'outside']) {
    await trigger.press('Enter');
    await page.getByRole('menuitem', { name: 'Search folders' }).press('Enter');
    const input = page.getByRole('textbox', { name: 'Search folders' });
    await expect(input).toHaveValue('');
    await input.fill('notes');
    if (action === 'cancel')
      await page.getByRole('button', { name: 'Cancel' }).click();
    else if (action === 'escape') await page.keyboard.press('Escape');
    else await page.mouse.click(10, 10);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAccessibleName('Move to folder, Accounting');
  }
});

test('search keeps nested choices, callbacks, dismissal overrides and refs intact', async ({
  page,
}) => {
  await page.goto('/?fixture');
  const trigger = page.getByRole('button', { name: 'Searchable files' });
  const events = page.getByTestId('search-events');
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Search', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Search' });
  const input = dialog.getByRole('textbox');
  await input.fill('note');
  await expect(events).toHaveText('open');
  const notes = dialog.getByRole('checkbox', { name: /Notes/ });
  await expect(notes).toContainText('Recent › Files');
  await notes.click();
  await expect(notes).toBeChecked();
  await expect(input).toHaveValue('note');
  await expect(events).toHaveText('open notes');
  await input.fill('done');
  await dialog.getByTestId('finish').click();
  await expect(events).toHaveText('open notes finish close');
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Search', exact: true }).click();
  await expect(dialog).toBeVisible();
  await page.getByText('Close search', { exact: true }).dispatchEvent('click');
  await expect(dialog).toHaveCount(0);
  await expect(events).toHaveText('open notes finish close open close');
});

test('turning search off dismisses it once and restores the ordinary menu', async ({
  page,
}) => {
  await page.goto('/?fixture');
  const trigger = page.getByRole('button', { name: 'Searchable files' });
  const events = page.getByTestId('search-events');
  const search = page.getByRole('menuitem', { name: 'Search', exact: true });
  await trigger.click();
  await search.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByText('Toggle search').dispatchEvent('click');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(events).toHaveText('open close');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(search).toHaveCount(0);
  await expect(page.getByTestId('menu-search')).toHaveAccessibleName('Recent');
  await page.getByTestId('finish').click();
  await expect(events).toHaveText('open close open finish close');
});
