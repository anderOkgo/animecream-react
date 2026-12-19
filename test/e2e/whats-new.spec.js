import { test, expect } from '@playwright/test';

const username = process.env.E2E_ADMIN_LOGIN;
const password = process.env.E2E_ADMIN_PASSWORD;
const API = 'http://localhost:3001/api';
const SHOTS = process.env.E2E_SHOTS; // a folder, to look at the screens

// What's new (SPEC v0.9 §8), the visitor and the admin. It writes to the local dev database like
// admin.spec.js: the series it creates is deleted (hidden) at the end, and its lines are hidden.
test.describe("What's new", () => {
  test.skip(!username || !password, 'E2E_ADMIN_LOGIN/E2E_ADMIN_PASSWORD not set -- see .env.e2e.local.example');
  test.setTimeout(90000); // one long story
  test.use({ locale: 'es-CO', viewport: { width: 390, height: 844 } });

  let id;
  let headers;

  test.beforeAll(async ({ request }) => {
    const login = await request.post(`${API}/users/login`, { data: { username, password } });
    headers = { Authorization: `Bearer ${(await login.json()).token}` };
  });

  test.afterAll(async ({ request }) => {
    if (!id) return;
    await request.delete(`${API}/series/${id}`, { headers });
    const { data } = await (await request.get(`${API}/series/changes/all`, { headers })).json();
    const ids = data.days.flatMap((d) => d.changes).filter((c) => c.series.id === id).flatMap((c) => c.ids);
    if (ids.length) await request.put(`${API}/series/changes/visibility`, { headers, data: { ids, hidden: true } });
  });

  test('tells a visitor what is new, and asks the admin about a replacement', async ({ page, context, request }) => {
    const shot = (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const name = `E2E Novedad ${Date.now()}`;
    const other = `${name} reemplazo`;
    const body = {
      name, year: 2001, chapter_number: 3, description: 'Inventada.', description_en: 'Invented.',
      qualification: 1, demography_id: 1, visible: true, genres: [], titles: [],
    };
    const notice = page.locator('.news-notice');
    const lineOf = (series) => page.locator('.news-item', { hasText: series }).first();

    // First visit with nothing new: no notice. The catalog's own new series are left out of the answer,
    // so the story does not depend on what the database holds
    await page.route('**/changes/summary', async (route) => {
      const answer = await (await route.fetch()).json();
      await route.fulfill({ json: { ...answer, data: { ...answer.data, new_ids: [] } } });
    });
    const summary = page.waitForResponse((r) => r.url().includes('changes/summary'));
    await page.goto('/');
    await (await summary).finished();
    await expect(page.locator('.card').first()).toBeVisible();
    await expect(notice).toHaveCount(0);
    await page.unroute('**/changes/summary');

    // A series enters: notice, page, card with its tag, and back
    const created = await request.post(`${API}/series/create-complete`, { headers, data: body });
    id = (await created.json()).id;
    await page.reload();
    await expect(notice).toContainText(/Desde tu última visita: \d+ series? nuevas?/);
    await shot('1-aviso');
    await notice.getByRole('button', { name: 'Ver' }).click();
    await expect(page).toHaveURL(/\/novedades$/);
    await expect(page).toHaveTitle('Novedades | AnimeCream');
    await expect(lineOf(name)).toContainText(/Entra en el puesto #\d+/);
    await shot('2-pagina');
    await page.getByRole('button', { name, exact: true }).click();
    const card = page.locator('.card', { hasText: name });
    await expect(card.locator('.new-tag')).toHaveText('Nuevo');
    await expect(page.locator('.card')).toHaveCount(1);
    await expect(page).toHaveURL(/:5180\/$/);
    await shot('3-tarjeta');
    await page.waitForTimeout(250); // the app ignores a "back" right after a navigation
    await page.goBack();
    await expect(lineOf(name)).toBeVisible();

    // Another person's first visit: the new series and where to find them, with the button in view
    const other1 = await page.context().browser().newContext({ locale: 'es-CO', viewport: { width: 390, height: 844 } });
    const first = await other1.newPage();
    await first.goto('/');
    await expect(first.locator('.news-notice')).toContainText(/En los últimos 14 días: \d+ series? nuevas?\. Siempre las encuentras en «Novedades»\./);
    const marked = first.locator('.toolbar-btn.news-marked');
    const inView = async () => {
      const box = await marked.boundingBox();
      return box.x >= 0 && box.x + box.width <= 390;
    };
    expect(await inView()).toBe(true);
    if (SHOTS) await first.screenshot({ path: `${SHOTS}/6-primera.png` });
    await first.getByRole('button', { name: 'Ver', exact: true }).click();
    await expect(first.locator('.news-item').first()).toBeVisible();
    await first.waitForTimeout(250);
    await first.getByRole('button', { name: 'Volver al catálogo' }).click();
    await expect(first.locator('.news-notice')).toHaveCount(0);
    expect(await inView()).toBe(true);
    if (SHOTS) await first.screenshot({ path: `${SHOTS}/7-despues.png` });
    await first.waitForTimeout(250);
    await marked.click();
    await expect(first.locator('.news-item').first()).toBeVisible();
    await expect(first.locator('.news-marked')).toHaveCount(0);
    await first.reload();
    await first.goto('/');
    await expect(first.locator('.card').first()).toBeVisible();
    await expect(first.locator('.news-notice')).toHaveCount(0);
    await other1.close();

    // The address works on its own; the notice does not come back
    await page.goto('/novedades');
    await expect(lineOf(name)).toBeVisible();
    await page.getByRole('button', { name: 'Volver al catálogo' }).click();
    await expect(page.locator('.card').first()).toBeVisible();
    await expect(notice).toHaveCount(0);

    // Without connection
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Novedades' }).click();
    await expect(page.getByText('Necesitas conexión para ver las novedades')).toBeVisible();
    await context.setOffline(false);

    // The admin pastes another series over it
    await page.goto('/');
    await page.locator('a', { hasText: 'Login' }).dispatchEvent('click'); // inside the closed menu
    await page.locator('#username').fill(username);
    await page.locator('#password').fill(password);
    await page.locator('.btn-primary.btn-block').click();
    await expect(page.locator('.login-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.getByRole('button', { name: 'Novedades' }).click();
    await page.waitForTimeout(250); // faster than a person: two navigations within 100 ms count as one
    await page.getByRole('button', { name, exact: true }).click();
    await card.locator('.card-edit-btn').click();
    await expect(page.locator('.admin-form textarea')).toHaveValue(new RegExp(name)); // an edit opens as JSON
    await page.locator('.admin-form textarea').fill(JSON.stringify({ ...body, name: other }));
    let puts = 0;
    page.on('request', (r) => r.method() === 'PUT' && (puts += 1));
    await page.locator('.btn-submit').click();
    const dialog = page.getByRole('dialog', { name: '¿Es otro anime?' });
    await expect(dialog).toContainText(`«${name}» pasa a llamarse «${other}».`);
    await expect(dialog).toContainText('se queda la anterior');
    await shot('4-pregunta');
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toHaveCount(0);
    expect(puts).toBe(0);
    expect(await page.locator('.admin-form textarea').inputValue()).toContain(other);
    await page.locator('.btn-submit').click();
    const [update] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith(`/series/${id}`) && r.request().method() === 'PUT'),
      dialog.getByRole('button', { name: 'Sí, lo reemplaza' }).click(),
    ]);
    expect(update.ok()).toBe(true);

    // Its line, hidden and shown by the admin
    await page.locator('label[for="tab-1"]').click();
    await page.getByRole('button', { name: 'Novedades' }).click();
    await expect(lineOf(other)).toContainText(/Entra en el puesto #\d+/);
    await lineOf(other).getByRole('button', { name: 'Ocultar' }).click();
    await expect(lineOf(other)).toHaveClass(/news-item-hidden/);
    await shot('5-admin');
    await lineOf(other).getByRole('button', { name: 'Mostrar' }).click();
    await expect(lineOf(other)).not.toHaveClass(/news-item-hidden/);

    expect(errors).toEqual([]);
  });
});
