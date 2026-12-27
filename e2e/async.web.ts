import { expect, test, type Route } from '@playwright/test';

const users = 'https://jsonplaceholder.typicode.com/users';
const people = [
  { id: 1, name: 'Leanne Graham', email: 'Sincere@april.biz' },
  { id: 2, name: 'Ervin Howell', email: 'Shanna@melissa.tv' },
];

test('loads on open, searches the response and refreshes the checked choice on reopen', async ({
  page,
}) => {
  const requests: Route[] = [];
  await page.route(users, (route) => {
    requests.push(route);
  });
  await page.goto('/');
  const trigger = page.getByTestId('assignee-picker');
  await expect(trigger).toHaveAccessibleName('Assign to, Unassigned');
  expect(requests).toHaveLength(0);
  await trigger.press('Enter');
  const menu = page.getByRole('menu');
  const search = page.getByRole('menuitem', { name: 'Search people' });
  await expect(menu.getByText('Loading people…')).toBeDisabled();
  await expect(search).toHaveCount(0);
  await expect.poll(() => requests.length).toBe(1);
  await requests[0]!.fulfill({ json: people });
  await expect(menu.locator('img')).toHaveCount(2);
  await expect
    .poll(() =>
      menu
        .locator('img')
        .first()
        .evaluate((img) => (img as HTMLImageElement).naturalWidth)
    )
    .toBe(96);
  await expect(search).toBeFocused();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('img')).toHaveCount(2);
  await dialog.getByRole('textbox').fill('ervin');
  await dialog.getByRole('radio', { name: /Ervin Howell/ }).click();
  await expect(trigger).toHaveAccessibleName('Assign to, Ervin Howell');
  expect(requests).toHaveLength(1);
  await trigger.press('ArrowUp');
  await expect(menu.getByText('Loading people…')).toBeDisabled();
  await expect(menu.getByRole('menuitemradio')).toHaveCount(0);
  await expect.poll(() => requests.length).toBe(2);
  await requests[1]!.fulfill({ json: people });
  const selected = menu.getByRole('menuitemradio', { name: /Ervin Howell/ });
  await expect(selected).toBeChecked();
  await expect(selected).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAccessibleName('Assign to, Leanne Graham');
  await expect(trigger).toBeFocused();
});

test('displays a remote avatar without changing the accessible name', async ({
  page,
}) => {
  const uri = 'https://example.test/a.png';
  await page.route(uri, (route) =>
    route.fulfill({
      path: 'example/src/avatars/mint.png',
      contentType: 'image/png',
    })
  );
  await page.route('**/async-items', (route) =>
    route.fulfill({
      json: [
        {
          identifier: 'copy',
          title: 'Copy',
          icon: { uri },
          iconShape: 'circle',
        },
      ],
    })
  );
  await page.goto('/?fixture');
  await page.getByRole('button', { name: 'Dynamic actions' }).click();
  const row = page.getByRole('menuitem', { name: 'Copy', exact: true });
  await expect(row).toBeVisible();
  await expect
    .poll(() =>
      row
        .locator('img')
        .evaluate((img) => (img as HTMLImageElement).naturalWidth)
    )
    .toBe(96);
});

