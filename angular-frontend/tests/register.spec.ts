import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';

test.describe('Flusso di Registrazione', () => {

  test('Test 10: Validazione client-side e redirect dopo la registrazione', async ({ page }) => {

    await page.route('**/register', async (route, request) => {
      
      if (request.resourceType() === 'document') {
        return route.continue();
      }
      
      await route.fulfill({
        status: 201,
        json: { message: 'Utente creato con successo' }
      });
    });

    await page.goto(`${BASE_URL}/register`);
    await page.getByLabel(/Username_/i).fill('NuovoPlayer');
    await page.getByLabel(/Password_/i).fill('PasswordCorretta123');
    await page.getByLabel(/Confirm Pw_/i).fill('PasswordSbagliata000');
    await page.getByRole('button', { name: /CONFIRM/i }).click();
    await expect(page.getByText(/LE PASSWORD NON COINCIDONO/i)).toBeVisible();
    await page.getByLabel(/Confirm Pw_/i).fill('PasswordCorretta123');
    await page.getByRole('button', { name: /CONFIRM/i }).click();
    await expect(page).toHaveURL(/.*\/login/);
  });

});