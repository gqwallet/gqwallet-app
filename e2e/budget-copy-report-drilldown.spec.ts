/**
 * Budget copy from the previous month and report drill-down (S1 to S6, S8, S11).
 *
 * Requires the API branch `feature/budget-copy-report-drilldown` (C1 to C5).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { expect, test } from '@playwright/test';
import { signUp, uniqueEmail } from './helpers.ts';

const API = 'http://localhost:8080/api/v1';
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];

function periods() {
  const now = new Date();
  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const before = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return { current, previous: `${before.getFullYear()}-${String(before.getMonth() + 1).padStart(2, '0')}`, previousName: MONTHS[before.getMonth()], today: now.toISOString().slice(0, 10) };
}

test('copies the limits of the previous month from the empty-month shortcut (S1 to S4)', async ({ page }) => {
  test.setTimeout(90000);
  await signUp(page, uniqueEmail('budget-copy'));
  await page.getByRole('button', { name: 'Omitir por ahora' }).click();
  const { previous, previousName } = periods();
  const categories = await (await page.request.get(`${API}/categories?nature=EXPENSE`)).json() as { id: string; name: string }[];
  const category = categories.find((item) => item.name === 'Servicios') ?? categories[0];
  const created = await page.request.post(`${API}/budgets`, { data: { categoryId: category.id, period: previous, currency: 'PEN', limit: 120 } });
  expect(created.ok(), await created.text()).toBeTruthy();

  await page.goto('/presupuesto');
  await expect(page.getByText(/aún no tiene límites/)).toBeVisible();
  await page.getByRole('button', { name: `Copiar desde ${previousName}` }).click();
  const dialog = page.getByRole('dialog', { name: /^Copiar límites a / });
  await expect(dialog.getByText(`Copiar desde · ${previousName}`)).toBeVisible();
  await expect(dialog.getByLabel('Hacia')).toHaveCount(0);
  const copy = dialog.getByRole('button', { name: 'Copiar límites' });
  await expect(copy).toBeEnabled();
  await copy.click();
  await expect(page.getByText(new RegExp(`Se creó 1 límite desde ${previousName}`))).toBeVisible();
  await expect(page.getByRole('table', { name: /Presupuesto/ })).toContainText(category.name);

  await page.getByRole('button', { name: 'Copiar límites', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: /^Copiar límites a / }).getByText('Nada por copiar')).toBeVisible();
  await expect(page.getByRole('dialog', { name: /^Copiar límites a / }).getByRole('button', { name: 'Copiar límites' })).toBeDisabled();
});

test('opens the category and merchant details from the report and continues in Movimientos (S5, S6, S8)', async ({ page }) => {
  test.setTimeout(90000);
  await signUp(page, uniqueEmail('report-detail'));
  await page.getByRole('button', { name: 'Omitir por ahora' }).click();
  const { today } = periods();
  const account = await (await page.request.post(`${API}/accounts`, { data: { alias: 'Caja', type: 'CASH', currency: 'PEN', openingBalance: 900, openingBalanceAsOf: today } })).json() as { id: string };
  const categories = await (await page.request.get(`${API}/categories?nature=EXPENSE`)).json() as { id: string; name: string }[];
  const category = categories.find((item) => item.name === 'Servicios') ?? categories[0];
  for (const merchant of ['Tambo', 'Tambo', 'Rappi']) {
    const response = await page.request.post(`${API}/transactions`, { data: { nature: 'EXPENSE', amount: 25, currency: 'PEN', categoryId: category.id, economicDate: today, paymentMethodKind: 'ACCOUNT', instrumentId: account.id, description: null, merchant, essentiality: null, mood: null, incomeType: null, incomeSource: null, incomeFrequency: null, cycleClosingDate: null } });
    expect(response.ok(), await response.text()).toBeTruthy();
  }

  await page.goto('/reportes');
  await expect(page.getByText(/^Variación vs\./)).toBeVisible();
  await expect(page.getByText('Gasto diario promedio')).toBeVisible();
  await expect(page.getByText('Participación por categoría')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Información sobre Variación del reporte' })).toBeVisible();

  await page.getByRole('button', { name: `Ver movimientos de ${category.name}` }).click();
  const detail = page.getByRole('dialog', { name: category.name });
  await expect(detail.getByText('Movimientos · 3')).toBeVisible();
  await detail.getByRole('button', { name: 'Cerrar' }).last().click();

  await page.getByRole('button', { name: 'Ver movimientos de Tambo' }).click();
  const merchant = page.getByRole('dialog', { name: 'Tambo' });
  await expect(merchant.getByText('Movimientos · 2')).toBeVisible();
  await merchant.getByRole('button', { name: 'Ver en Movimientos' }).click();
  await expect(page).toHaveURL(/\/movimientos\?.*merchant=Tambo/);
  await expect(page.getByText('Comercio: Tambo')).toBeVisible();
  await page.getByRole('button', { name: 'Quitar filtro de comercio Tambo' }).click();
  await expect(page.getByText('Comercio: Tambo')).toHaveCount(0);
});
