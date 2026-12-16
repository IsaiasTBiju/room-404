import { expect, test } from '@playwright/test';

test.describe('automaton editor', () => {
  test('builds the ends-with-1 DFA using the transition table and verifies it', async ({ page }) => {
    await page.goto('./#/practice/c31?play=1');
    await expect(page.getByText(/Challenge 31 · Build a DFA/i)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/ends in 1/i);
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
    const dot = page.locator('.aconn-dot').first();
    await dot.scrollIntoViewIfNeeded();
    await q1.scrollIntoViewIfNeeded();
    await dot.dragTo(q1);
    await expect(page.locator('.aedge')).toHaveCount(1);
  });
});
