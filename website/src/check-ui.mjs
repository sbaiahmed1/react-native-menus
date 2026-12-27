import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { npmVersion } from './npm-version.mjs';
import { chromium, expect } from '@playwright/test';

const version = npmVersion(
  readFileSync(new URL('../../README.md', import.meta.url), 'utf8')
);
const npmURL = `https://www.npmjs.com/package/react-native-menus/v/${version}`;
assert.ok(
  readFileSync(new URL('../llms.txt', import.meta.url), 'utf8').includes(npmURL)
);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: mobile ? 375 : 1288, height: 840 },
      hasTouch: mobile,
      isMobile: mobile,
      colorScheme: 'light',
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const route of ['', 'docs/', 'playground/']) {
      await page.goto(
        new URL('../' + route + 'index.html', import.meta.url).href
      );
      const npmLink = page
        .locator('footer')
        .getByRole('link', { name: `npm v${version}` });
      await expect(npmLink).toHaveAttribute('href', npmURL);
      if (route === '')
        await expect(page.locator('.availability a')).toHaveAttribute(
          'href',
          npmURL
        );
      const trigger = page.locator('.web-example [role=button]');
      await expect(trigger).toBeVisible();
      for (const dark of [true, false]) {
        await page.locator('#theme').click();
        await page
          .getByRole('link', { name: 'Docs', exact: true })
          .click({ trial: true });
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          ),
          0,
          route
        );
        // Outer page button styles must never override the embedded RN Web trigger.
        await expect(trigger).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(trigger).toHaveCSS('padding', '0px');
        await trigger.press('Enter');
        await expect(page.getByRole('menu')).toHaveCSS(
          'background-color',
          dark ? 'rgb(35, 36, 40)' : 'rgb(255, 255, 255)'
        );
        await page.getByTestId(dark ? 'name' : 'date').click();
        await expect(trigger).toContainText(dark ? /name/i : /date/i);
        if (!route && mobile) {
          await page
            .locator('.phone-picker button[data-phone="android"]')
            .tap();
          await expect(page.locator('.device.android')).toBeVisible();
          await expect(page.locator('.device.ios')).toBeHidden();
          await expect(
            page.locator('.android .choices button').first()
          ).toHaveCSS('height', '44px');
        }
        if (route === 'docs/' && mobile) {
          await page.locator('.toc-toggle').tap();
          await page.locator('#sections a[href="#quick-start"]').tap();
          await expect(page.locator('#sections')).toBeHidden();
          await expect(page.locator('#quick-start')).toBeInViewport();
        }
        if (route === 'playground/') {
          const sample = page.locator('.sample');
          await sample.focus();
          await expect(sample).toBeFocused();
          await page
            .getByRole('button', { name: 'Android', exact: true })
            .click();
          await expect(page.locator('.stage')).toHaveCSS('margin-top', '0px');
          await page.getByRole('button', { name: 'Web', exact: true }).click();
        }
      }
      if (route === 'playground/') {
        await page.getByRole('button', { name: 'Typeahead' }).click();
        await trigger.press('Enter');
        const feedback = page.locator('.feedback');
        await expect(feedback).toHaveText('Type “mar” to focus Marketing');
        await page.keyboard.type('mar');
        await expect(page.getByTestId('marketing')).toBeFocused();
        await expect(page.getByTestId('accounting')).toBeChecked();
        await page.keyboard.press('Escape');
        await page.locator('[name=searchable]').check();
        await expect(page.locator('.sample')).toContainText('searchable');
        // The default preview theme follows the site, even on a light OS.
        await page.locator('#theme').click();
        await trigger.click();
        await page.getByRole('menuitem', { name: 'Search' }).click();
        const search = page.getByRole('dialog', { name: 'Search' });
        const query = search.getByRole('textbox');
        await expect(query).toHaveCSS('color', 'rgb(245, 246, 250)');
        await query.fill('ket');
        await expect(search.getByTestId('market research')).toBeDisabled();
        await search.getByTestId('marketing').click();
        await expect(trigger).toContainText('Move to marketing');
        for (const platform of ['iOS', 'Android']) {
          await page
            .getByRole('button', { name: platform, exact: true })
            .click();
          const toggle = page.locator('[name=searchable]');
          await expect(toggle).toBeChecked();
          await expect(page.locator('.sample')).toContainText('searchable');
          await page
            .getByRole('menuitem', { name: 'Search', exact: true })
            .click();
          await expect(query).toHaveCSS('color', 'rgb(245, 246, 250)');
          await query.fill('ket');
          await expect(search.getByTestId('market research')).toBeDisabled();
          await expect(search.getByTestId('marketing')).toBeChecked();
          await search.getByTestId('marketing').click();
          await expect(search).toHaveCount(0);
          await expect(page.locator('.stage .trigger')).toBeFocused();
          await toggle.uncheck();
          await expect(page.locator('.sample')).not.toContainText('searchable');
          await toggle.check();
        }
        await page.locator('#theme').click();
        await page.locator('.stage .trigger').press('ArrowDown');
        await page.keyboard.type('mar');
        await expect(
          page.getByRole('menuitemradio', { name: 'Marketing' })
        ).toBeFocused();
        await page.locator('[name=androidDisplayMode]').selectOption('tooltip');
        await page.locator('.stage .trigger').press('ArrowDown');
        await page.keyboard.type('mar');
        await expect(
          page.getByRole('menuitemradio', { name: 'Marketing' })
        ).toBeFocused();
        await page.locator('.itemEdit summary').click();
        await page.locator('[name=editing]').selectOption('market research');
        await page.locator('.itemFields [name=disabled]').uncheck();
        await expect(feedback).toHaveText('Type a folder name to move focus');
        await page.locator('.stage .trigger').press('ArrowDown');
        await page.keyboard.type('mar');
        await expect(
          page.getByRole('menuitemradio', { name: 'Market Research' })
        ).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('ArrowUp');
        await page.keyboard.type('mar');
        await expect(
          page.getByRole('menuitemradio', { name: 'Marketing' })
        ).toBeFocused();
        await page
          .getByRole('button', { name: 'Single select', exact: true })
          .click();
        await page.locator('[name=androidDisplayMode]').selectOption('tooltip');
        await page.locator('.stage .trigger').press('ArrowDown');
        await page.keyboard.press('n');
        await expect(
          page.getByRole('menuitemradio', { name: 'Date' })
        ).toBeFocused();
        await page.getByRole('button', { name: 'Web', exact: true }).click();
        await page
          .getByRole('button', { name: 'Multi-select', exact: true })
          .click();
        await expect(page.locator('.sample')).toContainText('role: "radio"');
        await trigger.click();
        await expect(page.getByTestId('done')).toHaveRole('menuitem');
        await expect(page.getByTestId('pinned')).toHaveRole('menuitemcheckbox');
        await page.getByTestId('pinned').click();
        await expect(page.getByTestId('date')).toBeChecked();
        await page.getByTestId('name').click();
        await expect(page.getByTestId('name')).toHaveRole('menuitemradio');
        await expect(page.getByTestId('name')).toBeChecked();
        await expect(page.getByTestId('date')).not.toBeChecked();
        await expect(page.getByTestId('pinned')).not.toBeChecked();
        await page.getByTestId('done').click();
        await expect(trigger).toContainText('Filters (1)');
        await expect(page.locator('.sample')).toContainText(
          'setSortBy] = useState("name")'
        );
        for (const platform of ['iOS', 'Android']) {
          await page
            .getByRole('button', { name: platform, exact: true })
            .click();
          const pop = page.getByRole('menu', { name: 'Filters' });
          const date = pop.getByRole('menuitemradio', { name: 'Sort by date' });
          const name = pop.getByRole('menuitemradio', { name: 'Sort by name' });
          const done = pop.getByRole('menuitem', { name: 'Done' });
          const unread = pop.getByRole('menuitemcheckbox', { name: 'Unread' });
          await expect(unread).toBeChecked();
          await expect(name).toBeChecked();
          const marks = await pop
            .locator('[aria-checked=true] .mark')
            .evaluateAll((nodes) =>
              nodes.map((node) => node.getBoundingClientRect().x)
            );
          assert.equal(marks.length, 2);
          assert.equal(marks[0], marks[1]);
          await name.press('ArrowUp');
          await expect(date).toBeFocused();
          await page.locator('.stage').evaluate(async (stage) => {
            stage.style.width = '260px';
            await new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve))
            );
            stage.style.removeProperty('width');
          });
          await expect(date).toBeFocused();
          await page.keyboard.press('Space');
          await expect(name).not.toBeChecked();
          await expect(date).toBeChecked();
          await expect(unread).toBeChecked();
          await expect(done).not.toHaveAttribute('aria-checked');
          await page.keyboard.press('ArrowDown');
          await expect(name).toBeFocused();
          await page.keyboard.press('Enter');
          await page.keyboard.press('End');
          await expect(done).toBeFocused();
          await page.keyboard.press('Enter');
          await expect(pop).toBeHidden();
          const simulated = page.locator('.stage .trigger');
          await expect(simulated).toBeFocused();
          if (mobile) await simulated.tap();
          else await simulated.click();
          await expect(
            pop.getByRole('menuitemcheckbox', { name: 'Pinned' })
          ).toBeFocused();
          await page.keyboard.press('Tab');
          await expect(pop).toBeHidden();
          await expect(
            page.getByRole('button', { name: 'Copy code' })
          ).toBeFocused();
        }
        await page.getByRole('button', { name: 'Nested' }).click();
        await page.locator('.itemEdit summary').click();
        await page.locator('[name=editing]').selectOption('projects');
        const separator = page.locator('[name=separatorBefore]');
        await separator.check();
        await expect(
          page.getByRole('menuitem', { name: 'Projects' })
        ).toHaveCSS('border-top-width', '1px');
        await page.locator('[name=displayInline]').check();
        const projects = page.getByRole('group', { name: 'Projects' });
        await expect(projects).toHaveCSS('border-top-width', '1px');
        await separator.uncheck();
        await expect(projects).toHaveCSS('border-top-width', '0px');
        await page.getByRole('button', { name: 'Web', exact: true }).click();
        await page.getByRole('button', { name: 'Inline groups' }).click();
        await expect(page.locator('.sample')).toContainText(
          'displayInline: true'
        );
        await trigger.click();
        await expect(page.getByTestId('theme')).toHaveRole('group');
        await expect(page.getByTestId('system')).toBeFocused();
        await page.keyboard.press('Escape');
        await page
          .getByRole('button', { name: 'Android', exact: true })
          .click();
        await expect(
          page.getByRole('group', { name: 'Theme', exact: true })
        ).toBeVisible();
        await page.getByRole('button', { name: 'iOS', exact: true }).click();
        await page.locator('.fields [name=title]').fill('Display settings');
        const settings = page.getByRole('menu', { name: 'Display settings' });
        const theme = settings.getByRole('group', { name: 'Theme' });
        await expect(
          theme.getByRole('menuitemradio', { name: 'Light' })
        ).toBeChecked();
        await expect(settings.locator('.group[aria-hidden=true]')).toHaveCount(
          2
        );
        await page.locator('.itemEdit summary').click();
        await page.locator('[name=displayInline]').uncheck();
        await expect(
          settings.getByRole('menuitem', { name: 'Theme' })
        ).toHaveAttribute('aria-haspopup', 'menu');
        await page.locator('[name=iosDisplayInline]').check();
        await expect(theme).toBeVisible();
        await page
          .getByRole('button', { name: 'Android', exact: true })
          .click();
        await expect(
          settings.getByRole('menuitem', { name: 'Theme' })
        ).toBeVisible();
        await page.getByRole('button', { name: 'Web', exact: true }).click();
        await trigger.click();
        await expect(page.getByTestId('theme')).toHaveAttribute(
          'aria-haspopup',
          'menu'
        );
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'iOS', exact: true }).click();
        await page.locator('[name=editing]').selectOption('dark');
        await page.locator('[name=state]').selectOption('on');
        await expect(
          theme.getByRole('menuitemcheckbox', { checked: true })
        ).toHaveCount(2);
        await page.getByRole('button', { name: 'Web', exact: true }).click();
        await page.getByRole('button', { name: 'Tap & hold' }).click();
        await page.locator('[name=previewBody]').fill('Lunch at noon?');
        await expect(page.locator('.sample')).toContainText('Lunch at noon?');
        await expect(page.locator('.sample')).toContainText('onPrimaryPress');
        await trigger.click();
        await expect(page.locator('.feedback')).toContainText('Message opened');
        await trigger.click({ delay: 650 });
        await expect(page.getByRole('menu')).toHaveAccessibleDescription(
          /Lunch at noon/
        );
        await page.getByTestId('reply').click();
        await expect(page.locator('.feedback')).toContainText(
          'onMenuSelect · reply'
        );
        await page.locator('[name=activationMode]').selectOption('press');
        await expect(page.locator('.sample')).not.toContainText(
          'onPrimaryPress'
        );
        await trigger.click();
        await expect(page.getByTestId('reply')).toBeVisible();
        await page.keyboard.press('Escape');
        await page.locator('[name=activationMode]').selectOption('longPress');
        for (const name of ['iOS', 'Android']) {
          await page.getByRole('button', { name, exact: true }).click();
          const simulated = page.locator('.stage .trigger');
          await simulated.hover();
          const box = await simulated.boundingBox();
          assert.ok(box);
          await page.mouse.down();
          await page.mouse.move(
            box.x + box.width / 2 + 20,
            box.y + box.height / 2
          );
          await page.mouse.up();
          await expect(page.locator('.feedback')).toContainText('Tap to read');
          await simulated.click();
          await expect(page.locator('.feedback')).toContainText(
            'Message opened'
          );
          await simulated.click({ delay: 650 });
          await expect(page.locator('.messagePreview')).toContainText(
            'Lunch at noon?'
          );
          await expect(
            page.getByRole('menuitem', { name: 'Reply' })
          ).toBeFocused();
          await page.locator('.pop').getByText('Archive').click();
          await expect(page.locator('.feedback')).toContainText(
            'onMenuSelect · archive'
          );
          await simulated.press('Shift+F10');
          await expect(page.locator('.pop')).toBeVisible();
          await page.keyboard.press('Escape');
          await expect(simulated).toBeFocused();
          const disabled = page.locator('.fields [name=disabled]');
          await disabled.check();
          await disabled.uncheck();
          await expect(page.locator('.pop')).toBeHidden();
        }
        await page.getByRole('button', { name: 'Web', exact: true }).click();
        await page.getByRole('button', { name: 'People', exact: true }).click();
        await expect(page.locator('.sample')).toContainText(
          'iconShape: "circle"'
        );
        await trigger.click();
        await expect(page.getByRole('menu').locator('img')).toHaveCount(3);
        await page
          .getByRole('menuitem', { name: 'Search', exact: true })
          .click();
        await query.fill('renee');
        await expect(search.getByText('Renée')).toBeVisible();
        await query.fill('mobile');
        await expect(search.getByText('José')).toBeVisible();
        await query.fill('product');
        await search.getByText('Maya').click();
        await expect(trigger).toContainText('Maya');
        await page.route(
          'https://jsonplaceholder.typicode.com/users?*',
          (request) =>
            request.fulfill({
              json: [{ name: 'Ervin Howell', email: 'ervin@example.org' }],
            })
        );
        await page
          .getByRole('button', { name: 'Directory', exact: true })
          .click();
        await page.locator('[name=debounceMs]').fill('125');
        await expect(page.locator('.sample')).toContainText('debounceMs: 125');
        await expect(page.locator('.sample')).toContainText('isOpen={open}');
        await trigger.click();
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await page
          .getByRole('menuitem', { name: 'Search', exact: true })
          .click();
        await expect(query).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await page.getByRole('button', { name: 'Open from state' }).click();
        await page
          .getByRole('menuitem', { name: 'Search', exact: true })
          .click();
        await query.fill('e');
        await expect(
          search.getByText('Enter at least 2 characters')
        ).toBeVisible();
        await query.fill('ervin');
        await search.getByText('ervin@example.org').click();
        await expect(search).toHaveCount(0);
        await expect(trigger).toContainText('Ervin Howell');
        await trigger.click();
        await expect(page.getByRole('menu')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
      }
      console.log(
        route || 'home',
        mobile ? 'mobile' : 'desktop',
        'passed both themes'
      );
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
