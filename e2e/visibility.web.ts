import { expect, test } from '@playwright/test';

test('switching a visible uncontrolled menu to closed dismisses it', async ({
  page,
}) => {
  await page.goto('/?fixture#uncontrolled');
  await page.getByRole('button', { name: 'Controlled actions' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.getByText('Control visibility').dispatchEvent('click');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.getByTestId('visibility-events')).toHaveText(
    'show opened closed'
  );
});

test('a trigger that ignored an open command can be opened later', async ({
  page,
}) => {
  await page.goto('/?fixture');
  const trigger = page.getByRole('button', { name: 'Controlled actions' });
  const toggle = page.getByText('Toggle state');
  // Simulate a host that cannot present yet and sends no event.
  await trigger.evaluate((node) => node.setAttribute('aria-disabled', 'true'));
  await toggle.click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await toggle.click();
  await trigger.evaluate((node) => node.setAttribute('aria-disabled', 'false'));
  await toggle.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.getByTestId('visibility-events')).toHaveText('opened');
});

test('the external Hide actions control dismisses only once', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 910 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Show actions' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.getByRole('button', { name: 'Hide actions' }).click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.getByTestId('menu-status')).toHaveText(
    'Opened 1 · Closed 1 · Selected None'
  );
});

test('initial state, external toggles, keyboard, selection and dismissal share one session each', async ({
  page,
}) => {
  await page.goto('/?fixture#initiallyOpen');
  const menu = page.getByRole('menu');
  const trigger = page.getByRole('button', { name: 'Controlled actions' });
  const events = page.getByTestId('visibility-events');
  await expect(menu).toBeVisible();
  await expect(events).toHaveText('opened');
  await page.getByText('Toggle state').dispatchEvent('click');
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(events).toHaveText('opened closed');
  await trigger.press('ArrowUp');
  await expect(page.getByTestId('task')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(events).toHaveText(
    'opened closed show opened picked hide closed'
  );
  await expect(menu).toHaveCount(0);
  await page.getByText('Toggle state').click();
  await expect(menu).toBeVisible();
  await expect(
    page.getByRole('menuitem', { name: 'Search', exact: true })
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(events).toHaveText(
    'opened closed show opened picked hide closed opened hide closed'
  );
  await expect(trigger).toBeFocused();
});

test('controlled refs close search without opening a second session', async ({
  page,
}) => {
  await page.goto('/?fixture');
  const events = page.getByTestId('visibility-events');
  await page.getByText('Request open').click();
  await page.getByRole('menuitem', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('textbox')).toBeVisible();
  await expect(events).toHaveText('show opened');
  await page.getByText('Request close').dispatchEvent('click');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(events).toHaveText('show opened hide closed');
  await page.getByText('Request open').click();
  await page.getByRole('menuitem', { name: 'Search', exact: true }).click();
  await page.getByRole('textbox').fill('task');
  await page.getByText('New task').click();
  await expect(events).toHaveText(
    'show opened hide closed show opened picked hide closed'
  );
});
test('rejecting dismissal keeps the same menu and preserves the search query', async ({
  page,
}) => {
  await page.goto('/?fixture#initiallyOpen');
  const search = page.getByRole('menuitem', { name: 'Search', exact: true });
  const events = page.getByTestId('visibility-events');
  await expect(search).toBeFocused();
  await page.getByText('Lock state').dispatchEvent('click');
  await search.press('Escape');
  await expect(events).toHaveText('opened hide');
  await expect(search).toBeFocused();
  await search.press('Enter');
  const input = page.getByRole('textbox');
  await input.fill('task');
  await input.press('Escape');
  await expect(events).toHaveText('opened hide hide');
  await expect(input).toHaveValue('task');
  await page.getByText('Toggle state').dispatchEvent('click');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(events).toHaveText('opened hide hide closed');
});

test('a batched open and close request leaves the trigger closed', async ({
  page,
}) => {
  await page.goto('/?fixture');
  await page.getByText('Toggle twice').click();
  await expect(page.getByTestId('visibility-events')).toHaveText('show hide');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.getByText('Request open').click();
  await expect(page.getByTestId('visibility-events')).toHaveText(
    'show hide show opened'
  );
});

test('disabled and rejected requests do not create phantom sessions', async ({
  page,
}) => {
  await page.goto('/?fixture');
  const trigger = page.getByRole('button', { name: 'Controlled actions' });
  const events = page.getByTestId('visibility-events');
  await page.getByText('Lock state').click();
  await trigger.click();
  await expect(events).toHaveText('show');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.getByText('Lock state').click();
  await page.getByText('Toggle availability').click();
  await page.getByText('Request open').click();
  await expect(events).toHaveText('show');
  await page.getByText('Toggle state').click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.getByText('Toggle availability').click();
  await expect(events).toHaveText('show opened');
  await page.getByText('Toggle availability').dispatchEvent('click');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(events).toHaveText('show opened hide closed');
});
