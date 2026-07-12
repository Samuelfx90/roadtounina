import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';

test.describe('Flusso di Gioco e MediaWiki', () => {

  //mocko il login per bypassare authGuard
  test.beforeEach(async ({ page }) => {
    await page.route('**/login', async (route, request) => {
      if (request.resourceType() === 'document') return route.continue();
      await route.fulfill({ 
        status: 200, 
        json: { token: 'mock-jwt-token', username: 'PlayerOne' } 
      });
    });
    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username_/i).fill('PlayerOne');
    await page.getByLabel(/Password_/i).fill('Password123');
    await page.getByRole('button', { name: /PRESS START/i }).click();
    await page.waitForURL('**/dashboard');
  });

  test('Test 6: Avvio di una nuova partita da zero', async ({ page }) => {
    
    await page.route('**/games/current', async route => {
      await route.fulfill({ status: 404, json: { message: 'Nessuna partita' } });
    });

    await page.route('**/games', async (route, request) => {
      if (request.method() !== 'POST') return route.fallback();
      await route.fulfill({
        status: 200,
        json: {
          gameId: 10,
          startPage: 'Informatica',
          targetPage: 'Università degli Studi di Napoli Federico II',
          startTime: new Date().toISOString(),
          html: '<p>Benvenuti in Informatica. Visita la pagina <a href="#" class="wiki-game-link font-bold text-blue-600" data-wiki-link="Computer">Computer</a>.</p>'
        }
      });
    });

    await page.goto(`${BASE_URL}/game`);
    await expect(page.getByText('OBIETTIVO:')).toBeVisible();
    await expect(page.getByText('Università degli Studi di Napoli Federico II')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Informatica' })).toBeVisible();
    await expect(page.getByText('Benvenuti in Informatica.')).toBeVisible();
  });


  test('Test 7: Click su un link MediaWiki e aggiornamento counter', async ({ page }) => {
    
    await page.route('**/games/current', async route => route.fulfill({ status: 404 }));
    await page.route('**/games', async (route, request) => {
      if (request.method() === 'POST') {
        await route.fulfill({
          status: 200,
          json: {
            gameId: 10,
            startPage: 'Informatica',
            targetPage: 'Università',
            html: '<a href="#" class="wiki-game-link" data-wiki-link="Computer">Computer</a>'
          }
        });
      }
    });

    await page.route('**/games/10/moves', async (route, request) => {
      if (request.method() !== 'POST') return route.fallback();
      await route.fulfill({
        status: 200,
        json: {
          status: 'IN_PROGRESS',
          clicks: 1, // Il counter sale!
          currentPage: 'Computer',
          html: '<p>Questa è la pagina del Computer.</p>'
        }
      });
    });

    await page.goto(`${BASE_URL}/game`);
    await page.locator('a[data-wiki-link="Computer"]').click();
    await expect(page.getByRole('heading', { name: 'Computer' })).toBeVisible();
    await expect(page.getByText('Questa è la pagina del Computer.')).toBeVisible();
    const clickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();//.last() prende il div più interno
    await expect(clickContainer).toContainText('1');
  });


    test('Test 8: Vittoria della partita e modale', async ({ page }) => {
    
    await page.route('**/games/current', async route => route.fulfill({ status: 404 }));
    await page.route('**/games', async (route, request) => {
      if (request.method() === 'POST') {
        await route.fulfill({
          status: 200,
          json: { gameId: 10, targetPage: 'Target', html: '<a href="#" class="wiki-game-link" data-wiki-link="Target">Target</a>' }
        });
      }
    });

    await page.route('**/games/10/moves', async (route, request) => {
      await route.fulfill({
        status: 200,
        json: { status: 'WON', clicks: 5, currentPage: 'Target' }
      });
    });

    await page.goto(`${BASE_URL}/game`);
    await page.locator('a[data-wiki-link="Target"]').click();
    await expect(page.getByText('Vittoria!', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'OK' })).toBeVisible();
  });

  test('Test 9: Ripresa automatica di una partita in sospeso', async ({ page }) => {
    
    await page.route('**/games/current', async route => {
      await route.fulfill({
        status: 200,
        json: {
          id: 99,
          status: 'IN_PROGRESS',
          clicks: 14,
          startPage: 'Pizza',
          currentPage: 'Italia',
          targetPage: 'Università degli Studi di Napoli Federico II',
          startTime: new Date().toISOString(),
          html: '<p>Pagina recuperata dal database.</p>'
        }
      });
    });

    await page.goto(`${BASE_URL}/game`);
    await expect(page.getByRole('heading', { name: 'Italia' })).toBeVisible();
    await expect(page.getByText('Pagina recuperata dal database.')).toBeVisible();
    const clickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();
    await expect(clickContainer).toContainText('14');
  });

});