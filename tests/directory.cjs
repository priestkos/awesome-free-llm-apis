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
  await page.addInitScript(() => {
    window.writes = [];
    Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(url) {
        window.writes.push(url);
        if (window.deny) throw Error('denied');
      }
    }});
    document.execCommand = command => {
      window.fallbackCommand = command;
      return window.allowFallback;
    };
  });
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

test('provider-name search keeps matching cards and the glossary visible', async () => {
  const name = await page.locator('.pname').first().textContent();
  await page.fill('#search', ` ${name.toUpperCase()} `);
  const names = await page.locator('.pname:visible').allTextContents();
  assert.ok(names.includes(name));
  assert.ok(names.every(n => n.toLowerCase().includes(name.toLowerCase())));
  assert.ok(await page.locator('#glossary').isVisible());
  await page.fill('#search', '');
});

async function openFirstUrl() {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.fill('#search', '');
  await page.click('.js-filter[data-filter="all"]');
  await page.click('.js-expand');
  return page.locator('.urlbox').first();
}

test('two quick copies restore the original label', async () => {
  const box = await openFirstUrl();
  const button = box.locator('.copy');
  const url = await box.locator('code').textContent();
  await button.click();
  await page.waitForTimeout(150);
  await button.click();
  assert.deepEqual(await page.evaluate(() => window.writes), [url, url]);
  assert.equal(await button.textContent(), 'copied');
  await page.waitForTimeout(1600);
  assert.equal(await button.textContent(), 'copy');
});

test('denied clipboard and failed fallback announce failure and select the URL', async () => {
  const box = await openFirstUrl();
  await page.evaluate(() => { window.deny = true; window.allowFallback = false; });
  await box.locator('.copy').click();
  assert.equal(await page.evaluate(() => window.fallbackCommand), 'copy');
  assert.match(await box.innerText(), /copy failed/i);
  assert.ok(await box.getByRole('status').isVisible());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  assert.equal(await page.evaluate(() => getSelection().toString()), await box.locator('code').textContent());
  await page.evaluate(() => { window.allowFallback = true; });
  await box.locator('.copy').click();
  assert.equal(await box.locator('.copy').textContent(), 'copied');
  assert.doesNotMatch(await box.innerText(), /copy failed/i);
});
