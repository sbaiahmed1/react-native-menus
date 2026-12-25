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
        await page.getByRole('button', { name: 'Tap & hold' }).click();
        await expect(page.locator('.sample')).toContainText('onPrimaryPress');
        await trigger.click();
        await expect(page.locator('.feedback')).toContainText('Message opened');
        await trigger.click({ delay: 650 });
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