test('handles empty results, failed requests and retry in the same menu', async ({
  page,
}) => {
  let count = 0;
  await page.route(users, (route) => {
    count++;
    if (count === 1) return route.fulfill({ json: [] });
    if (count === 2) return route.fulfill({ status: 503 });
    return route.fulfill({ json: people });
  });
  await page.goto('/');
  const trigger = page.getByTestId('assignee-picker');
  await trigger.click();
  const menu = page.getByRole('menu');
  await expect(menu.getByText('No people available')).toBeDisabled();
  await expect(menu.getByRole('menuitem')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(menu.getByText('Could not load people')).toBeDisabled();
  const retry = menu.getByRole('menuitem', { name: 'Retry' });
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(menu.getByRole('menuitemradio')).toHaveCount(2);
  await expect(trigger).toHaveAccessibleName('Assign to, Unassigned');
  await menu.getByText('Leanne Graham').click();
  await expect(trigger).toHaveAccessibleName('Assign to, Leanne Graham');
  expect(count).toBe(3);
});

test('ignores a late response and keeps loaded actions separate from internal commands', async ({
  page,
}) => {
  const requests: Route[] = [];
  await page.route('**/async-items', (route) => {
    requests.push(route);
  });
  await page.goto('/?fixture');
  const menu = page.getByRole('menu');
  const events = page.getByTestId('async-events');
  const trigger = page.getByRole('button', { name: 'Dynamic actions' });
  await page.getByRole('button', { name: 'Load actions' }).click();
  await expect(menu.getByText('Loading…')).toBeDisabled();
  await expect(menu.getByText('Restore rows')).toHaveCount(0);
  await expect.poll(() => requests.length).toBe(1);
  // Invoke the ref button without an outside pointerdown dismissing the menu.
  await page.getByText('Dismiss actions').dispatchEvent('click');
  await expect(menu).toHaveCount(0);
  await trigger.click();
  await expect.poll(() => requests.length).toBe(2);
  await requests[1]!.fulfill({
    json: [
      {
        identifier: 'more',
        title: 'More',
        children: [{ identifier: 'menu-retry', title: 'Retry upload' }],
      },
    ],
  });
  await expect(menu.getByRole('menuitem', { name: 'More' })).toBeFocused();
  await requests[0]!.fulfill({ json: [] });
  await expect(events).toHaveText('load open close load open ready aborted');
  await menu.getByRole('menuitem', { name: 'More' }).click();
  await page.getByText('Retry upload').click();
  await expect(events).toHaveText(
    'load open close load open ready aborted menu-retry'
  );
  await expect(page.getByText('Retry upload')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(events).toHaveText(
    'load open close load open ready aborted menu-retry close'
  );
  expect(requests).toHaveLength(2);
});

test('retry does not select a row or start a second open cycle', async ({
  page,
}) => {
  let attempts = 0;
  await page.route('**/async-items', (route) =>
    ++attempts === 1
      ? route.abort()
      : route.fulfill({ json: [{ identifier: 'one', title: 'One' }] })
  );
  await page.goto('/?fixture');
  const events = page.getByTestId('async-events');
  await page.getByRole('button', { name: 'Dynamic actions' }).click();
  await page.getByRole('menuitem', { name: 'Retry' }).click();
  const action = page.getByRole('menuitem', { name: 'One' });
  await expect(action).toBeFocused();
  await expect(events).toHaveText('load open load ready');
  await action.press('Enter');
  await page.keyboard.press('Escape');
  await expect(events).toHaveText('load open load ready one close');
  expect(attempts).toBe(2);
});

test('switches sources in place and cancels work when disabled', async ({
  page,
}) => {
  const requests: Route[] = [];
  await page.route('**/async-items', (route) => {
    requests.push(route);
  });
  await page.goto('/?fixture');
  const menu = page.getByRole('menu');
  const trigger = page.getByRole('button', { name: 'Dynamic actions' });
  const switchSource = page.getByRole('button', { name: 'Switch source' });
  const events = page.getByTestId('async-events');
  await switchSource.click();
  await trigger.click();
  await expect(menu.getByText('Restore rows')).toBeVisible();

  // Change props without a pointer event outside the open menu.
  await switchSource.dispatchEvent('click');
  await expect.poll(() => requests.length).toBe(1);
  await switchSource.dispatchEvent('click');
  await requests[0]!.fulfill({ json: [] });
  await expect(events).toHaveText('open load aborted');
  await expect(menu.getByText('Restore rows')).toBeVisible();

  await switchSource.dispatchEvent('click');
  await expect.poll(() => requests.length).toBe(2);
  await page.getByText('Disable actions').dispatchEvent('click');
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeDisabled();
  await requests[1]!.fulfill({ json: [] });
  await expect(events).toHaveText('open load aborted load close aborted');
});
