import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';
const API_URL = 'http://localhost:3000'; 

test.describe('Classifica e Flusso di Autenticazione', () => {
  let createdUsername: string | null = null;

  test.afterEach(async ({ request }) => {
    if (createdUsername) {
      try {
        await request.delete(`${API_URL}/api/auth/users/${createdUsername}`);
      } catch (e) {
        console.warn(`[Teardown] Impossibile eliminare ${createdUsername} - Database loccato.`);
      }
      createdUsername = null; 
    }
  });

  test('Test 4: Mostra errore a schermo con credenziali errate', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username/i).fill('UtenteSbagliatoInesistente');
    await page.getByLabel(/Password/i).fill('PasswordSbagliata');
    await page.getByRole('button', { name: /PRESS START/i }).click();
    await expect(page.getByText(/ERRORE:/i)).toBeVisible();
  });

  test('Test 5: Login con credenziali corrette reindirizza alla Dashboard', async ({ page, request }) => {
    const uniqueUsername = `Player_${Date.now()}`;
    const password = 'PasswordSuperSegreta123';
    
    createdUsername = uniqueUsername;

    await request.post(`${API_URL}/api/auth/register`, {
      data: { username: uniqueUsername, password: password }
    });

    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username/i).fill(uniqueUsername);
    await page.getByLabel(/Password/i).fill(password);
    
    // Aspettiamo esplicitamente che il login vada a buon fine prima di cercare l'URL
    const loginResponse = page.waitForResponse(res => res.url().includes('/api/auth/login'));
    await page.getByRole('button', { name: /PRESS START/i }).click();
    await loginResponse;
    
    await expect(page).toHaveURL(/.*\/dashboard/);
  });
});