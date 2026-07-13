import { test, expect } from '@playwright/test';
import { BASE_URL, API_URL, deleteTestUser, registerUser } from './test-utils';

test.describe('Flusso di Gioco e MediaWiki', () => {

  test.describe.configure({ retries: 2 });

  let activeUser = '';

  test.beforeEach(async ({ page, request }, testInfo) => {
    test.setTimeout(60_000);

    activeUser = `Player_Gameplay_${testInfo.workerIndex}_${crypto.randomUUID().substring(0, 8)}_${Date.now()}`;
    const password = 'Password123';
    await registerUser(request, activeUser, password);

    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username/i).fill(activeUser);
    await page.getByLabel(/Password/i).fill(password);

    const loginResponsePromise = page.waitForResponse(res => res.url().includes('/api/auth/login'));
    await page.getByRole('button', { name: /PRESS START/i }).click();
    const loginResponse = await loginResponsePromise;
    expect(loginResponse.ok(), `Login fallito in beforeEach (status ${loginResponse.status()})`).toBeTruthy();

    await page.waitForURL('**/dashboard');
  });

  test.afterEach(async ({ request }) => {
    if (activeUser) {
      await deleteTestUser(request, activeUser);
      activeUser = '';
    }
  });

  test('Test 6: Avvio di una nuova partita da zero', async ({ page }) => {
    const gameStartResponsePromise = page.waitForResponse(
      res => res.url().includes('/api/games') && res.request().method() === 'POST'
    );
    await page.goto(`${BASE_URL}/game`);
    const gameStartResponse = await gameStartResponsePromise;
    expect(gameStartResponse.ok(), `Creazione partita fallita (status ${gameStartResponse.status()})`).toBeTruthy();

    await expect(page.getByText('OBIETTIVO:')).toBeVisible();
    await expect(page.getByText('Università degli Studi di Napoli Federico II')).toBeVisible();

    const firstWikiLink = page.locator('.wiki-game-link').first();
    await expect(firstWikiLink).toBeVisible();
  });

  test('Test 7: Click su un link MediaWiki e aggiornamento counter', async ({ page }) => {
    const gameStartResponsePromise = page.waitForResponse(
      res => res.url().includes('/api/games') && res.request().method() === 'POST'
    );
    await page.goto(`${BASE_URL}/game`);
    await gameStartResponsePromise;

    const firstLink = page.locator('.wiki-game-link').first();
    await expect(firstLink).toBeVisible();

    const targetPageName = await firstLink.getAttribute('data-wiki-link');
    if (targetPageName === null) throw new Error('Missing target page name');

    const moveResponsePromise = page.waitForResponse(res => res.url().includes('/moves'));
    await firstLink.click();
    const moveResponse = await moveResponsePromise;
    expect(moveResponse.ok(), `Mossa fallita (status ${moveResponse.status()})`).toBeTruthy();

    await expect(page.getByRole('heading', { name: targetPageName, level: 1, exact: true })).toBeVisible();
    const clickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();
    await expect(clickContainer).toContainText('1');
  });

  test('Test 9: Ripresa automatica di una partita in sospeso', async ({ page }) => {

  const gameStartResponsePromise = page.waitForResponse(
    res => res.url().includes('/api/games') && res.request().method() === 'POST'
  );
  await page.goto(`${BASE_URL}/game`);
  await gameStartResponsePromise;

  const firstLink = page.locator('.wiki-game-link').first();
  await expect(firstLink).toBeVisible();

  const moveResponsePromise = page.waitForResponse(res => res.url().includes('/moves'));
  await firstLink.click();
  const moveResponse = await moveResponsePromise;
  expect(moveResponse.ok(), `Mossa fallita (status ${moveResponse.status()})`).toBeTruthy();

  const clickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();
  await expect(clickContainer).toContainText('1');
  const resumeResponsePromise = page.waitForResponse(res => res.url().includes('/api/games/current'));
  await page.reload();
  const resumeResponse = await resumeResponsePromise;
  expect(resumeResponse.ok(), `Recupero partita fallito (status ${resumeResponse.status()})`).toBeTruthy();
  const resumedClickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();
  await expect(resumedClickContainer).toContainText('1');
  });
});