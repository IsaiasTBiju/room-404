import { type Page, expect, test } from '@playwright/test';
import { DIGITS } from '../src/engines/pixels/glyphs';

/**
 * These tests drive the real UI like a student would. They read the puzzle from the page (never from
 * the source), solve it independently, then use the controls.
 */

async function open(page: Page, id: string) {
  await page.goto(`./#/practice/${id}?play=1`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('loading subsystem')).toHaveCount(0);
}

const complete = (page: Page) => expect(page.getByLabel('Challenge complete')).toBeVisible();

test.describe('binary challenges', () => {
  test('c04 sets the register to the target', async ({ page }) => {
    await open(page, 'c04');
    const target = Number((await page.locator('.register-box .register-value').first().textContent())!.trim());
    for (const w of [8, 4, 2, 1]) {
      if (target & w) await page.getByRole('button', { name: new RegExp(`weight ${w}, currently 0`) }).click();
    }
    await page.getByRole('button', { name: 'Lock in the register' }).click();
    await complete(page);
  });

  test('c04 reports a wrong register value without completing', async ({ page }) => {
    await open(page, 'c04');
    await page.getByRole('button', { name: 'Lock in the register' }).click();
    await expect(page.getByText(/The register shows 0/)).toBeVisible();
    await expect(page.getByLabel('Challenge complete')).toHaveCount(0);
  });

  test('c12 converts between decimal and binary', async ({ page }) => {
    await open(page, 'c12');
    for (let round = 0; round < 3; round++) {
      const prompt = await page.getByRole('region', { name: 'Workspace' }).locator('.stack > p').first().textContent();
      if (prompt!.startsWith('Convert')) {
        const value = Number(await page.locator('.stack > p strong').first().textContent());
        for (let i = 0; i < 8; i++) {
          const w = 128 >> i;
          if (value & w) await page.getByRole('button', { name: new RegExp(`weight ${w}, currently 0`) }).click();
        }
      } else {
        const bits = (await page.locator('[aria-label="Binary number"] .bit-fixed').allTextContents()).join('');
        await page.getByLabel('Decimal value').fill(String(parseInt(bits, 2)));
      }
      await page.getByRole('button', { name: 'Check', exact: true }).click();
    }
    await complete(page);
  });

  test('c28 adds two 4-bit numbers with carries', async ({ page }) => {
    await open(page, 'c28');
    const cells = await page.locator('.add-grid > div.add-cell:not(.add-cell--fixed):not(.add-cell--weight)').allTextContents();
    expect(cells).toHaveLength(8);
    const aBits = cells.slice(0, 4).map(Number);
    const bBits = cells.slice(4, 8).map(Number);
    const sum = ((parseInt(aBits.join(''), 2) + parseInt(bBits.join(''), 2)) & 15).toString(2).padStart(4, '0');
    const weights = [8, 4, 2, 1];
    // the carry written above column j is the carry produced by column j+1
    const produced = [0, 0, 0, 0];
    let c = 0;
    for (let col = 3; col >= 0; col--) {
      const t = aBits[col]! + bBits[col]! + c;
      produced[col] = Math.floor(t / 2);
      c = produced[col]!;
    }
    for (let col = 0; col < 3; col++) {
      if (produced[col + 1]) await page.getByRole('button', { name: new RegExp(`Carry into the ${weights[col]}s column`) }).click();
    }
    for (let col = 0; col < 4; col++) {
      if (sum[col] === '1') await page.getByRole('button', { name: new RegExp(`Sum digit in the ${weights[col]}s column`) }).click();
    }
    await page.getByRole('button', { name: 'Check my addition' }).click();
    await complete(page);
  });

  test('c35 decodes ASCII bytes', async ({ page }) => {
    await open(page, 'c35');
    const bytes = await page.locator('.byte-list li').allTextContents();
    const message = bytes.map((b) => String.fromCharCode(parseInt(b.trim(), 2))).join('');
    await page.getByLabel('Decoded message').fill(message);
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await complete(page);
  });

  test('c45 predicts overflow', async ({ page }) => {
    await open(page, 'c45');
    for (let round = 0; round < 3; round++) {
      const nums = (await page.getByRole('region', { name: 'Workspace' }).locator('.stack > p').nth(0).locator('strong').allTextContents()).map((s) => parseInt(s, 2));
      const [a, b] = nums as [number, number];
      const stored = (a + b) & 15;
      for (let i = 0; i < 4; i++) {
        const w = 8 >> i;
        if (stored & w) await page.getByRole('button', { name: new RegExp(`weight ${w}, currently 0`) }).click();
      }
      await page.getByRole('button', { name: a + b > 15 ? 'Yes' : 'No', exact: true }).click();
      await page.getByRole('button', { name: 'Check', exact: true }).click();
    }
    await complete(page);
  });
});

