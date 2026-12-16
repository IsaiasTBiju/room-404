import { expect, test } from '@playwright/test';

test.describe('facilitator experience', () => {
  test('generates a local QR code and shareable join URL', async ({ page }) => {
    await page.goto('./#/facilitator');
    await expect(page.getByRole('heading', { name: 'Facilitator dashboard' })).toBeVisible();
    const join = page.locator('#join-url');
    await expect(join).toHaveValue(/#\/join\?/);
    await expect(page.getByAltText(/QR code linking/i)).toBeVisible();
    await page.getByRole('button', { name: /Copy join URL/i }).click();
  });

  test('projector opens from the workshop query and shows a countdown', async ({ page }) => {
    await page.goto('./#/facilitator');
    const join = await page.locator('#join-url').inputValue();
    const q = join.split('?')[1]!;
    await page.goto(`./#/projector?${q}`);
    await expect(page.getByText('ROOM 404 · EXIT NOT FOUND')).toBeVisible();
    await expect(page.getByAltText(/QR code to join/i)).toBeVisible();
    await expect(page.getByText(/Remaining|Paused|Time up/)).toBeVisible();
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByText('Paused')).toBeVisible();
    await page.getByRole('button', { name: 'Resume' }).click();
    await page.getByRole('button', { name: 'Next theme' }).click();
    await expect(page.getByRole('heading', { name: 'Logic & binary' })).toBeVisible();
  });

  test('join page accepts the workshop URL and starts a game', async ({ page }) => {
    await page.goto('./#/facilitator');
    const join = await page.locator('#join-url').inputValue();
    const hash = join.includes('#') ? join.split('#')[1]! : '';
    await page.goto(`./#${hash}`);
    await expect(page.getByRole('heading', { name: /Join the workshop/i })).toBeVisible();
    await page.getByLabel(/nickname/i).fill('Team Binary');
    await page.getByRole('button', { name: /Join and enter the room/i }).click();
    await expect(page.getByRole('heading', { level: 1 }).or(page.getByLabel(/computer room/i))).toBeVisible();
  });
});
