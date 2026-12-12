/**
 * End-to-end check of an administrator: regular wallet use plus the metrics panel (FR-013).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { expect, test } from '@playwright/test';
import { PASSWORD, promoteToAdmin, signUp, uniqueEmail } from './helpers.ts';

test('an administrator uses the wallet like any user and also sees the metrics', async ({ page }) => {
  const email = uniqueEmail('admin');
  await signUp(page, email);
  promoteToAdmin(email);
  await page.context().clearCookies();
  await page.goto('/iniciar-sesion');
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/movimientos');
  await expect(page).toHaveURL(/\/movimientos$/);
  await page.goto('/metricas');
  await expect(page).toHaveURL(/\/metricas$/);
  await expect(page.getByText('Usuarios registrados')).toBeVisible();
  await expect(page.getByText(/Usuarios activos · 30 días/)).toBeVisible();
  await expect(page.getByText('Movimientos registrados por día')).toBeVisible();
});