test.describe('pixel and colour challenges', () => {
  test('c05 repaints the backup picture', async ({ page }) => {
    await open(page, 'c05');
    const lit = await page.locator('.pixel-grid--static .px').evaluateAll((els) => els.map((e, i) => (e.classList.contains('px--on') ? i : -1)).filter((i) => i >= 0));
    const size = 4;
    for (const i of lit) await page.getByRole('button', { name: `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}: dark` }).click();
    await page.getByRole('button', { name: 'Check picture' }).click();
    await complete(page);
  });

  test('c05 outlines differences when the picture is wrong', async ({ page }) => {
    await open(page, 'c05');
    await page.getByRole('button', { name: 'Check picture' }).click();
    await expect(page.getByText(/pixels? (is|are) different/)).toBeVisible();
    await expect(page.locator('.px--bad').first()).toBeVisible();
  });

  test('c05 painting by dragging lights several pixels and the binary readout follows', async ({ page }) => {
    await open(page, 'c05');
    const first = (await page.getByRole('button', { name: 'Row 1, column 1: dark' }).boundingBox())!;
    const last = (await page.getByRole('button', { name: 'Row 1, column 4: dark' }).boundingBox())!;
    await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2);
    await page.mouse.down();
    await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2, { steps: 10 });
    await page.mouse.up();
    await expect(page.getByRole('list', { name: 'Binary rows' }).getByRole('listitem').first()).toHaveText('1111');
  });

  test('c05 pixels can be toggled from the keyboard', async ({ page }) => {
    await open(page, 'c05');
    await page.getByRole('button', { name: 'Row 2, column 2: dark' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Row 2, column 2: lit' })).toBeVisible();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Row 2, column 2: dark' })).toBeVisible();
  });

  test('c36 rebuilds the image from binary rows and reads the digit', async ({ page }) => {
    await open(page, 'c36');
    const rows = await page.locator('[aria-label="Stored image rows"] li').allTextContents();
    expect(rows).toHaveLength(8);
    for (let y = 0; y < 8; y++) await page.getByLabel(`Row ${y + 1} bits`).fill(rows[y]!);
    const digit = Object.entries(DIGITS).find(([, g]) => g.map((r) => [...r].map((c) => (c === '#' ? '1' : '0')).join('')).join() === rows.join())![0];
    await page.getByLabel('Digit shown by the picture').fill(digit);
    await page.getByRole('button', { name: 'Check image and digit' }).click();
    await complete(page);
  });

  test('c21 mixes colours', async ({ page }) => {
    await open(page, 'c21');
    const set = async (r: number, g: number, b: number) => {
      await page.getByLabel('Red value').fill(String(r));
      await page.getByLabel('Green value').fill(String(g));
      await page.getByLabel('Blue value').fill(String(b));
    };
    const named: Record<string, [number, number, number]> = { yellow: [255, 255, 0], cyan: [0, 255, 255], magenta: [255, 0, 255], white: [255, 255, 255] };
    for (let round = 0; round < 3; round++) {
      const text = (await page.getByRole('region', { name: 'Workspace' }).locator('.stack > p').first().textContent())!;
      if (text.startsWith('Set the controls')) {
        const m = text.match(/R (\d+), G (\d+), B (\d+)/)!;
        await set(Number(m[1]), Number(m[2]), Number(m[3]));
      } else if (text.startsWith('Mix')) {
        const name = text.match(/colour (\w+)/)![1]!;
        await set(...named[name]!);
      } else {
        const bg = await page.locator('[aria-label^="Target colour"]').evaluate((e) => (e as unknown as { style: { backgroundColor: string } }).style.backgroundColor);
        const [r, g, b] = bg.match(/\d+/g)!.map(Number) as [number, number, number];
        await set(r, g, b);
      }
      await page.getByRole('button', { name: 'Check colour' }).click();
    }
    await complete(page);
  });

  test('c46 decodes binary channels', async ({ page }) => {
    await open(page, 'c46');
    const [r, g, b] = (await page.locator('.rgb-bits dd').allTextContents()).map((s) => parseInt(s, 2));
    await page.getByLabel('Red value').fill(String(r));
    await page.getByLabel('Green value').fill(String(g));
    await page.getByLabel('Blue value').fill(String(b));
    await page.getByRole('button', { name: 'Check colour' }).click();
    await complete(page);
  });
});

