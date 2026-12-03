/**
 * Split expense across categories against the real API (S2 to S5, S9). Requires qs-gqwallet-api with the split contract C1 to C5.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { expect, test, type Page } from '@playwright/test';
import { signUp, uniqueEmail } from './helpers.ts';

const API = 'http://localhost:8080/api/v1';

async function pick(page: Page, trigger: RegExp, name: string): Promise<void> {
  await page.getByRole('button', { name: trigger }).click();
  await page.getByRole('dialog', { name: 'Elige una categoría' }).getByRole('button', { name, exact: true }).click();
}

test('a split expense is created, listed with its badge, edited and filtered by portion', async ({ page }) => {
  await signUp(page, uniqueEmail('split'));
  await page.getByRole('button', { name: 'Omitir por ahora' }).click();
  await page.goto('/movimientos/nuevo');
  await page.getByLabel('Importe', { exact: true }).fill('100');
  await page.getByRole('button', { name: 'Dividir en varias categorías' }).click();
  await pick(page, /Categoría 1/, 'Cafeterías');
  await pick(page, /Categoría 2/, 'Comida y restaurantes');
  await page.getByLabel('Monto').first().fill('60');
  await expect(page.getByRole('status')).toContainText('Asignado S/ 100.00 de S/ 100.00');
  await page.getByLabel('Monto').first().fill('80');
  await page.getByLabel('Monto').last().fill('30');
  await expect(page.getByRole('status')).toContainText('Sobran S/ 10.00 por encima del importe');
  await expect(page.getByText('La suma supera el importe')).toBeVisible();
  await page.getByLabel('Monto').last().fill('');
  await expect(page.getByLabel('Monto').last()).toHaveValue('20.00');
  await page.getByLabel('Monto').first().fill('70');
  await page.getByRole('button', { name: 'Guardar gasto' }).click();
  await expect(page.getByText('Gasto registrado')).toBeVisible();

  await expect(page.getByText('Cafeterías + 1', { exact: true })).toBeVisible();
  await expect(page.getByText('Dividido', { exact: true })).toBeVisible();
  const stored = await (await page.request.get(`${API}/transactions`)).json();
  expect(stored.content[0].splits.map((part: { amount: number }) => part.amount)).toEqual([70, 30]);

  await page.getByText('Cafeterías + 1', { exact: true }).click();
  await expect(page.getByText('Categorías · 2 de 5')).toBeVisible();
  await expect(page.getByLabel('Monto').first()).toHaveValue('70.00');
  await page.getByRole('button', { name: 'Usar una sola categoría' }).click();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Cambios guardados')).toBeVisible();
  await expect(page.getByText('Dividido', { exact: true })).toHaveCount(0);
});
