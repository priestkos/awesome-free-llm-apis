const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

let browser, page;
const errors = [];
before(async () => {
  assert.ok(process.env.CHROME_PATH);
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
  page = await browser.newPage({ reducedMotion: 'reduce' });
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => route.request().url().startsWith('file:') ? route.continue() : route.abort());
  await page.goto(pathToFileURL(resolve(process.env.TEST_PAGE || 'index.html')).href);
});
after(async () => {
  await browser?.close();
  assert.deepEqual(errors, []);
});

for (const [kind, id] of [['inference', 'provider-apis'], ['provider', 'inference-providers']]) {
  test(`navigate to hidden #${id}`, async () => {
    await page.fill('#search', '');
    const target = page.locator('#' + id);
    await page.click('button[data-filter="all"]');
    assert.ok(await target.isVisible());
    await page.click(`button[data-filter="${kind}"]`);
    assert.ok(await target.isHidden());
    await page.click(`.ztoc a[href="#${id}"]`);
    assert.equal(new URL(page.url()).hash, '#' + id);
    assert.ok(await target.isVisible());
    assert.equal(await page.locator('.is-on').getAttribute('data-filter'), 'all');
    const heading = await target.locator('h2').boundingBox();
    const bar = await page.locator('.bar').boundingBox();
    assert.ok(heading.y >= bar.y + bar.height - 1 && heading.y < page.viewportSize().height);
  });
}

test('skip preserves zero results; section link restores results even on repeated clicks', async () => {
  const total = await page.locator('.card').count();
  assert.ok(total >= 2);
  await page.fill('#search', 'no such provider xyz');
  assert.equal(await page.locator('.card:visible').count(), 0);
  await page.focus('.skip');
  await page.keyboard.press('Enter');
  assert.equal(new URL(page.url()).hash, '#directory');
  assert.equal(await page.locator('.card:visible').count(), 0);
  for (let i = 0; i < 2; i++) {
    await page.fill('#search', 'no such provider xyz');
    await page.click('.ztoc a[href="#provider-apis"]');
    assert.equal(await page.inputValue('#search'), '');
    assert.equal(await page.locator('.card:visible').count(), total);
  }
});
