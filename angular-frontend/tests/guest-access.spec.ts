import { test, expect } from '@playwright/test';

// Costante per l'URL base del frontend Angular
const BASE_URL = 'http://localhost:4200';

test.describe('Flusso Guest e Sicurezza', () => {

  test('Test 1: Reindirizzamento al Login per rotte protette (/game)', async ({ page }) => {
    await page.goto(`${BASE_URL}/game`);
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /PRESS START/i })).toBeVisible();
  });

  test('Test 2: Utente ospite visualizza correttamente lo storico partite', async ({ page }) => {
    await page.route('**/games/history*', async route => {
      const mockResponse = {
        data: [
          {
            id: 1,
            player: 'PlayerOne',
            startPage: 'Informatica',
            targetPage: 'Università degli Studi di Napoli Federico II',
            status: 'WON',
            clicks: 7,
            totalTime: 145,
            path: ['Informatica', 'Computer', 'Internet', 'Università degli Studi di Napoli Federico II']
          }
        ],
        currentPage: 1,
        totalPages: 1
      };
      await route.fulfill({ json: mockResponse, status: 200 });
    });

    await page.goto(`${BASE_URL}/history`);
    await expect(page.getByRole('heading', { name: 'STORICO PARTITE' })).toBeVisible();
    await expect(page.getByText('PlayerOne')).toBeVisible();
    await expect(page.getByText('Da: Informatica')).toBeVisible();
    await expect(page.getByText('🏆 Vittoria')).toBeVisible();
  });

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
  
});