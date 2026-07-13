import { test, expect } from '@playwright/test';
import { BASE_URL, API_URL, deleteTestUser, registerUser } from './test-utils';

test.describe('Flusso Guest e Sicurezza (Backend Reale)', () => {
  let testUser = '';

  test.afterEach(async ({ request }) => {
    if (testUser) {
      await deleteTestUser(request, testUser);
      testUser = '';
    }
  });

  test('Test 1: Reindirizzamento al Login per rotte protette (/game)', async ({ page }) => {
    await page.goto(`${BASE_URL}/game`);
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /PRESS START/i })).toBeVisible();
  });

  test('Test 2: Utente ospite visualizza correttamente una partita abbandonata nello storico', async ({ page, request }, testInfo) => {
    testUser = `GuestTester_${testInfo.workerIndex}_${crypto.randomUUID().substring(0, 8)}_${Date.now()}`;
    const password = 'PasswordSegreta123';

    await registerUser(request, testUser, password);

    const loginRes = await request.post(`${API_URL}/api/auth/login`, {
      data: { username: testUser, password: password },
    });
    expect(loginRes.ok(), `Login API fallito (status ${loginRes.status()})`).toBeTruthy();
    const loginData = await loginRes.json();
    const token = loginData.token;

    const startRes = await request.post(`${API_URL}/api/games`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(startRes.ok(), `Creazione partita fallita (status ${startRes.status()})`).toBeTruthy();
    const startData = await startRes.json();
    const gameId = startData.gameId;
    const startPage = startData.startPage;

    const abandonRes = await request.put(`${API_URL}/api/games/${gameId}/abandonGame`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(abandonRes.ok(), `Abbandono partita fallito (status ${abandonRes.status()})`).toBeTruthy();

    const historyResponsePromise = page.waitForResponse(res => res.url().includes('/api/games/history'));
    await page.goto(`${BASE_URL}/history`);
    const historyResponse = await historyResponsePromise;
    expect(historyResponse.ok(), `Recupero storico fallito (status ${historyResponse.status()})`).toBeTruthy();

    await expect(page.getByRole('heading', { name: 'STORICO PARTITE' })).toBeVisible();

    const userCard = page.locator('div.bg-white.border-4.p-4').filter({ hasText: testUser }).first();
    await expect(userCard).toBeVisible();
    await expect(userCard.getByText(`Da: ${startPage}`)).toBeVisible();
    await expect(userCard.getByText('🏳️ Resa')).toBeVisible();
  });

  test('Test 3: Utente ospite visualizza la classifica (Controllo Adattivo)', async ({ page }) => {
    const leaderboardResponsePromise = page.waitForResponse(res => res.url().includes('/api/games/leaderboard'));
    await page.goto(`${BASE_URL}/leaderboard`);
    const leaderboardResponse = await leaderboardResponsePromise;
    expect(leaderboardResponse.ok(), `Recupero classifica fallito (status ${leaderboardResponse.status()})`).toBeTruthy();

    await expect(page.getByRole('heading', { name: 'HALL OF FAME' })).toBeVisible();

    const body = await leaderboardResponse.json();
    const records = Array.isArray(body) ? body : body.data;

    if (records && records.length > 0) {
      const topPlayer = records[0].player;
      await expect(page.getByText(topPlayer)).toBeVisible();
    } else {
      await expect(page.getByText('Ancora nessun campione.')).toBeVisible();
    }
  });
});