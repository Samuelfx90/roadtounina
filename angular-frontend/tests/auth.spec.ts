import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';
const API_URL = 'http://localhost:3000'; 

test.describe('Classifica e Flusso di Autenticazione', () => {
  let createdUsername: string | null = null;

  // Questo hook scatta al termine di OGNI test all'interno di questo blocco describe
  test.afterEach(async ({ request }) => {
    if (createdUsername) {
      // Invia una richiesta di eliminazione al backend reale
      await request.delete(`${API_URL}/api/auth/users/${createdUsername}`);
      createdUsername = null; // Resetta per il test successivo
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
    
    // Tracciamo lo username per l'hook afterEach
    createdUsername = uniqueUsername;

    await request.post(`${API_URL}/api/auth/register`, {
      data: { username: uniqueUsername, password: password }
    });

    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username/i).fill(uniqueUsername);
    await page.getByLabel(/Password/i).fill(password);
    await page.getByRole('button', { name: /PRESS START/i }).click();
    
    await expect(page).toHaveURL(/.*\/dashboard/);
  });
});