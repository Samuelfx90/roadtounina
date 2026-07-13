import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';
const API_URL = 'http://localhost:3000';

test.describe('Flusso Guest e Sicurezza (Backend Reale)', () => {
  let testUser = '';

  test.afterEach(async ({ request }) => {
    if (testUser) {
      try {
        await request.delete(`${API_URL}/api/auth/users/${testUser}`);
      } catch (error) {
        console.warn(`[Teardown] Impossibile eliminare l'utente ${testUser}`);
      }
      testUser = '';
    }
  });

  test('Test 1: Reindirizzamento al Login per rotte protette (/game)', async ({ page }) => {
    await page.goto(`${BASE_URL}/game`);
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /PRESS START/i })).toBeVisible();
  });

  test('Test 2: Utente ospite visualizza correttamente una partita abbandonata nello storico', async ({ page, request }) => {
    testUser = `GuestTester_${Date.now()}`;
    const password = 'PasswordSegreta123';

    await request.post(`${API_URL}/api/auth/register`, {
      data: { username: testUser, password: password }
    });

    const loginRes = await request.post(`${API_URL}/api/auth/login`, {
      data: { username: testUser, password: password }
    });
    const loginData = await loginRes.json();
    const token = loginData.token;

    const startRes = await request.post(`${API_URL}/api/games`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const startData = await startRes.json();
    const gameId = startData.gameId;
    const startPage = startData.startPage;

    await request.put(`${API_URL}/api/games/${gameId}/abandonGame`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    // Aspettiamo che Angular scarichi i dati reali
    const historyResponse = page.waitForResponse(res => res.url().includes('/api/games/history'));
    await page.goto(`${BASE_URL}/history`);
    await historyResponse;

    await expect(page.getByRole('heading', { name: 'STORICO PARTITE' })).toBeVisible();

    const userCard = page.locator('div.bg-white.border-4.p-4').filter({ hasText: testUser }).first();
    await expect(userCard).toBeVisible();
    await expect(userCard.getByText(`Da: ${startPage}`)).toBeVisible();
    await expect(userCard.getByText('🏳️ Resa')).toBeVisible();
  });

  test('Test 3: Utente ospite visualizza la classifica (Controllo Adattivo)', async ({ page, request }) => {
    const apiResponse = await request.get(`${API_URL}/api/games/leaderboard`);
    const body = await apiResponse.json();
    const records = Array.isArray(body) ? body : body.data;

    // Aspettiamo che Angular chiami la leaderboard
    const leaderboardResponse = page.waitForResponse(res => res.url().includes('/api/games/leaderboard'));
    await page.goto(`${BASE_URL}/leaderboard`);
    await leaderboardResponse;

    await expect(page.getByRole('heading', { name: 'HALL OF FAME' })).toBeVisible();

    if (records && records.length > 0) {
      const topPlayer = records[0].player;
      await expect(page.getByText(topPlayer)).toBeVisible();
    } else {
      await expect(page.getByText('Ancora nessun campione.')).toBeVisible();
    }
  });
  
});