import { expect, test } from '@playwright/test';

test('c01 teaches the AND concept before the puzzle', async ({ page }) => {
  await page.goto('./#/practice/c01');
  await expect(page.getByRole('heading', { name: 'Emergency Power' })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Learn the concept/i })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(/Meet the AND gate/i)).toBeVisible();
  await expect(page.getByText(/both inputs are 1/i)).toBeVisible();
  await page.getByRole('button', { name: /Start the puzzle/i }).click();
  await expect(page.getByRole('tab', { name: /Try the puzzle/i })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText(/Output is 1 only when both inputs are 1/i)).toBeVisible();
  await page.getByRole('button', { name: /Switch A/i }).click();
  await page.getByRole('button', { name: /Switch B/i }).click();
  await page.getByRole('button', { name: /Lock it in/i }).click();
  await expect(page.getByLabel('Challenge complete')).toBeVisible();
});
