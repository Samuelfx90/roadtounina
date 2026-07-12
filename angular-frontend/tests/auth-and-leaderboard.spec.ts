import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';

test.describe('Classifica e Flusso di Autenticazione', () => {

  test('Test 3: Utente ospite visualizza la classifica', async ({ page }) => {
    
    await page.route('**/games/leaderboard*', async route => {
      const mockLeaderboard = {
        data: [
          { player: 'SuperMario', score: 12, wonGames: 5 },
          { player: 'Luigi', score: 25, wonGames: 3 }
        ],
        currentPage: 1,
        totalPages: 1
      };
      await route.fulfill({ json: mockLeaderboard, status: 200 });
    });
    await page.goto(`${BASE_URL}/leaderboard`);
    await expect(page.getByText('SuperMario')).toBeVisible();
    await expect(page.getByText('Luigi')).toBeVisible();
  });

  test('Test 4: Mostra errore a schermo con credenziali errate', async ({ page }) => {
    
    await page.route('**/login', async (route, request) => {
      
      if (request.resourceType() === 'document') {
        return route.continue();
      } // non blocco il primo ingresso nella pagina di login
      
      // Se invece è la chiamata API del form, mando il mock di errore
      await route.fulfill({ 
        status: 401, 
        json: { error: 'Credenziali non valide' } 
      });
    });

    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username_/i).fill('UtenteSbagliato');
    await page.getByLabel(/Password_/i).fill('PasswordSbagliata');
    await page.getByRole('button', { name: /PRESS START/i }).click();
    await expect(page.getByText(/ERRORE:/i)).toBeVisible();
  });

  test('Test 5: Login con credenziali corrette reindirizza alla Dashboard', async ({ page }) => {
    
    await page.route('**/login', async (route, request) => {

      if (request.resourceType() === 'document') {
        return route.continue();
      }
      
      await route.fulfill({ 
        status: 200, 
        json: { token: 'finto-jwt-token-generato-per-test', username: 'PlayerOne' } 
      });
    });

    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username_/i).fill('PlayerOne');
    await page.getByLabel(/Password_/i).fill('PasswordSuperSegreta123');
    await page.getByRole('button', { name: /PRESS START/i }).click();
    await expect(page).toHaveURL(/.*\/dashboard/);
  });
});