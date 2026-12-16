import { expect, test } from '@playwright/test';

/** Smoke test: every one of the 50 challenges mounts its real runner without runtime errors. */
test('all 50 challenges render a working workspace', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  for (let n = 1; n <= 50; n++) {
    const id = `c${String(n).padStart(2, '0')}`;
    await page.goto(`./#/practice/${id}?play=1`);
    await expect(page.getByRole('heading', { level: 1 }), id).toBeVisible();
    const ws = page.getByRole('region', { name: 'Workspace' });
    await expect(ws, id).toBeVisible();
    // Page Suspense ("loading subsystem…") and Runner Suspense ("loading workspace…")
    // both have to clear before the engine UI is present — especially under parallel load.
    await expect(page.getByText(/loading (subsystem|workspace)/i), id).toHaveCount(0);
    await expect(ws.getByText('Placeholder'), id).toHaveCount(0);
    await expect(ws.getByRole('button').first(), `${id} has controls`).toBeVisible();
  }
  expect(errors).toEqual([]);
});
