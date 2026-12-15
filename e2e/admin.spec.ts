/**
 * End-to-end check of an administrator: regular wallet use without an admin section. Platform
 * administration (FR-013 metrics, bank catalog) moved to the GQ Gate console.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { expect, test } from '@playwright/test';
import { PASSWORD, promoteToAdmin, signUp, uniqueEmail } from './helpers.ts';

test('an administrator uses the wallet like any user and has no admin pages here', async ({ page }) => {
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
  // The desktop sidebar and the mobile navigation differ; check the whole page so both viewports are covered.
  await expect(page.getByRole('heading').first()).toBeVisible();
  await expect(page.getByText('Administración', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Métricas/ })).toHaveCount(0);
  await page.goto('/metricas');
  await expect(page).not.toHaveURL(/\/metricas$/);
});
