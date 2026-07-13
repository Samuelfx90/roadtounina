import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';
const API_URL = 'http://localhost:3000';

test.describe('Flusso di Registrazione', () => {
  let createdUsername: string | null = null;

  test.afterEach(async ({ request }) => {
    if (createdUsername) {
      try {
        await request.delete(`${API_URL}/api/auth/users/${createdUsername}`);
      } catch (e) {
        console.warn(`[Teardown] Impossibile eliminare ${createdUsername}`);
      }
      createdUsername = null;
    }
  });

  test('Test 10: Validazione client-side e redirect dopo la registrazione', async ({ page }) => {
    const uniqueUsername = `NuovoPlayer_${Date.now()}`;

    await page.goto(`${BASE_URL}/register`);
    await page.getByLabel(/Username/i).fill(uniqueUsername);
    
    await page.getByLabel(/Password/i).fill('PasswordCorretta123');
    await page.getByLabel(/Confirm Pw/i).fill('PasswordSbagliata000');
    await page.getByRole('button', { name: /CONFIRM/i }).click();
    await expect(page.getByText(/LE PASSWORD NON COINCIDONO/i)).toBeVisible();
    
    createdUsername = uniqueUsername;
    
    await page.getByLabel(/Confirm Pw/i).fill('PasswordCorretta123');
    
    // Intercettiamo la risposta di registrazione vera prima di aspettarci il cambio di pagina
    const regResponse = page.waitForResponse(res => res.url().includes('/api/auth/register'));
    await page.getByRole('button', { name: /CONFIRM/i }).click();
    await regResponse;
    
    await expect(page).toHaveURL(/.*\/login/);
  });
});