test.describe('binary search', () => {
  test('c08 is solved with the guided middle record', async ({ page }) => {
    await open(page, 'c08');
    for (let i = 0; i < 6; i++) {
      if (await page.getByLabel('Challenge complete').isVisible()) break;
      await page.locator('.record--mid').click();
    }
    await complete(page);
  });

  test('c22 solves 100 records within 7 guesses by halving', async ({ page }) => {
    await open(page, 'c22');
    for (let i = 0; i < 7; i++) {
      if (await page.getByLabel('Challenge complete').isVisible()) break;
      const range = (await page.locator('.interval-labels span').nth(1).textContent())!.match(/(\d+) to (\d+)/)!;
      const mid = Math.floor((Number(range[1]) + Number(range[2])) / 2);
      await page.getByRole('button', { name: new RegExp(`^Record ${mid}(,|$)`) }).click();
    }
    await complete(page);
  });

  test('c22 fails after seven poor guesses and offers a new hidden record', async ({ page }) => {
    await open(page, 'c22');
    for (let i = 0; i < 7; i++) {
      if (!(await page.getByText('Out of guesses').isVisible())) {
        const lo = Number((await page.locator('.interval-labels span').nth(1).textContent())!.match(/(\d+) to/)![1]);
        await page.getByRole('button', { name: new RegExp(`^Record ${lo}(,|$)`) }).click();
      }
    }
    await expect(page.getByText(/Out of guesses/)).toBeVisible();
    await expect(page.getByLabel('Challenge complete')).toHaveCount(0);
    await page.getByRole('button', { name: /new hidden record/ }).click();
    await expect(page.getByText('Out of guesses')).toHaveCount(0);
  });

  test('c37 handles a million records with the number box', async ({ page }) => {
    await open(page, 'c37');
    for (let i = 0; i < 20; i++) {
      if (await page.getByLabel('Challenge complete').isVisible()) break;
      const range = (await page.locator('.interval-labels span').nth(1).textContent())!.replace(/,/g, '').match(/(\d+) to (\d+)/)!;
      const mid = Math.floor((Number(range[1]) + Number(range[2])) / 2);
      await page.getByLabel('Record number').fill(String(mid));
      await page.getByRole('button', { name: 'Guess' }).click();
    }
    await complete(page);
  });
});

/* ------------------------------------------------------------------ graphs */

interface ReadGraph {
  nodes: { label: string; role: 'start' | 'end' | 'mid' }[];
  edges: { a: string; b: string; w: number; failed: boolean }[];
  directed: boolean;
  weighted: boolean;
}

async function readGraph(page: Page): Promise<ReadGraph> {
  return page.locator('svg.graph-view').evaluate((svg) => {
    const nodes = [...svg.querySelectorAll('[data-node]')].map((n) => {
      const label = n.getAttribute('aria-label')!;
      return {
        label: label.match(/^Computer (\w)/)![1]!,
        role: (label.includes(', start') ? 'start' : label.includes('destination') ? 'end' : 'mid') as 'start' | 'end' | 'mid',
      };
    });
    const edges = [...svg.querySelectorAll('.gedge')].map((e) => {
      const t = e.querySelector('title')!.textContent!;
      const m = t.match(/^(\w) to (\w)(?:, cost (\d+))?(, failed)?$/)!;
      return { a: m[1]!, b: m[2]!, w: m[3] ? Number(m[3]) : 1, failed: !!m[4] };
    });
    return {
      nodes,
      edges,
      directed: !!svg.querySelector('line[marker-end]'),
      weighted: !!svg.querySelector('.gweight'),
    };
  });
}

