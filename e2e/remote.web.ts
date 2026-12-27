import { test, expect, type Route } from '@playwright/test';

test('remote search debounces, ignores late replies, retries and keeps server matches', async ({
  page,
}) => {
  const calls: Route[] = [];
  await page.route('https://jsonplaceholder.typicode.com/users?*', (route) => {
    calls.push(route);
  });
  await page.goto('/');
  const trigger = page.getByTestId('directory-picker');
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Search directory' }).click();
  const dialog = page.getByRole('dialog');
  const input = dialog.getByRole('textbox');
  await input.fill('e');
  await expect(dialog.getByText('Enter at least 2 characters')).toBeVisible();
  await input.fill('er');
  await input.fill(' erv ');
  await expect.poll(() => calls.length).toBe(1);
  expect(calls[0]!.request().url()).toContain('?q=erv');
  await expect(dialog.getByText('Searching…')).toBeVisible();
  await input.fill('missing');
  await expect.poll(() => calls.length).toBe(2);
  await calls[1]!.fulfill({ json: [] });
  await expect(dialog.getByText('No results')).toBeVisible();
  await calls[0]!.fulfill({ json: [{ id: 1, name: 'Old result' }] });
  await expect(dialog.getByText('Old result')).toHaveCount(0);
  await input.fill('shanna');
  await expect.poll(() => calls.length).toBe(3);
  await calls[2]!.fulfill({ status: 503 });
  await dialog.getByRole('button', { name: 'Retry' }).click();
  await expect.poll(() => calls.length).toBe(4);
  expect(calls[3]!.request().url()).toContain('?q=shanna');
  await calls[3]!.fulfill({
    json: [{ id: 2, name: 'Ervin Howell', email: 'Shanna@melissa.tv' }],
  });
  await dialog.getByRole('radio', { name: /Ervin Howell/ }).click();
  await expect(trigger).toHaveAccessibleName('Directory, Ervin Howell');
  await expect(trigger).toBeFocused();
});

test('clearing and dismissing isolate new searches from previous requests', async ({
  page,
}) => {
  const calls: Route[] = [];
  await page.route('https://jsonplaceholder.typicode.com/users?*', (route) => {
    calls.push(route);
  });
  await page.goto('/');
  const open = async () => {
    await page.getByTestId('directory-picker').click();
    await page.getByRole('menuitem', { name: 'Search directory' }).click();
  };
  await open();
  const input = page.getByRole('textbox');
  await input.fill('ab');
  await expect.poll(() => calls.length).toBe(1);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(input).toHaveValue('');
  await input.fill('ab');
  await expect.poll(() => calls.length).toBe(2);
  await page.keyboard.press('Escape');
  await open();
  for (const call of calls)
    await call.fulfill({ json: [{ id: 1, name: 'Stale' }] });
  await expect(input).toHaveValue('');
  await expect(page.getByText('Stale')).toHaveCount(0);
});
