import { expect, test } from '@playwright/test';

test('landing → concepts → first challenge', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.getByRole('heading', { name: /ROOM/i })).toBeVisible();
  await expect(page.getByText(/You wake up inside a computer/i)).toBeVisible();
  await page.getByRole('button', { name: /Play the game/i }).click();

  await expect(page.getByText(/Act 1 of 5/i)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Logic gates' })).toBeVisible();

  // Walk through Act 1 concept cards one by one.
  const next = page.getByRole('button', { name: /Next concept/i });
  while (await next.isVisible().catch(() => false)) {
    await next.click();
  }
  await page.getByRole('button', { name: /Start challenges/i }).click();

  await expect(page.getByRole('heading', { name: 'Emergency Power' })).toBeVisible();
  await expect(page.getByText(/Output is 1 only when both inputs are 1/i)).toBeVisible();
  await page.getByRole('button', { name: /Switch A/i }).click();
  await page.getByRole('button', { name: /Switch B/i }).click();
  await page.getByRole('button', { name: /Lock it in/i }).click();
  await expect(page.getByLabel('Challenge complete')).toBeVisible();
});
