import { test, expect } from '@playwright/test';

// Costante per l'URL base del frontend Angular
const BASE_URL = 'http://localhost:4200';

test.describe('Flusso Guest e Sicurezza', () => {

  // TEST 1: Protezione delle Rotte
  test('Test 1: Reindirizzamento al Login per rotte protette (/game)', async ({ page }) => {
    // 1. L'utente tenta di accedere forzatamente alla pagina di gioco senza essere loggato
    await page.goto(`${BASE_URL}/game`);

    // 2. Angular dovrebbe intercettare la richiesta tramite l'AuthGuard e reindirizzare
    await expect(page).toHaveURL(/.*\/login/);

    // 3. Verifichiamo che l'interfaccia del Login sia effettivamente renderizzata
    // Usiamo le best practice di accessibilità: cerchiamo l'intestazione H2 "Login"
    await expect(page.getByRole('heading', { name: 'Login', exact: true })).toBeVisible();
    
    // Verifichiamo anche la presenza del pulsante (dal tuo HTML)
    await expect(page.getByRole('button', { name: /PRESS START/i })).toBeVisible();
  });

  // TEST 2: Accesso Pubblico allo Storico Partite
  test('Test 2: Utente ospite visualizza correttamente lo storico partite', async ({ page }) => {
    
    // 1. MOCKING: Creiamo la struttura JSON esatta che Angular si aspetta (con data, currentPage, totalPages)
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
      
      // Rispondiamo al frontend fornendo il nostro mock JSON
      await route.fulfill({ json: mockResponse, status: 200 });
    });

    // 2. Navighiamo sulla pagina dello storico
    await page.goto(`${BASE_URL}/history`);

    // 3. Verifichiamo che l'intestazione principale sia visibile
    await expect(page.getByRole('heading', { name: 'STORICO PARTITE' })).toBeVisible();

    // 4. Assicuriamoci che i dati mockati (PlayerOne e Informatica) siano stampati nel DOM
    // In questo modo verifichiamo che il finto caricamento sia andato a buon fine
    await expect(page.getByText('PlayerOne')).toBeVisible();
    await expect(page.getByText('Da: Informatica')).toBeVisible();
    await expect(page.getByText('🏆 Vittoria')).toBeVisible();
  });

});