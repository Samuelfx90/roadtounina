import { test, expect } from '@playwright/test';
import { BASE_URL, deleteTestUser, registerUser } from './test-utils';

test.describe('Flusso di Autenticazione', () => {
  let createdUsername: string | null = null;

  test.afterEach(async ({ request }) => {
    if (createdUsername) {
      await deleteTestUser(request, createdUsername);
      createdUsername = null;
    }
  });

  test('Test 4: Mostra errore a schermo con credenziali errate', async ({ page },testInfo) => {
    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username/i).fill(`Player_Auth_${testInfo.workerIndex}_${crypto.randomUUID().substring(0, 8)}_${Date.now()}`);
    await page.getByLabel(/Password/i).fill('PasswordSbagliata');
    await page.getByRole('button', { name: /PRESS START/i }).click();
    await expect(page.getByText(/ERRORE:/i)).toBeVisible();
  });

  test('Test 5: Login con credenziali corrette reindirizza alla Dashboard', async ({ page, request }, testInfo) => {
    const uniqueUsername = `Player_Auth_${testInfo.workerIndex}_${crypto.randomUUID().substring(0, 8)}_${Date.now()}`;
    const password = 'PasswordSuperSegreta123';

    createdUsername = uniqueUsername;
    await registerUser(request, uniqueUsername, password);

    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username/i).fill(uniqueUsername);
    await page.getByLabel(/Password/i).fill(password);
    await page.keyboard.press('Tab'); 

    const loginResponsePromise = page.waitForResponse(res => res.url().includes('/api/auth/login'));
    await page.getByRole('button', { name: /PRESS START/i }).click();
    const loginResponse = await loginResponsePromise;
    expect(loginResponse.ok(), `Login (status ${loginResponse.status()})`).toBeTruthy();

    await expect(page).toHaveURL(/.*\/dashboard/);
  });
});