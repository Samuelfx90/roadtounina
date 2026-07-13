import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4200';
const API_URL = 'http://localhost:3000';

test.describe('Flusso Guest e Sicurezza (Backend Reale)', () => {
  let testUser = '';

  // Pulizia: eliminiamo l'utente di test e i relativi dati a cascata dopo ogni test (se è stato creato)
  test.afterEach(async ({ request }) => {
    if (testUser) {
      await request.delete(`${API_URL}/api/auth/users/${testUser}`);
      testUser = ''; // reset per i test successivi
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

    // --- SETUP DATI DI TEST TRAMITE API REALI ---
    
    // 1. Creiamo l'utente
    await request.post(`${API_URL}/api/auth/register`, {
      data: { username: testUser, password: password }
    });

    // 2. Eseguiamo il login per ottenere il Token JWT
    const loginRes = await request.post(`${API_URL}/api/auth/login`, {
      data: { username: testUser, password: password }
    });
    const loginData = await loginRes.json();
    const token = loginData.token;

    // 3. Avviamo la partita autorizzando la richiesta col token
    const startRes = await request.post(`${API_URL}/api/games`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const startData = await startRes.json();
    const gameId = startData.gameId;
    const startPage = startData.startPage; // Lo preleviamo perché è generato casualmente!

    // 4. Abbandoniamo la partita immediatamente (Genera lo status FORFEIT nel DB)
    await request.put(`${API_URL}/api/games/${gameId}/abandonGame`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    // --- FINE SETUP: INIZIO VERIFICA UI ---

    // 5. Andiamo sulla pagina come GUEST
    await page.goto(`${BASE_URL}/history`);

    // 6. Assicuriamoci che l'header esista
    await expect(page.getByRole('heading', { name: 'STORICO PARTITE' })).toBeVisible();

    // 7. RISOLUZIONE DELL'ERRORE: Isoliamo la "Card" HTML specifica di questa partita.
    // Cerchiamo il contenitore che ha la classe 'p-4' (la card di history.html) e che contiene il nome utente generato
    const userCard = page.locator('div.bg-white.border-4.p-4').filter({ hasText: testUser }).first();

    // Verifichiamo che la card del nostro utente esista e sia visibile
    await expect(userCard).toBeVisible();

    // 8. Facciamo le asserzioni SCOPATE (mirate) solo all'interno di quella card
    // Usa ESATTAMENTE il layout che hai in history.html
    await expect(userCard.getByText(`Da: ${startPage}`)).toBeVisible();

    // Ora Playwright controllerà l'etichetta "🏳️ Resa" SOLO per la nostra partita
    await expect(userCard.getByText('🏳️ Resa')).toBeVisible();
  });

  test('Test 3: Utente ospite visualizza la classifica (Controllo Adattivo)', async ({ page, request }) => {
    // Prima interroghiamo direttamente il DB per sapere qual è la verità sui dati
    const apiResponse = await request.get(`${API_URL}/api/games/leaderboard`);
    const body = await apiResponse.json();
    
    // In gameController.js gestisci sia l'array piatto che l'oggetto paginato. Uniformiamolo:
    const records = Array.isArray(body) ? body : body.data;

    await page.goto(`${BASE_URL}/leaderboard`);
    await expect(page.getByRole('heading', { name: 'HALL OF FAME' })).toBeVisible();

    // Controllo dinamico richiesto
    if (records && records.length > 0) {
      // SE CI SONO RECORD NEL DB: 
      // Verifica che il nome del miglior giocatore (il primo array index) sia visibile nella lista
      const topPlayer = records[0].player;
      await expect(page.getByText(topPlayer)).toBeVisible();
    } else {
      // SE NON CI SONO RECORD NEL DB (nessuna partita ha status 'WON'):
      // Verifica l'esatto testo di fallback indicato in leaderboard.html
      await expect(page.getByText('Ancora nessun campione.')).toBeVisible();
    }
  });
  
});