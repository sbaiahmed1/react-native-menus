import { test, expect, type Route } from '@playwright/test';

test('remote search debounces, retries and keeps server matches', async ({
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
  await calls[0]!.fulfill({ json: [] });
  await expect(dialog.getByText('No results')).toBeVisible();
  await input.fill('shanna');
  await expect.poll(() => calls.length).toBe(2);
  await calls[1]!.fulfill({ status: 503 });
  await dialog.getByRole('button', { name: 'Retry' }).click();
  await expect.poll(() => calls.length).toBe(3);
  expect(calls[2]!.request().url()).toContain('?q=shanna');
  await calls[2]!.fulfill({
    json: [{ id: 2, name: 'Ervin Howell', email: 'Shanna@melissa.tv' }],
  });
  await dialog.getByRole('radio', { name: /Ervin Howell/ }).click();
  await expect(trigger).toHaveAccessibleName('Directory, Ervin Howell');
  await expect(trigger).toBeFocused();
});

test('late replies cannot replace newer results even when the server ignores cancellation', async ({
  page,
}) => {
  const calls: Route[] = [];
  await page.route('**/matches?*', (route) => {
    calls.push(route);
  });
  await page.goto('/?fixture#remote');
  const events = page.getByTestId('remote-events');
  const open = async () => {
    await page.getByRole('button', { name: 'People' }).click();
    await page.getByRole('menuitem', { name: 'Find people' }).click();
  };
  await open();
  const input = page.getByRole('textbox');
  const stale = [{ identifier: 'stale', title: 'Stale' }];
  await input.fill('ab');
  await expect.poll(() => calls.length).toBe(1);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(input).toHaveValue('');
  await input.fill('ab');
  await expect.poll(() => calls.length).toBe(2);
  await calls[1]!.fulfill({ json: [] });
  await expect(page.getByText('No results')).toBeVisible();
  await calls[0]!.fulfill({ json: stale });
  await expect(events).toHaveText('ab-ready ab-aborted');
  await expect(page.getByText('No results')).toBeVisible();
  await input.fill('old');
  await expect.poll(() => calls.length).toBe(3);
  await page.keyboard.press('Escape');
  await open();
  await expect(input).toHaveValue('');
  await input.fill('new');
  await expect.poll(() => calls.length).toBe(4);
  await calls[3]!.fulfill({ json: [{ identifier: 'new', title: 'Current' }] });
  await expect(page.getByText('Current')).toBeVisible();
  await calls[2]!.fulfill({ json: stale });
  await expect(events).toHaveText(
    'ab-ready ab-aborted closed new-ready old-aborted'
  );
  await expect(page.getByText('Current')).toBeVisible();
  await expect(page.getByText('Stale')).toHaveCount(0);
});

test('switching directories invalidates visible and pending results for the same query', async ({
  page,
}) => {
  const calls: Route[] = [];
  await page.route('**/matches?*', (route) => {
    calls.push(route);
  });
  await page.goto('/?fixture#remote');
  await page.getByRole('button', { name: 'People' }).click();
  await page.getByRole('menuitem', { name: 'Find people' }).click();
  await page.getByRole('textbox').fill('alex');
  await expect.poll(() => calls.length).toBe(1);
  await calls[0]!.fulfill({ json: [{ identifier: '1', title: 'Alex A' }] });
  await expect(page.getByText('Alex A')).toBeVisible();
  const changeDirectory = page.getByText('Switch directory');
  await changeDirectory.dispatchEvent('click');
  await expect(page.getByText('Alex A')).toHaveCount(0);
  await expect.poll(() => calls.length).toBe(2);
  await changeDirectory.dispatchEvent('click');
  await expect.poll(() => calls.length).toBe(3);
  expect(calls[2]!.request().url()).toContain('q=alex&directory=2');
  await calls[2]!.fulfill({ json: [{ identifier: '1', title: 'Alex C' }] });
  await expect(page.getByText('Alex C')).toBeVisible();
  await calls[1]!.fulfill({ json: [{ identifier: '1', title: 'Alex B' }] });
  await expect(page.getByTestId('remote-events')).toHaveText(
    'alex-ready alex-ready alex-aborted'
  );
  await expect(page.getByText('Alex C')).toBeVisible();
  await expect(page.getByText('Alex B')).toHaveCount(0);
});

for (const [state, status] of [
  ['loading', 'Loading…'],
  ['empty', 'No items'],
  ['error', 'Could not load items'],
] as const) {
  test(`remote search works with suggestions in the ${state} state`, async ({
    page,
  }) => {
    await page.route('**/suggestions', (route) => {
      if (state === 'empty') return route.fulfill({ json: [] });
      if (state === 'error') return route.fulfill({ status: 503 });
      return;
    });
    await page.route('**/matches?*', (route) =>
      route.fulfill({
        json: [{ identifier: 'menu-retry', title: 'Server result' }],
      })
    );
    await page.goto('/?fixture#suggestions');
    await page.getByRole('button', { name: 'People' }).click();
    await expect(page.getByText(status)).toBeVisible();
    await page.getByRole('menuitem', { name: 'Find people' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Type to search')).toBeVisible();
    await expect(dialog.getByText(status)).toHaveCount(0);
    await expect(dialog.getByText('Retry')).toHaveCount(0);
    await dialog.getByRole('textbox').fill('people');
    await dialog.getByText('Server result').click();
    await expect(page.getByTestId('remote-events')).toHaveText(
      'people-ready menu-retry closed'
    );
  });
}
