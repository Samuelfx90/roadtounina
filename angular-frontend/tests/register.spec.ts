import { test, expect } from '@playwright/test';
import { BASE_URL, deleteTestUser } from './test-utils';

test.describe('Flusso di Registrazione', () => {
  let createdUsername: string | null = null;

  test.afterEach(async ({ request }) => {
    if (createdUsername) {
      await deleteTestUser(request, createdUsername);
      createdUsername = null;
    }
  });

  test('Test 10: Validazione client-side e redirect dopo la registrazione', async ({ page }, testInfo) => {
    const uniqueUsername = `NuovoPlayer_${testInfo.workerIndex}_${crypto.randomUUID().substring(0, 8)}_${Date.now()}`;

    await page.goto(`${BASE_URL}/register`);
    await page.getByLabel(/Username/i).fill(uniqueUsername);
    await page.getByLabel(/Password/i).fill('PasswordCorretta123');
    await page.getByLabel(/Confirm Pw/i).fill('PasswordSbagliata000');
    await page.getByRole('button', { name: /CONFIRM/i }).click();
    await expect(page.getByText(/LE PASSWORD NON COINCIDONO/i)).toBeVisible();

    createdUsername = uniqueUsername;

    await page.getByLabel(/Confirm Pw/i).fill('PasswordCorretta123');

    const regResponsePromise = page.waitForResponse(res => res.url().includes('/api/auth/register'));
    await page.getByRole('button', { name: /CONFIRM/i }).click();
    const regResponse = await regResponsePromise;
    expect(regResponse.ok(), `Registrazione fallita (status ${regResponse.status()})`).toBeTruthy();

    await expect(page).toHaveURL(/.*\/login/);
  });

  test('Test 8: Registrazione con username già esistente mostra errore', async ({ page }, testInfo) => {
  
      const uniqueUsername = `DuplicatePlayer_${testInfo.workerIndex}_${crypto.randomUUID().substring(0, 8)}_${Date.now()}`;
      const password = 'PasswordCorretta123';
  
      // 1) Prima registrazione: reale, tramite UI, contro il backend vero.
      await page.goto(`${BASE_URL}/register`);
      await page.getByLabel(/Username/i).fill(uniqueUsername);
      await page.getByLabel(/Password/i).fill(password);
      await page.getByLabel(/Confirm Pw/i).fill(password);
  
      const firstRegResponsePromise = page.waitForResponse(res => res.url().includes('/api/auth/register'));
      await page.getByRole('button', { name: /CONFIRM/i }).click();
      const firstRegResponse = await firstRegResponsePromise;
      expect(firstRegResponse.ok(), `Prima registrazione avvenuta con successo (status ${firstRegResponse.status()})`).toBeTruthy();
      createdUsername = uniqueUsername;
  
      await expect(page).toHaveURL(/.*\/login/);
      await page.goto(`${BASE_URL}/register`);
      await page.getByLabel(/Username/i).fill(uniqueUsername);
      await page.getByLabel(/Password/i).fill(password);
      await page.getByLabel(/Confirm Pw/i).fill(password);
  
      const secondRegResponsePromise = page.waitForResponse(res => res.url().includes('/api/auth/register'));
      await page.getByRole('button', { name: /CONFIRM/i }).click();
      const secondRegResponse = await secondRegResponsePromise;
  
      expect(
        secondRegResponse.ok(),
        'La seconda registrazione con username duplicato avrebbe dovuto essere rifiutata dal backend'
      ).toBeFalsy();
  
      await expect(page.getByText(/username già in uso/i)).toBeVisible();
    });
});
 
