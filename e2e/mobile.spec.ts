import { expect, test } from '@playwright/test';

test.describe('mobile layouts', () => {
  test('landing and practice challenge remain usable on a phone viewport', async ({ page }) => {
    await page.goto('./#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto('./#/practice/c01?play=1');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(/loading (subsystem|workspace)/i)).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Workspace' }).getByRole('button').first()).toBeVisible();
  });

  test('facilitator join URL field is reachable', async ({ page }) => {
    await page.goto('./#/facilitator');
    await expect(page.locator('#join-url')).toBeVisible();
  });
});
