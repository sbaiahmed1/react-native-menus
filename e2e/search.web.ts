import { expect, test } from '@playwright/test';

test('local search finds a subtitle and an invisible synonym', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByTestId('folder-picker').click();
  await page.getByRole('menuitem', { name: 'Search folders' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('resumes');
  await expect(dialog.getByTestId('hiring')).toBeVisible();
  await dialog.getByRole('textbox').fill('minutes');
  await expect(dialog.getByTestId('hiring')).toHaveCount(0);
  await dialog.getByTestId('meeting-notes').click();
  await expect(page.getByTestId('folder-picker')).toHaveAccessibleName(
    'Move to folder, Meeting Notes'
  );
});

test.describe('touch', () => {
  test.use({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    actionTimeout: 7000,
  });

  test('search filters on touch, clears and selects without losing the previous choice', async ({
    page,
  }) => {
    await page.goto('/');
    const trigger = page.getByTestId('folder-picker');
    await trigger.scrollIntoViewIfNeeded();
    await expect(trigger).toBeInViewport();
    await trigger.tap();
    const search = page.getByRole('menuitem', { name: 'Search folders' });
    await expect(search).toBeVisible();
    await search.tap();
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
    const clear = dialog.getByRole('button', { name: 'Clear search' });
    await expect(clear).toBeVisible();
    await clear.tap();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('');
    await expect(dialog.getByTestId('accounting')).toBeVisible();
    await input.fill('notes');
    const result = dialog.getByTestId('meeting-notes');
    await expect(result).toBeVisible();
    await result.tap();
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toHaveAccessibleName('Move to folder, Meeting Notes');
    await expect(trigger).toBeFocused();
  });
});

test('a 1,000-item search keeps matches reachable and resets when switching lists', async ({
  page,
}) => {
  await page.goto('/');
  const toggle = page.getByRole('switch', { name: 'Use 1,000 folders' });
  const trigger = page.getByTestId('folder-picker');
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Search folders' }).click();
  const dialog = page.getByRole('dialog', { name: 'Search folders' });
  const query = dialog.getByRole('textbox');
  await query.pressSequentially('folder');
  await expect(dialog.getByRole('radio')).toHaveCount(1000);
  await query.pressSequentially(' 999');
  await expect(dialog.getByRole('radio')).toHaveCount(1);
  await dialog.getByTestId('folder-999').press('Enter');
  await expect(trigger).toHaveAccessibleName('Move to folder, Folder 999');
  await toggle.uncheck();
  await expect(trigger).toHaveAccessibleName('Move to folder, Accounting');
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
  await expect(page.getByTestId('closed-selection')).toHaveText('finish');
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Search', exact: true }).click();
  await expect(dialog).toBeVisible();
  await page.getByText('Close search', { exact: true }).dispatchEvent('click');
  await expect(dialog).toHaveCount(0);
  await expect(events).toHaveText('open notes finish close open close');
  await expect(page.getByTestId('closed-selection')).toHaveText('finish');
});

test('selecting a result that removes its trigger still delivers one close', async ({
  page,
}) => {
  await page.goto('/?fixture');
  const trigger = page.getByRole('button', { name: 'File actions' });
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Search', exact: true }).click();
  await page.getByRole('button', { name: 'Delete file' }).click();
  await expect(trigger).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('search-events')).toHaveText(
    'open delete close'
  );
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
  await page.getByText('Open search menu').click();
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(search).toHaveCount(0);
  await expect(page.getByTestId('menu-search')).toHaveAccessibleName('Recent');
  await page.getByTestId('finish').click();
  await expect(events).toHaveText('open close open finish close');
});

test('a retained handle closes search with the current selection and survives toggles', async ({
  page,
}) => {
  await page.goto('/?fixture');
  const open = page.getByText('Open search menu');
  const close = page.getByText('Close search', { exact: true });
  await open.click();
  await page.getByRole('menuitem', { name: 'Search', exact: true }).click();
  await page.getByTestId('notes').click();
  await close.dispatchEvent('click');
  await expect(page.getByTestId('closed-selection')).toHaveText('notes');
  await page.getByText('Toggle search').click();
  await open.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await close.dispatchEvent('click');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.getByTestId('search-events')).toHaveText(
    'open notes close open close'
  );
});

test('arrow keys navigate visible radio siblings without crossing groups or selecting', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByText('Open search menu').click();
  await page.getByRole('menuitem', { name: 'Search', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const input = dialog.getByRole('textbox');
  await input.fill('sort');
  await input.press('ArrowLeft');
  await expect(input).toBeFocused();
  const date = dialog.getByTestId('sort-date');
  const name = dialog.getByTestId('sort-name');
  await date.press('ArrowDown');
  await expect(name).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(date).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(name).toBeFocused();
  await dialog.getByTestId('sort-asc').press('ArrowLeft');
  await expect(dialog.getByTestId('sort-desc')).toBeFocused();
  await expect(page.getByTestId('search-events')).toHaveText('open');
  await page.keyboard.press('Enter');
  await expect(dialog.getByTestId('sort-desc')).toBeChecked();
  await name.press('Space');
  await expect(name).toBeChecked();
  await expect(page.getByTestId('search-events')).toHaveText(
    'open sort-desc sort-name'
  );
});
