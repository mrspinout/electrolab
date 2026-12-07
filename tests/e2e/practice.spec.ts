import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const fixture = '/tests/e2e/fixture.html';

async function circuitTask(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Schaltungsberechnungen', exact: false }).click();
  await page.getByLabel('Schaltung', { exact: true }).selectOption('series-parallel-3');
}
async function expectReset(page: Page): Promise<void> {
  await expect(page.getByRole('status')).toBeEmpty();
  await expect(page.locator('#solution')).toBeHidden();
  await expect(page.locator('#solution')).toBeEmpty();
  await expect(page.locator('[data-action="solution"]')).toHaveAttribute('aria-expanded', 'false');
  const input = page.getByRole('textbox');
  if (await input.count()) await expect(input).toHaveValue('');
  else await expect(page.getByRole('radio', { checked: true })).toHaveCount(0);
}

test('normal entry point loads the application', async ({ page, browser }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('ElectroLab – Elektrotechnik üben');
  await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty();
  await expect(page.getByRole('radio')).toHaveCount(4);
  console.info(`Browser regression: ${browser.browserType().name()} ${browser.version()}`);
});

test('choice answers support invalid, incorrect, correct, explanation and a fresh task', async ({ page }) => {
  await page.goto(fixture);
  await expectReset(page);
  await page.getByRole('button', { name: 'Antwort prüfen', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Eine Angabe fehlt.');
  const wrong = page.getByRole('radio', { name: 'Nur am kleinsten Widerstand liegt die volle Quellenspannung an.', exact: true });
  await wrong.focus();
  await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Antwort prüfen', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Noch nicht richtig.');
  await page.getByRole('radio', { name: 'An allen Widerständen liegt die Quellenspannung an.', exact: true }).check();
  await expect(page.getByRole('status')).toBeEmpty();
  await page.getByRole('button', { name: 'Antwort prüfen', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Ihre Antwort stimmt.');
  await expect(page.locator('#solution')).toBeEmpty();
  await page.getByRole('button', { name: 'Erklärung anzeigen', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Erklärung', exact: true })).toContainText('denselben zwei Knoten');
  await page.getByRole('button', { name: 'Neue Aufgabe', exact: false }).click();
  await expectReset(page);
});

test('numeric answers accept decimal comma and Enter, allow retry and reset', async ({ page }) => {
  await page.goto(fixture);
  await page.getByRole('button', { name: 'Grundberechnungen', exact: false }).click();
  // Known exercise: P = 48 W, U = 12 V, requested I = 4 A.
  await expect(page.locator('.givens')).toContainText('48 W');
  await expect(page.locator('.givens')).toContainText('12 V');
  const input = page.getByRole('textbox');
  await input.press('Enter');
  await expect(page.getByRole('status')).toContainText('Eine Angabe fehlt.');
  await input.fill('-1');
  await page.getByRole('button', { name: 'Antwort prüfen', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Noch nicht richtig.');
  await input.fill('4,0');
  await expect(page.getByRole('status')).toBeEmpty();
  await input.press('Enter');
  await expect(page.getByRole('status')).toContainText('Ihre Antwort stimmt.');
  await page.getByRole('button', { name: 'Lösungsweg anzeigen', exact: true }).click();
  await expect(page.locator('#solution')).toContainText('4 A');
  await page.getByRole('button', { name: 'Neue Aufgabe', exact: false }).click();
  await expectReset(page);
});

test('profile, topology and category changes reset the complete task status', async ({ page }) => {
  await page.goto(fixture);
  await circuitTask(page);
  await page.getByRole('textbox').fill('-1');
  await page.getByRole('button', { name: 'Antwort prüfen', exact: true }).click();
  await page.getByRole('button', { name: 'Lösungsweg anzeigen', exact: true }).click();
  await expect(page.locator('.solution-step')).toHaveCount(1);
  await page.getByLabel('Übungsprofil').selectOption('analysis');
  await expectReset(page);
  await expect(page.getByLabel('Übungsprofil')).toBeFocused();
  await expect(page.locator('.givens')).toHaveCount(0);
  // Same number case without helpers: 1 Ω + (2 Ω || 2 Ω), 6 V; P3 = 4.5 W.
  await page.getByRole('textbox').fill('4,5');
  await page.getByRole('textbox').press('Enter');
  await expect(page.getByRole('status')).toContainText('Ihre Antwort stimmt.');
  await page.getByRole('button', { name: 'Lösungsweg anzeigen', exact: true }).click();
  await expect(page.locator('.solution-step')).toHaveCount(9);
  await expect(page.locator('.solution-step h3')).toHaveText(Array.from({ length: 9 }, (_, i) => `Schritt ${i + 1}`));
  await page.getByLabel('Schaltung', { exact: true }).selectOption('parallel-series-3');
  await expectReset(page);
  await page.getByRole('textbox').fill('-1');
  await page.getByRole('button', { name: 'Antwort prüfen', exact: true }).click();
  await page.getByRole('button', { name: 'Lösungsweg anzeigen', exact: true }).click();
  await page.getByRole('button', { name: 'Grundwissen', exact: false }).click();
  await expectReset(page);
  await expect(page.getByRole('radio')).toHaveCount(4);
});

test('long solution spans the workspace without moving the diagram or answer panel', async ({ page }, testInfo) => {
  await page.goto(fixture);
  await circuitTask(page);
  await page.getByLabel('Übungsprofil').selectOption('analysis');
  const trigger = page.locator('[data-action="solution"]');
  await trigger.scrollIntoViewIfNeeded();
  const before = await page.locator('.answer-panel').boundingBox();
  const diagramBefore = await page.locator('.circuit-figure').boundingBox();
  await trigger.focus();
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Space');
  await expect(page.getByRole('region', { name: 'Lösungsweg', exact: true })).toBeVisible();
  const solution = await page.locator('#solution').boundingBox();
  const workspace = await page.locator('.task-workspace').boundingBox();
  expect(solution!.y).toBeGreaterThanOrEqual(workspace!.y + workspace!.height - 1);
  expect(solution!.width).toBeGreaterThan(before!.width * 2);
  expect(await page.locator('.answer-panel').boundingBox()).toEqual(before);
  expect(await page.locator('.circuit-figure').boundingBox()).toEqual(diagramBefore);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  await expect(trigger).toBeFocused();
  await page.locator('.task-card').screenshot({ path: testInfo.outputPath('desktop-solution.png') });
});

for (const width of [320, 390]) {
  test(`mobile ${width}px: intact labels, contained diagram, native arrow scrolling and tab order`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(fixture);
    for (const label of await page.locator('.category-button > span').all()) {
      const dimensions = await label.evaluate((element) => {
        const range = document.createRange(); range.selectNodeContents(element);
        return { lines: range.getClientRects().length, width: element.clientWidth, contentWidth: element.scrollWidth };
      });
      expect(dimensions.lines).toBe(1);
      expect(dimensions.contentWidth).toBeLessThanOrEqual(dimensions.width);
    }
    await circuitTask(page);
    await page.getByLabel('Übungsprofil').selectOption('analysis');
    await page.getByLabel('Schaltung', { exact: true }).selectOption('parallel-4');
    const diagram = page.getByRole('region', { name: 'Schaltbild', exact: true });
    await expect(diagram).toHaveAccessibleDescription(/Links- und Rechtspfeil/);
    await page.getByLabel('Übungsprofil').focus();
    await page.keyboard.press('Tab');
    await expect(diagram).toBeFocused();
    expect(await diagram.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    expect((await page.locator('.circuit-svg').boundingBox())!.width).toBeGreaterThanOrEqual(712);
    const before = await diagram.evaluate((element) => element.scrollLeft);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => diagram.evaluate((element) => element.scrollLeft)).toBeGreaterThan(before);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => diagram.evaluate((element) => element.scrollLeft)).toBeLessThanOrEqual(before);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Antwort prüfen', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Lösungsweg anzeigen', exact: true })).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.locator('#solution')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: testInfo.outputPath(`mobile-${width}.png`), fullPage: true });
  });
}

test('all nine layout templates render in the browser gallery', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('/tests/renderer/gallery.html');
  await expect(page.locator('figure svg')).toHaveCount(9);
  await expect(page.locator('figure .voltage-source')).toHaveCount(9);
  await page.screenshot({ path: testInfo.outputPath('all-topologies.png'), fullPage: true });
});
