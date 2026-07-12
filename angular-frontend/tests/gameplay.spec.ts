import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';

test.describe('Flusso di Gioco e MediaWiki', () => {

  // Questo blocco viene eseguito PRIMA di ogni test in questo file.
  // Serve ad assicurarci che l'utente risulti autenticato per passare l'AuthGuard!
  test.beforeEach(async ({ page }) => {
    await page.route('**/login', async (route, request) => {
      if (request.resourceType() === 'document') return route.continue();
      await route.fulfill({ 
        status: 200, 
        json: { token: 'mock-jwt-token', username: 'PlayerOne' } 
      });
    });
    // Eseguiamo un login velocissimo invisibile ai fini del test del gioco
    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel(/Username_/i).fill('PlayerOne');
    await page.getByLabel(/Password_/i).fill('Password123');
    await page.getByRole('button', { name: /PRESS START/i }).click();
    // Aspettiamo di essere sulla dashboard per essere certi che il login sia finito
    await page.waitForURL('**/dashboard');
  });


  // TEST 6: Avvio Nuova Partita
  test('Test 6: Avvio di una nuova partita da zero', async ({ page }) => {
    
    // 1. Il front-end controllerà se c'è una partita in corso. Rispondiamo 404 (Nessuna).
    await page.route('**/games/current', async route => {
      await route.fulfill({ status: 404, json: { message: 'Nessuna partita' } });
    });

    // 2. Il front-end chiamerà startGame. Rispondiamo con una partita nuova.
    await page.route('**/games', async (route, request) => {
      if (request.method() !== 'POST') return route.fallback();
      await route.fulfill({
        status: 200,
        json: {
          gameId: 10,
          startPage: 'Informatica',
          targetPage: 'Università degli Studi di Napoli Federico II',
          startTime: new Date().toISOString(),
          // Simuliamo l'HTML pulito di Wikipedia con un link valido
          html: '<p>Benvenuti in Informatica. Visita la pagina <a href="#" class="wiki-game-link font-bold text-blue-600" data-wiki-link="Computer">Computer</a>.</p>'
        }
      });
    });

    // Andiamo alla pagina di gioco
    await page.goto(`${BASE_URL}/game`);

    // Verifichiamo che l'UI si sia aggiornata con i dati della nuova partita
    await expect(page.getByText('OBIETTIVO:')).toBeVisible();
    await expect(page.getByText('Università degli Studi di Napoli Federico II')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Informatica' })).toBeVisible();
    // Verifichiamo che l'HTML iniettato in safeWikiHtml funzioni
    await expect(page.getByText('Benvenuti in Informatica.')).toBeVisible();
  });


  // TEST 7: Navigazione (Click su un link)
  test('Test 7: Click su un link MediaWiki e aggiornamento counter', async ({ page }) => {
    
    // Setup inziale della partita (come il Test 6)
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

    // Mock della chiamata makeMove (quando clicchiamo il link)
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

    // Clicchiamo fisicamente sul link iniettato usando il selettore del data-attribute
    await page.locator('a[data-wiki-link="Computer"]').click();

    // Verifichiamo che la pagina sia cambiata
    await expect(page.getByRole('heading', { name: 'Computer' })).toBeVisible();
    await expect(page.getByText('Questa è la pagina del Computer.')).toBeVisible();
    
    // Verifichiamo che i click siano diventati 1
    // Usiamo .last() per prendere il div più interno che contiene la parola CLICK
    const clickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();
    await expect(clickContainer).toContainText('1');
  });


  // TEST 8: Vittoria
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

    // Mockiamo la mossa vincente
    await page.route('**/games/10/moves', async (route, request) => {
      await route.fulfill({
        status: 200,
        json: { status: 'WON', clicks: 5, currentPage: 'Target' }
      });
    });

    await page.goto(`${BASE_URL}/game`);
    
    // Facciamo la mossa finale
    await page.locator('a[data-wiki-link="Target"]').click();

    // In base al tuo game.ts, viene chiamato: this.dialog.showAlert('Vittoria!', ...)
    await expect(page.getByText('Vittoria!', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'OK' })).toBeVisible();
  });


  // TEST 9: Persistenza dello Stato
  test('Test 9: Ripresa automatica di una partita in sospeso', async ({ page }) => {
    
    // Questa volta, al caricamento di /game, fingiamo che l'utente avesse già una partita!
    await page.route('**/games/current', async route => {
      await route.fulfill({
        status: 200,
        json: {
          id: 99,
          status: 'IN_PROGRESS',
          clicks: 14, // Partita avanzata
          startPage: 'Pizza',
          currentPage: 'Italia',
          targetPage: 'Università degli Studi di Napoli Federico II',
          startTime: new Date().toISOString(),
          html: '<p>Pagina recuperata dal database.</p>'
        }
      });
    });

    await page.goto(`${BASE_URL}/game`);

    // Verifichiamo che abbia caricato lo STATO ESISTENTE e NON abbia azzerato i click
    await expect(page.getByRole('heading', { name: 'Italia' })).toBeVisible();
    await expect(page.getByText('Pagina recuperata dal database.')).toBeVisible();
    
    // Il counter dei click dovrebbe mostrare "14"
    // Usiamo .last() per prendere il div più interno che contiene la parola CLICK
    const clickContainer = page.locator('div').filter({ hasText: 'CLICK' }).last();
    await expect(clickContainer).toContainText('14');
  });

});