import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';
const API_URL = 'http://localhost:3000';

test.describe('Flusso di Gioco e MediaWiki (Backend Reale)', () => {
  let activeUser = '';

  test.beforeEach(async ({ page, request }) => {
    activeUser = `Player_${Date.now()}`;
    const password = 'Password123';
    await request.post(`${API_URL}/api/auth/register`, { data: { username: activeUser, password } });

    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username/i).fill(activeUser);
    await page.getByLabel(/Password/i).fill(password);
    await page.getByRole('button', { name: /PRESS START/i }).click();
    await page.waitForURL('**/dashboard');
  });

  test.afterEach(async ({ request }) => {
    if (activeUser) { 
      try {
        await request.delete(`${API_URL}/api/auth/users/${activeUser}`);
      } catch (error) {
        console.warn(`[Teardown] Impossibile eliminare l'utente ${activeUser}: Server non pronto.`);
      }
    }
  });

  test('Test 6: Avvio di una nuova partita da zero', async ({ page }) => {
    // Aspettiamo che la vera POST a /api/games risponda (Wikipedia inclusa)
    const gameStartResponse = page.waitForResponse(res => res.url().includes('/api/games') && res.request().method() === 'POST');
    await page.goto(`${BASE_URL}/game`);
    await gameStartResponse; // <- Qui Playwright si mette in attesa!

    await expect(page.getByText('OBIETTIVO:')).toBeVisible();
    await expect(page.getByText('Università degli Studi di Napoli Federico II')).toBeVisible();
    
    const firstWikiLink = page.locator('.wiki-game-link').first();
    await expect(firstWikiLink).toBeVisible();
  });

  test('Test 7: Click su un link MediaWiki e aggiornamento counter', async ({ page }) => {
    const gameStartResponse = page.waitForResponse(res => res.url().includes('/api/games') && res.request().method() === 'POST');
    await page.goto(`${BASE_URL}/game`);
    await gameStartResponse;
    
    const firstLink = page.locator('.wiki-game-link').first();
    await expect(firstLink).toBeVisible();

    const targetPageName = await firstLink.getAttribute('data-wiki-link');
    if (targetPageName === null) throw new Error('Missing target page name');
    
    // Aspettiamo che il backend registri la mossa e scarichi la nuova pagina
    const moveResponse = page.waitForResponse(res => res.url().includes('/moves'));
    await firstLink.click();
    await moveResponse; // <- Zero flakiness qui.

    await expect(page.getByRole('heading', { name: targetPageName, level: 1, exact: true })).toBeVisible();    
    const clickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();
    await expect(clickContainer).toContainText('1');
  });

  test('Test 8: Vittoria della partita e modale', async ({ page }) => {
    const gameStartResponse = page.waitForResponse(res => res.url().includes('/api/games') && res.request().method() === 'POST');
    await page.goto(`${BASE_URL}/game`);
    await gameStartResponse;

    const firstLink = page.locator('.wiki-game-link').first();
    await expect(firstLink).toBeVisible();

    await page.route('**/moves', async (route) => {
      await route.fulfill({
        status: 200,
        json: { status: 'WON', clicks: 2, currentPage: 'Università degli Studi di Napoli Federico II' }
      });
    });

    // Anche se è un mock, diciamo a Playwright di aspettare che avvenga l'intercettazione
    const moveResponse = page.waitForResponse(res => res.url().includes('/moves'));
    await firstLink.click();
    await moveResponse;

    await expect(page.getByText('Vittoria!', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'OK' })).toBeVisible();
  });

  test('Test 9: Ripresa automatica di una partita in sospeso', async ({ page }) => {
    const gameStartResponse = page.waitForResponse(res => res.url().includes('/api/games') && res.request().method() === 'POST');
    await page.goto(`${BASE_URL}/game`);
    await gameStartResponse;

    const firstLink = page.locator('.wiki-game-link').first();
    await expect(firstLink).toBeVisible();
    
    const moveResponse = page.waitForResponse(res => res.url().includes('/moves'));
    await firstLink.click();
    await moveResponse;
    
    const clickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();
    await expect(clickContainer).toContainText('1');

    // Ricarichiamo la pagina e aspettiamo che Angular recuperi il salvataggio!
    const resumeResponse = page.waitForResponse(res => res.url().includes('/api/games/current'));
    await page.reload();
    await resumeResponse; // <- Ora Playwright non controllerà il DOM prima che Angular abbia finito!

    await expect(page.locator('.wiki-game-link').first()).toBeVisible();
    await expect(clickContainer).toContainText('1');
  });
});