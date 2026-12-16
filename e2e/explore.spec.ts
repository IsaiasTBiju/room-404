import { expect, test } from '@playwright/test';

test('landing → concepts → first challenge', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.getByRole('heading', { name: /ROOM/i })).toBeVisible();
  await expect(page.getByText(/You wake up inside a computer/i)).toBeVisible();
  await page.getByRole('button', { name: /Play the game/i }).click();

  await expect(page.getByText(/Act 1 of 5/i)).toBeVisible();
  await expect(page.getByRole('heading', { name: /What is a logic gate/i })).toBeVisible();

  const next = page.getByRole('button', { name: /Next idea/i });
  while (await next.isVisible().catch(() => false)) {
    await next.click();
  }
  await page.getByRole('button', { name: /Start challenges/i }).click();

  await expect(page.getByText(/01 · Emergency Power/i)).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/emergency power/i);
  await expect(page.getByText(/AND gate/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Switch A/i }).click();
  await page.getByRole('button', { name: /Switch B/i }).click();
  await page.getByRole('button', { name: /^Done$/i }).click();
  await expect(page.getByLabel('Challenge complete')).toBeVisible();
});

test('skip concepts marks intro done', async ({ page }) => {
  await page.goto('./#/');
  await page.getByRole('button', { name: /Play the game/i }).click();
  await expect(page.getByText(/Act 1 of 5/i)).toBeVisible();
  await page.getByRole('button', { name: /Skip concepts/i }).click();
  await expect(page).toHaveURL(/#\/play\/?$/);
  await page.getByRole('link', { name: /^Continue/i }).click();
  await expect(page).toHaveURL(/#\/play\/c01/);
  await expect(page.getByText(/01 · Emergency Power/i)).toBeVisible();
});
