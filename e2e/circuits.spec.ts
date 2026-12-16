import { expect, test } from '@playwright/test';

test.describe('circuit editor', () => {
  test('builds NOT from NAND by clicking ports, and tests it', async ({ page }) => {
    await page.goto('./#/practice/c27?play=1');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Restricted Toolbox');
    await page.getByRole('button', { name: 'NAND', exact: true }).click();
    await page.getByRole('button', { name: 'Switch A output' }).click();
    await page.getByRole('button', { name: 'NAND gate input 1' }).click();
    await page.getByRole('button', { name: 'Switch A output' }).click();
    await page.getByRole('button', { name: 'NAND gate input 2' }).click();
    await page.getByRole('button', { name: 'NAND gate output' }).click();
    await page.getByRole('button', { name: 'Bulb Q input 1' }).click();
    await page.getByRole('button', { name: 'Test the circuit' }).click();
    await expect(page.getByText('All 2 input combinations pass')).toBeVisible();
    await expect(page.getByLabel('Challenge complete')).toBeVisible();
  });

  test('reports a counterexample for an incomplete circuit', async ({ page }) => {
    await page.goto('./#/practice/c27?play=1');
    await page.getByRole('button', { name: 'NAND', exact: true }).click();
    await page.getByRole('button', { name: 'Test the circuit' }).click();
    await expect(
      page
        .getByRole('status')
        .filter({ hasText: /Missing|connect|wrong/i })
        .first(),
    ).toBeVisible();
    await expect(page.getByLabel('Challenge complete')).toHaveCount(0);
  });

  test('drag wiring works with the pointer', async ({ page }) => {
    await page.goto('./#/practice/c27?play=1');
    await page.getByRole('button', { name: 'NAND', exact: true }).click();
    const from = page.getByRole('button', { name: 'Switch A output' });
    const to = page.getByRole('button', { name: 'NAND gate input 1' });
    const a = (await from.boundingBox())!;
    const b = (await to.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 - 20, b.y + b.height / 2, { steps: 8 });
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator('.wire')).toHaveCount(1);
  });

  test('undo removes the last change', async ({ page }) => {
    await page.goto('./#/practice/c27?play=1');
    await page.getByRole('button', { name: 'NAND', exact: true }).click();
    await expect(page.getByRole('group', { name: /NAND gate/ })).toHaveCount(1);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('group', { name: /NAND gate/ })).toHaveCount(0);
  });
});
