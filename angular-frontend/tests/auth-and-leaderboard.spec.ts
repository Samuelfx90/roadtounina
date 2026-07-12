import { test, expect } from '@playwright/test';

// Costante per l'URL base del frontend Angular
const BASE_URL = 'http://localhost:4200';

test.describe('Classifica e Flusso di Autenticazione', () => {

  // TEST 3: Accesso Pubblico alla Leaderboard
  test('Test 3: Utente ospite visualizza la classifica', async ({ page }) => {
    
    // 1. MOCKING: Intercettiamo la chiamata alla classifica.
    // Usiamo la stessa logica di paginazione vista per lo storico.
    await page.route('**/games/leaderboard*', async route => {
      const mockLeaderboard = {
        data: [
          { player: 'SuperMario', score: 12, wonGames: 5 },
          { player: 'Luigi', score: 25, wonGames: 3 }
        ],
        currentPage: 1,
        totalPages: 1
      };
      // Rispondiamo con status 200 (OK) e i dati finti
      await route.fulfill({ json: mockLeaderboard, status: 200 });
    });

    // 2. Navighiamo sulla rotta della classifica
    await page.goto(`${BASE_URL}/leaderboard`);

    // 3. Verifichiamo che i dati finti vengano stampati a schermo
    // Assicurati che l'HTML della tua leaderboard mostri il nome del giocatore.
    await expect(page.getByText('SuperMario')).toBeVisible();
    await expect(page.getByText('Luigi')).toBeVisible();
  });


 // TEST 4: Login Fallito (Flusso "Triste")
  test('Test 4: Mostra errore a schermo con credenziali errate', async ({ page }) => {
    
    // MOCKING PIU' INTELLIGENTE: Filtriamo le chiamate
    await page.route('**/login', async (route, request) => {
      // Se il browser sta caricando l'interfaccia HTML, lascialo passare senza bloccarlo!
      if (request.resourceType() === 'document') {
        return route.continue();
      }
      
      // Se invece è la chiamata API del form (fetch/xhr), mandiamo il mock di errore
      await route.fulfill({ 
        status: 401, 
        json: { error: 'Credenziali non valide' } 
      });
    });

    // 2. Andiamo alla pagina di Login
    await page.goto(`${BASE_URL}/login`);

    // 3. Compiliamo il form
    await page.getByLabel(/Username_/i).fill('UtenteSbagliato');
    await page.getByLabel(/Password_/i).fill('PasswordSbagliata');
    
    // 4. Clicchiamo il pulsante
    await page.getByRole('button', { name: /PRESS START/i }).click();

    // 5. Verifichiamo l'errore
    await expect(page.getByText(/ERRORE:/i)).toBeVisible();
  });


  // TEST 5: Login con Successo (Flusso "Felice")
  test('Test 5: Login con credenziali corrette reindirizza alla Dashboard', async ({ page }) => {
    
    await page.route('**/login', async (route, request) => {
      // Stessa logica: ignoriamo la navigazione HTML
      if (request.resourceType() === 'document') {
        return route.continue();
      }
      
      // Mock del login di successo
      await route.fulfill({ 
        status: 200, 
        json: { token: 'finto-jwt-token-generato-per-test', username: 'PlayerOne' } 
      });
    });

    // Navigazione e compilazione
    await page.goto(`${BASE_URL}/login`);

    await page.getByLabel(/Username_/i).fill('PlayerOne');
    await page.getByLabel(/Password_/i).fill('PasswordSuperSegreta123');
    await page.getByRole('button', { name: /PRESS START/i }).click();

    // Verifichiamo il redirect
    await expect(page).toHaveURL(/.*\/dashboard/);
  });
});