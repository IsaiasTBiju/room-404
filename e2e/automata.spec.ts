import { expect, test } from '@playwright/test';

test.describe('automaton editor', () => {
  test('builds the ends-with-1 DFA using the transition table and verifies it', async ({ page }) => {
    await page.goto('./#/practice/c31?play=1');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Build a DFA');
    await page.getByRole('button', { name: 'State', exact: true }).click();
    await page.getByRole('button', { name: 'State', exact: true }).click();
    // q1 is the accepting state
    await page.getByRole('button', { name: /^State q1/ }).click();
    await page.getByRole('button', { name: 'Toggle accepting for selected state' }).click();
    await page.getByText('Transition table (type it instead of drawing)').click();
    await page.getByLabel('Add transition from q0 on 0').selectOption('q0');
    await page.getByLabel('Add transition from q0 on 1').selectOption('q1');
    await page.getByLabel('Add transition from q1 on 0').selectOption('q0');
    await page.getByLabel('Add transition from q1 on 1').selectOption('q1');
    await page.getByRole('button', { name: 'Check my machine' }).click();
    await expect(page.getByText('Verified against every possible string')).toBeVisible();
    await expect(page.getByLabel('Challenge complete')).toBeVisible();
  });

  test('rejects a wrong machine with a counterexample', async ({ page }) => {
    await page.goto('./#/practice/c31?play=1');
    await page.getByRole('button', { name: 'State', exact: true }).click();
    await page.getByRole('button', { name: 'Check my machine' }).click();
    await expect(
      page.getByText(/should (accept|reject)|Mark one state|accepts|rejects/).first(),
    ).toBeVisible();
    await expect(page.getByLabel('Challenge complete')).toHaveCount(0);
  });

  test('draws an arrow by dragging between states', async ({ page }) => {
    await page.goto('./#/practice/c31?play=1');
    await page.getByRole('button', { name: 'State', exact: true }).click();
    await page.getByRole('button', { name: 'State', exact: true }).click();
    const q1 = page.getByRole('button', { name: /^State q1/ });
    const dot = (await page.locator('.aconn-dot').first().boundingBox())!;
    const b = (await q1.boundingBox())!;
    // the connector dot sits just right of the first state's circle
    await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 - 8, b.y + b.height / 2, { steps: 10 });
    await page.mouse.up();
    await expect(page.locator('.aedge')).toHaveCount(1);
  });
});