/** Brute-force all simple paths: tiny graphs only. */
function bestPath(g: ReadGraph, mode: 'fewest' | 'cheapest' | 'any'): string[] {
  const start = g.nodes.find((n) => n.role === 'start')!.label;
  const end = g.nodes.find((n) => n.role === 'end')!.label;
  const adj = (from: string) =>
    g.edges.filter((e) => !e.failed && (e.a === from || (!g.directed && e.b === from))).map((e) => ({ to: e.a === from ? e.b : e.a, w: e.w }));
  let best: { path: string[]; cost: number } | null = null;
  const dfs = (path: string[], cost: number) => {
    const at = path[path.length - 1]!;
    if (at === end) {
      const score = mode === 'fewest' ? path.length : cost;
      const bs = best ? (mode === 'fewest' ? best.path.length : best.cost) : Infinity;
      if (score < bs) best = { path: [...path], cost };
      return;
    }
    for (const { to, w } of adj(at)) if (!path.includes(to)) dfs([...path, to], cost + w);
  };
  dfs([start], 0);
  return (best as { path: string[] } | null)!.path;
}

async function walk(page: Page, path: string[]) {
  for (const l of path.slice(1)) await page.locator(`g[data-node][aria-label^="Computer ${l}"]`).click();
}

test.describe('graph challenges', () => {
  for (const [id, mode] of [
    ['c06', 'any'],
    ['c07', 'fewest'],
    ['c13', 'any'],
    ['c30', 'cheapest'],
    ['c38', 'cheapest'],
    ['c47', 'cheapest'],
  ] as const) {
    test(`${id} route (${mode}) can be built by clicking computers`, async ({ page }) => {
      await open(page, `${id}`);
      const g = await readGraph(page);
      await walk(page, bestPath(g, mode));
      await page.getByRole('button', { name: 'Send message along this route' }).click();
      await complete(page);
    });
  }

  test('c07 rejects a longer route with an explanatory message', async ({ page }) => {
    await open(page, 'c07');
    const g = await readGraph(page);
    const best = bestPath(g, 'fewest');
    // find any longer valid path
    const start = best[0]!;
    const end = best[best.length - 1]!;
    const paths: string[][] = [];
    const dfs = (p: string[]) => {
      const at = p[p.length - 1]!;
      if (at === end) return void paths.push(p);
      for (const e of g.edges) {
        const to = e.a === at ? e.b : e.b === at ? e.a : null;
        if (to && !p.includes(to)) dfs([...p, to]);
      }
    };
    dfs([start]);
    const longer = paths.find((p) => p.length > best.length);
    test.skip(!longer, 'this random network has no longer alternate route');
    await walk(page, longer!);
    await page.getByRole('button', { name: 'Send message along this route' }).click();
    await expect(page.getByText(/A shorter route exists/)).toBeVisible();
    await expect(page.getByLabel('Challenge complete')).toHaveCount(0);
  });

  test('c13 refuses to travel against an arrow', async ({ page }) => {
    await open(page, 'c13');
    const g = await readGraph(page);
    const start = g.nodes.find((n) => n.role === 'start')!.label;
    // a neighbour reachable only in the reverse direction
    const into = g.edges.find((e) => e.b === start && !g.edges.some((x) => x.a === start && x.b === e.a));
    test.skip(!into, 'no reverse-only neighbour in this random network');
    await page.locator(`g[data-node][aria-label^="Computer ${into!.a}"]`).click();
    await expect(page.getByText(/opposite direction/)).toBeVisible();
  });

  test('c29 compares the cost of two routes', async ({ page }) => {
    await open(page, 'c29');
    const lines = await page.locator('.quiz-route').evaluateAll((els) => els.map((e) => e.querySelector('p.mono')!.textContent!));
    const g = await readGraph(page);
    const cost = (line: string) => {
      const ids = line.split(' → ').map((s) => s.trim());
      let total = 0;
      for (let i = 1; i < ids.length; i++) total += g.edges.find((e) => (e.a === ids[i - 1] && e.b === ids[i]) || (e.b === ids[i - 1] && e.a === ids[i]))!.w;
      return total;
    };
    const costs = lines.map(cost);
    await page.locator('#cost-0').fill(String(costs[0]));
    await page.locator('#cost-1').fill(String(costs[1]));
    await page.getByRole('button', { name: costs[0]! <= costs[1]! ? 'Route A' : 'Route B', exact: true }).last().click();
    await page.getByRole('button', { name: 'Check answers' }).click();
    await complete(page);
  });
});
